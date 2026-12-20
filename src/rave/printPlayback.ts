import type { Project } from '../projects'
import { preferLowerFrameRate } from '../motion'
import type { mountPrint } from './printRenderer'

type Print = ReturnType<typeof mountPrint>
export type PrintStatus = 'idle' | 'loading' | 'ready' | 'unavailable'

const durations: Partial<Record<Project['id'], number>> = {
  xbox: 420, azure: 950, killstreak: 980, mahjong: 480, happyEnding: 420,
}

const entryStart = .35
const idlePeriods: Record<Project['id'], number> = {
  xbox: 3600, azure: 3000, ironman: 6400, paper: 3800, killstreak: 6800, happyEnding: 4000, mahjong: 3800,
}

export function createPrintPlayback(
  host: HTMLElement, id: Project['id'], inverted: boolean, initial: number,
  onStatus: (status: PrintStatus) => void,
) {
  let model: Print | undefined
  let renderer: typeof import('./printRenderer') | undefined
  let loading = false
  let cart: readonly number[] | undefined
  let visible = false
  let playing = false
  let disposed = false
  let current = initial
  let target = initial
  let request = 0
  let transition: { start: number; began: number; duration: number } | undefined
  let entryBegan: number | undefined
  let ratio = 0
  let entered = false
  let fromTop: boolean | undefined
  let assembly = 1
  let layoutChanged = false
  let lastFrame = 0
  let phase = 0
  let decorativePose = false
  let dirty = false
  let angle = 0
  const assembles = id !== 'paper' && id !== 'happyEnding'
  const idleInterval = preferLowerFrameRate() ? 82 : 48

  function schedule() {
    if (visible && model && !request) request = requestAnimationFrame(tick)
  }

  function trackScroll() {
    if (ratio < entryStart) return
    layoutChanged = true
    schedule()
  }

  function stopTracking() {
    if (fromTop === undefined) return
    window.removeEventListener('scroll', trackScroll)
    window.removeEventListener('resize', trackScroll)
    fromTop = undefined
    layoutChanged = false
  }

  function assemblyProgress() {
    const art = host.getBoundingClientRect()
    const project = host.closest('article')?.getBoundingClientRect() ?? art
    const height = window.innerHeight
    // Center the project, but keep the art in view on short screens and expanded cards.
    const room = height - art.height
    const centered = art.top - project.top + (height - project.height) / 2
    const goal = Math.max(room * .2, Math.min(room * .8, centered))
    if (fromTop === undefined) {
      fromTop = art.top < goal
      window.addEventListener('scroll', trackScroll, { passive: true })
      window.addEventListener('resize', trackScroll)
    }
    const distance = (fromTop ? art.bottom : height - art.top) - art.height * entryStart
    if (distance <= 0) return 0
    const remaining = fromTop ? goal - art.top : art.top - goal
    // The last project can run out of page before it reaches the center.
    const available = fromTop ? window.scrollY : document.documentElement.scrollHeight - height - window.scrollY
    const travel = Math.max(0, Math.min(remaining, available) - 1)
    return distance / (distance + travel)
  }

  function canIdle() {
    if (id === 'mahjong' && target === 1) return false
    return playing && ratio >= entryStart && (entered || ratio === 1)
  }

  function takeControl() {
    entered = true
    assembly = 1
    stopTracking()
    entryBegan = undefined
    delete host.dataset.entered
  }

  function paintPose(print: Print) {
    if (id === 'ironman') print.roll(angle, assembly, phase)
    else print.draw(target, 0, assembly, phase)
    decorativePose = assembly < 1 || phase > 0
  }

  function enter(print: Print) {
    current = target
    dirty = false
    if (ratio >= entryStart && host.dataset.entered === undefined) host.dataset.entered = ''
    if (!assembles && ratio >= entryStart) {
      entered = true
      assembly = 1
      entryBegan = performance.now()
      return
    }
    layoutChanged = false
    assembly = ratio >= entryStart ? assemblyProgress() : 0
    paintPose(print)
    entered = assembly === 1
    if (entered) stopTracking()
  }

  function syncPlayback() {
    if (!visible || !model) return
    lastFrame = performance.now()
    if (playing && !entered) {
      enter(model)
      if (!entered && !canIdle()) return
    }
    if (ratio < entryStart) entryBegan = undefined
    if (dirty || decorativePose || canIdle()) schedule()
  }

  function animateIdle(print: Print, now: number) {
    const elapsed = Math.min(now - lastFrame, 100)
    if (elapsed < idleInterval) return
    lastFrame = now
    phase += elapsed / idlePeriods[id]
    if (id === 'ironman') angle += elapsed * Math.PI / 6000
    paintPose(print)
  }

  function draw(print: Print, now: number) {
    if (!transition || now >= transition.began + transition.duration) {
      current = target
      transition = undefined
      dirty = false
      print.draw(current, 0, 1, phase)
      return
    }
    const { start, began, duration } = transition
    const t = Math.max(0, (now - began) / duration)
    if (id === 'xbox' || id === 'azure' || id === 'killstreak') {
      current = target
      print.draw(target, t, 1, phase, start)
    } else {
      const snap = id === 'mahjong' && target === 1
      const eased = snap ? 1 - (1 - t) ** 3 * Math.cos(t * 7) : t * t * (3 - 2 * t)
      current = start + (target - start) * eased
      print.draw(current, Math.sin(t * Math.PI), 1, phase)
    }
  }

  function tick(now: number) {
    request = 0
    if (!visible || !model) return
    if (playing && !entered && layoutChanged) {
      syncPlayback()
      return
    }
    const idle = canIdle()
    if (playing && !idle && !dirty) return
    if (entryBegan !== undefined) {
      const t = Math.min(1, Math.max(0, (now - entryBegan) / 680))
      if (now - lastFrame >= 32 || t === 1) {
        model.draw(target, 0, t)
        lastFrame = now
        decorativePose = t < 1
        if (t === 1) entryBegan = undefined
      }
    } else if (idle && (!dirty || id === 'ironman')) {
      // The scanner moves a CSS clip independently of the rate-limited chassis and wheels.
      animateIdle(model, now)
      if (dirty) draw(model, now)
    } else if (dirty || decorativePose) {
      if (decorativePose && id === 'ironman') model.roll(angle)
      if (dirty || id !== 'ironman') draw(model, now)
      decorativePose = phase > 0
      lastFrame = now
    }
    if (dirty || idle) schedule()
  }

  function stop() {
    stopTracking()
    cancelAnimationFrame(request)
    request = 0
    transition = undefined
    entryBegan = undefined
    assembly = 1
    phase = 0
    delete host.dataset.entered
    if (id === 'ironman') dirty = false
    model?.endScan()
  }

  // Fetch the renderer on approach, but allocate a model only inside the viewport.
  async function prepare() {
    if (loading || model || disposed) return
    try {
      if (!renderer) {
        loading = true
        onStatus('loading')
        renderer = await import('./printRenderer')
        if (disposed) return
        onStatus('ready')
      }
      if (!visible) return
      model = renderer.mountPrint(host, id, inverted)
      if (cart) model.setCart(cart)
      current = target
      transition = undefined
      decorativePose = false
      dirty = false
      if (!playing || entered) {
        if (id === 'ironman') model.roll(angle)
        else model.draw(current)
      }
      syncPlayback()
    } catch (error) {
      if (disposed) return
      console.warn(`Using the still illustration for ${id}: 3D artwork unavailable.`, error)
      onStatus('unavailable')
    } finally {
      loading = false
    }
  }

  const proximity = new IntersectionObserver(entries => {
    if (entries[entries.length - 1].isIntersecting) return prepare()
    stop()
    model?.dispose()
    model = undefined
  }, { rootMargin: '350px' })
  const viewport = new IntersectionObserver(entries => {
    const entry = entries[entries.length - 1]
    visible = entry.isIntersecting
    ratio = visible ? entry.intersectionRatio : 0
    if (!visible) {
      entered = false
      stop()
      return
    }
    if (!model) return prepare()
    syncPlayback()
  }, { threshold: assembles ? [0, entryStart, 1] : [0, entryStart] })
  proximity.observe(host.closest('article') ?? host)
  viewport.observe(host)

  return {
    get position() { return transition ? current : target },
    get assembling() { return assembles && playing && !entered },
    setCart(items: readonly number[]) {
      cart = items
      if (!model) return
      model.setCart(items)
      takeControl()
      transition = playing && visible ? { start: target, began: performance.now(), duration: 230 } : undefined
      dirty = true
      schedule()
    },
    interrupt() {
      takeControl()
      if (dirty || decorativePose || canIdle()) schedule()
    },
    move(value: number, animate: boolean) {
      takeControl()
      const unchanged = value === target
      target = value
      if (!dirty && !decorativePose && !animate && !transition && unchanged && id !== 'ironman') return
      transition = animate && visible && playing && model
        ? { start: current, began: performance.now(), duration: durations[id] ?? 560 }
        : undefined
      dirty = true
      schedule()
    },
    setPlaying(enabled: boolean) {
      playing = enabled
      if (!enabled) {
        entered = visible
        stop()
      }
      syncPlayback()
    },
    dispose() {
      disposed = true
      proximity.disconnect()
      viewport.disconnect()
      stop()
      model?.dispose()
      model = undefined
    },
  }
}
