import type { Project } from '../projects'
import { preferLowerFrameRate } from '../motion'
import type { mountPrint } from './printRenderer'

type Print = ReturnType<typeof mountPrint>

const durations: Partial<Record<Project['id'], number>> = {
  azure: 950, killstreak: 720, mahjong: 480, happyEnding: 420,
}

export function createPrintPlayback(
  host: HTMLElement, id: Project['id'], inverted: boolean, initial: number, onUnavailable: () => void,
) {
  let model: Print | undefined
  let visible = false
  let playing = false
  let disposed = false
  let current = initial
  let target = initial
  let request = 0
  let transition: { start: number; began: number } | undefined
  let dirty = false
  let angle = 0
  let lastRoll = 0
  const rollInterval = id === 'ironman' && preferLowerFrameRate() ? 82 : 48
  const duration = durations[id] ?? 560

  function schedule() {
    if (visible && model && !request) request = requestAnimationFrame(tick)
  }

  function draw(print: Print, now: number) {
    if (!transition || now >= transition.began + duration) {
      current = target
      transition = undefined
      dirty = false
      print.draw(current)
      return
    }
    const { start, began } = transition
    const t = Math.max(0, (now - began) / duration)
    if (id === 'azure') {
      current = target
      print.draw(target, t)
    } else if (id === 'killstreak') {
      const player = 1 - Math.max(0, 1 - t / .67) ** 3
      const server = 1 - (1 - Math.max(0, (t - .33) / .67)) ** 3
      current = start + (target - start) * player
      print.draw(current, (target - start) * (player - server))
    } else {
      const snap = id === 'mahjong' && target === 1
      const eased = snap ? 1 - (1 - t) ** 3 * Math.cos(t * 7) : t * t * (3 - 2 * t)
      current = start + (target - start) * eased
      print.draw(current, Math.sin(t * Math.PI))
    }
  }

  function tick(now: number) {
    request = 0
    if (!visible || !model) return
    if (dirty) draw(model, now)
    if (id === 'ironman' && playing) {
      if (now - lastRoll >= rollInterval) {
        angle += Math.min(now - lastRoll, 100) * Math.PI / 6000
        model.roll(angle)
        lastRoll = now
      }
      schedule()
    } else if (dirty) schedule()
  }

  function stop() {
    cancelAnimationFrame(request)
    request = 0
    transition = undefined
    if (id === 'ironman') dirty = false
    model?.endScan()
  }

  // Keep recently visible prints around for short scroll reversals, not the whole page.
  const proximity = new IntersectionObserver(entries => {
    if (entries[entries.length - 1].isIntersecting) return
    stop()
    model?.dispose()
    model = undefined
  }, { rootMargin: '350px' })
  const viewport = new IntersectionObserver(async entries => {
    visible = entries[entries.length - 1].isIntersecting
    if (!visible) {
      stop()
      return
    }
    lastRoll = performance.now()
    if (!model) {
      try {
        const renderer = await import('./printRenderer')
        if (!visible || disposed || model) return
        model = renderer.mountPrint(host, id, inverted)
        current = target
        transition = undefined
        if (id === 'ironman') model.roll(angle)
        else {
          model.draw(current)
          dirty = false
        }
      } catch (error) {
        if (disposed) return
        console.warn(`Using the still illustration for ${id}: 3D artwork unavailable.`, error)
        onUnavailable()
        return
      }
    }
    if (dirty || (id === 'ironman' && playing)) schedule()
  })
  proximity.observe(host)
  viewport.observe(host)

  return {
    get position() { return transition ? current : target },
    move(value: number, animate: boolean) {
      if (!animate && !transition && value === target && id !== 'ironman') return
      target = value
      transition = animate && visible && playing && model ? { start: current, began: performance.now() } : undefined
      dirty = true
      schedule()
    },
    setPlaying(enabled: boolean) {
      playing = enabled
      if (!enabled) stop()
      lastRoll = performance.now()
      if (dirty || (id === 'ironman' && enabled)) schedule()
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
