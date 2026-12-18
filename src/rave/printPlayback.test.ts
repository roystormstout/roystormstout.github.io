import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPrintPlayback } from './printPlayback'
import { mountPrint } from './printRenderer'

vi.mock('./printRenderer', () => ({
  mountPrint: vi.fn(() => ({
    draw: vi.fn(), roll: vi.fn(), endScan: vi.fn(), dispose: vi.fn(),
  })),
}))

const frames = new Map<number, FrameRequestCallback>()
type Observer = (visible: boolean, ratio?: number) => Promise<void> | void
const observers = new Map<string, Observer>()
let viewport: EventTarget & { innerHeight: number; scrollY: number }
let sequence = 0

function renderFrame() {
  const pending = [...frames.values()]
  frames.clear()
  pending.forEach(callback => callback(performance.now() + 16))
}

beforeEach(() => {
  viewport = Object.assign(new EventTarget(), { innerHeight: 800, scrollY: 800 })
  vi.stubGlobal('window', viewport)
  vi.stubGlobal('document', { documentElement: { scrollHeight: 3200 } })
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  vi.stubGlobal('HTMLElement', class extends EventTarget {
    dataset = {}
    getBoundingClientRect() {
      const top = 1100 - window.scrollY
      return { top, bottom: top + 200, height: 200 }
    }
    closest() {
      return { getBoundingClientRect: () => ({ top: 1000 - window.scrollY, height: 600 }) }
    }
  })
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.set(++sequence, callback)
    return sequence
  })
  vi.stubGlobal('cancelAnimationFrame', (handle: number) => frames.delete(handle))
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: (entries: { isIntersecting: boolean; intersectionRatio: number }[]) => Promise<void> | void, options?: IntersectionObserverInit) {
      observers.set(options?.rootMargin ? 'near' : 'visible', (visible, ratio = visible ? 1 : 0) =>
        callback([{ isIntersecting: visible, intersectionRatio: ratio }]))
    }
    observe() {}
    disconnect() {}
  })
})

