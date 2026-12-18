import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPrintPlayback } from './printPlayback'
import { mountPrint } from './printRenderer'

vi.mock('./printRenderer', () => ({
  mountPrint: vi.fn(() => ({
    draw: vi.fn(), roll: vi.fn(), endScan: vi.fn(), dispose: vi.fn(),
  })),
}))

const frames = new Map<number, FrameRequestCallback>()
type Observer = (visible: boolean) => Promise<void> | void
const observers = new Map<string, Observer>()
let sequence = 0

function renderFrame() {
  const pending = [...frames.values()]
  frames.clear()
  pending.forEach(callback => callback(performance.now() + 16))
}

beforeEach(() => {
  vi.stubGlobal('HTMLElement', class extends EventTarget {})
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.set(++sequence, callback)
    return sequence
  })
  vi.stubGlobal('cancelAnimationFrame', (handle: number) => frames.delete(handle))
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => Promise<void> | void, options?: IntersectionObserverInit) {
      observers.set(options?.rootMargin ? 'near' : 'visible', visible => callback([{ isIntersecting: visible }]))
    }
    observe() {}
    disconnect() {}
  })
})

afterEach(() => {
  frames.clear()
  observers.clear()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

describe('print rendering budget', () => {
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
    expect(model.draw).toHaveBeenLastCalledWith(1)
    print.dispose()
  })

  it('stops mid-transition, releases distant resources and restores the selected state', async () => {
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
    expect(vi.mocked(mountPrint).mock.results[1].value.draw).toHaveBeenCalledWith(1)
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
    expect(vi.mocked(mountPrint).mock.results[0].value.draw).toHaveBeenLastCalledWith(1)
    expect(frames.size).toBe(0)
    print.dispose()
  })
})