afterEach(() => {
  vi.useRealTimers()
  frames.clear()
  observers.clear()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

describe('print rendering budget', () => {
  it('replays timed entrances after leaving the viewport and yields idle motion to input', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
    const host = new HTMLElement()
    const print = createPrintPlayback(host, 'paper', false, .5, vi.fn())
    const visible = observers.get('visible')!
    print.setPlaying(true)
    await visible(true, .2)
    expect(host.dataset.entered).toBeUndefined()
    await visible(true, .35)
    expect(host.dataset.entered).toBeDefined()
    vi.advanceTimersByTime(700)
    renderFrame()
    const model = vi.mocked(mountPrint).mock.results[0].value
    let phase = 0
    for (let i = 0; i < 45; i++) {
      vi.advanceTimersByTime(100)
      renderFrame()
      expect(model.draw.mock.lastCall[3]).toBeGreaterThan(phase)
      phase = model.draw.mock.lastCall[3]
    }
    expect(phase).toBeGreaterThan(1)
    print.move(.8, false)
    renderFrame()
    expect(model.draw).toHaveBeenLastCalledWith(.8, 0, 1, phase)
    await visible(false)
    vi.advanceTimersByTime(12000)
    expect(frames.size).toBe(0)
    await visible(true)
    vi.advanceTimersByTime(100)
    renderFrame()
    expect(model.draw).toHaveBeenLastCalledWith(.8, 0, expect.any(Number))
    expect(model.draw.mock.lastCall[2]).toBeLessThan(1)
    print.dispose()
  })

  it('keeps assembling past full art visibility until the project is centered, from either edge', async () => {
    function scroll(y: number) {
      viewport.scrollY = y
      viewport.dispatchEvent(new Event('scroll'))
      renderFrame()
    }
    const print = createPrintPlayback(new HTMLElement(), 'azure', false, 4, vi.fn())
    const visible = observers.get('visible')!
    print.setPlaying(true)
    viewport.scrollY = 370
    await visible(true, .35)
    const model = vi.mocked(mountPrint).mock.results[0].value
    expect(model.draw).toHaveBeenLastCalledWith(4, 0, 0, 0)
    scroll(500)
    const midway = model.draw.mock.lastCall[2]
    expect(midway).toBeGreaterThan(0)
    expect(midway).toBeLessThan(.5)
    expect(frames.size).toBe(0)
    scroll(800)
    expect(model.draw.mock.lastCall[2]).toBeGreaterThan(midway)
    expect(model.draw.mock.lastCall[2]).toBeLessThan(1)
    scroll(500)
    expect(model.draw).toHaveBeenLastCalledWith(4, 0, midway, 0)
    scroll(900)
    scroll(600)
    expect(model.draw).toHaveBeenLastCalledWith(4, 0, 1, 0)
    await visible(false)
    viewport.scrollY = 1230
    await visible(true, .35)
    scroll(1100)
    expect(model.draw.mock.lastCall[2]).toBeGreaterThan(0)
    expect(model.draw.mock.lastCall[2]).toBeLessThan(1)
    print.move(5, false)
    renderFrame()
    scroll(900)
    expect(model.draw).toHaveBeenLastCalledWith(5, 0, 1, 0)
    print.dispose()
  })

  it('loops details without finishing a fully visible but partially assembled print', async () => {
    vi.useFakeTimers({ toFake: ['performance'] })
    const print = createPrintPlayback(new HTMLElement(), 'xbox', false, .48, vi.fn())
    print.setPlaying(true)
    await observers.get('visible')!(true)
    const model = vi.mocked(mountPrint).mock.results[0].value
    const progress = model.draw.mock.lastCall[2]
    expect(progress).toBeLessThan(1)
    for (let i = 0; i < 3; i++) {
      vi.advanceTimersByTime(100)
      renderFrame()
      expect(model.draw.mock.lastCall[2]).toBe(progress)
      expect(model.draw.mock.lastCall[3]).toBeGreaterThan(0)
    }
    viewport.scrollY = 900
    viewport.dispatchEvent(new Event('scroll'))
    renderFrame()
    expect(model.draw.mock.lastCall[2]).toBe(1)
    print.dispose()
  })

  it('settles partial assemblies on pause and limits idle frames to visible, playing prints', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
    const host = new HTMLElement()
    const print = createPrintPlayback(host, 'azure', false, 4, vi.fn())
    viewport.scrollY = 430
    const visible = observers.get('visible')!
    await visible(true, .65)
    expect(host.dataset.entered).toBeUndefined()
    print.setPlaying(true)
    expect(host.dataset.entered).toBeDefined()
    print.setPlaying(false)
    renderFrame()
    const model = vi.mocked(mountPrint).mock.results[0].value
    expect(model.draw).toHaveBeenLastCalledWith(4, 0, 1, 0)
    expect(host.dataset.entered).toBeUndefined()
    expect(frames.size).toBe(0)
    print.setPlaying(true)
    model.draw.mockClear()
    renderFrame()
    expect(model.draw).not.toHaveBeenCalled()
    vi.advanceTimersByTime(100)
    renderFrame()
    expect(model.draw).toHaveBeenCalledOnce()
    await visible(true, .2)
    renderFrame()
    expect(frames.size).toBe(0)
    await visible(true, .8)
    expect(frames.size).toBe(1)
    print.dispose()
    expect(frames.size).toBe(0)
  })

  it('draws the latest input once per frame and skips repeated endpoints', async () => {
    const print = createPrintPlayback(new HTMLElement(), 'paper', false, .5, vi.fn())
    await observers.get('near')!(true)
    expect(mountPrint).not.toHaveBeenCalled()
    await observers.get('visible')!(true)
    const model = vi.mocked(mountPrint).mock.results[0].value
    for (const position of [.6, .7, .8, 1]) print.move(position, false)
    renderFrame()
    print.move(1, false)
    renderFrame()
    expect(model.draw).toHaveBeenCalledTimes(2)
    expect(model.draw).toHaveBeenLastCalledWith(1, 0, 1, 0)
    print.dispose()
  })

  it('tracks scanner input every frame without repainting the rover at pointer speed', async () => {
    vi.useFakeTimers({ toFake: ['performance'] })
    viewport.scrollY = 900
    const print = createPrintPlayback(new HTMLElement(), 'ironman', false, .46, vi.fn())
    print.setPlaying(true)
    await observers.get('visible')!(true)
    const model = vi.mocked(mountPrint).mock.results[0].value
    vi.advanceTimersByTime(100)
    renderFrame()
    model.roll.mockClear()
    for (let i = 1; i <= 10; i++) {
      vi.advanceTimersByTime(10)
      print.move(i / 10, false)
      renderFrame()
    }
    expect(model.draw).toHaveBeenCalledTimes(10)
    expect(model.roll).toHaveBeenCalledOnce()
    print.dispose()
  })

  it('stops mid-transition, releases distant resources and restores the selected state', async () => {
    viewport.scrollY = 900
    const print = createPrintPlayback(new HTMLElement(), 'mahjong', false, 0, vi.fn())
    print.setPlaying(true)
    const visible = observers.get('visible')!
    await visible(true)
    print.move(1, true)
    renderFrame()
    expect(frames.size).toBe(1)
    await visible(false)
    expect(frames.size).toBe(0)
    await observers.get('near')!(false)
    expect(vi.mocked(mountPrint).mock.results[0].value.dispose).toHaveBeenCalledOnce()
    await visible(true)
    expect(vi.mocked(mountPrint).mock.results[1].value.draw).toHaveBeenCalledWith(1, 0, 1, 0)
    print.dispose()
  })

  it('settles a paused transition in one frame instead of finishing the animation', async () => {
    const print = createPrintPlayback(new HTMLElement(), 'happyEnding', false, 0, vi.fn())
    print.setPlaying(true)
    await observers.get('visible')!(true)
    print.move(1, true)
    renderFrame()
    print.setPlaying(false)
    renderFrame()
    expect(vi.mocked(mountPrint).mock.results[0].value.draw).toHaveBeenLastCalledWith(1, 0, 1, 0)
    expect(frames.size).toBe(0)
    print.dispose()
  })
})
