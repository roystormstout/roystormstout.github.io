import { useContext, useEffect, useRef, useState, type PointerEvent } from 'react'
import { MotionContext } from '../motion'
import type { Project } from '../projects'
import { createPrintPlayback } from './printPlayback'

type PrintProps = { id: Project['id']; inverted: boolean }

const controls = {
  ironman: { label: 'Scan the vehicle circuitry', start: .46, travel: .56 },
  paper: { label: 'Move the train across the bridge', start: .5, travel: .61 },
  happyEnding: { label: 'Swing the door to reveal the heart', start: .08, travel: .62 },
}

function caption(position: number) {
  if (position < .24) return 'A train approaches the bridge.'
  if (position < .74) return 'The train crosses the bridge.'
  return 'The train heads into the hills.'
}

function describe(id: Project['id'], value: number) {
  const percent = Math.round(value * 100)
  if (id === 'paper') return `${percent}% across. ${caption(value)}`
  if (id === 'happyEnding') return percent === 100 ? 'Closed' : percent === 0 ? 'Open' : `${percent}% closed`
  return `Scan at ${percent}% of the chassis`
}

const covers = ['Sunset highway', 'Ringed planet', 'Mountain peaks']

function TileClick() {
  return (
    <svg className="tile-click" viewBox="0 0 360 230" aria-hidden="true">
      <path d="M127 57 102 32l10-4Zm4-14-12-28 10-2Zm101 14 25-31 9 6Zm-4-17 7-31 10 4Z" />
    </svg>
  )
}

export default function ProjectPrint({ id, inverted }: PrintProps) {
  const playing = useContext(MotionContext)
  const control = id === 'ironman' || id === 'paper' || id === 'happyEnding' ? controls[id] : null
  const [position, setPosition] = useState(control?.start ?? (id === 'azure' ? 3 : 0))
  const [cart, setCart] = useState<number[]>([])
  const [unavailable, setUnavailable] = useState(false)
  const host = useRef<HTMLSpanElement>(null)
  const playback = useRef<ReturnType<typeof createPrintPlayback> | null>(null)
  const target = useRef(position)
  const drag = useRef<{ id: number; x: number; y: number; start: number; moved: boolean } | null>(null)

  useEffect(() => {
    const element = host.current
    if (!element || unavailable) return
    const controller = createPrintPlayback(element, id, inverted, target.current, () => setUnavailable(true))
    playback.current = controller
    return () => {
      controller.dispose()
      playback.current = null
    }
  }, [id, inverted, unavailable])

  useEffect(() => {
    playback.current?.setPlaying(playing)
  }, [id, inverted, playing])

  useEffect(() => {
    if (id === 'xbox') playback.current?.setCart(cart)
  }, [id, inverted, cart])

  function move(value: number, animate = false) {
    const end = control ? Math.max(0, Math.min(1, value)) : value
    if (end !== target.current) {
      target.current = end
      setPosition(end)
    }
    playback.current?.move(end, animate)
  }

  function toggleDoor() {
    move((playback.current?.position ?? position) < 1 ? 1 : 0, true)
  }

  function trace(event: PointerEvent<HTMLElement>) {
    if (!event.isPrimary) return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width
    const gesture = drag.current
    if (gesture && gesture.id === event.pointerId && control && event.currentTarget.hasPointerCapture(event.pointerId)) {
      const delta = event.clientX - gesture.x
      if (!gesture.moved && Math.abs(delta) < 5) return
      if (!gesture.moved && event.pointerType !== 'mouse' && Math.abs(delta) <= Math.abs(event.clientY - gesture.y)) return
      gesture.moved = true
      move(gesture.start + delta / (rect.width * control.travel))
    } else if (id === 'ironman' && !playback.current?.assembling && event.pointerType !== 'touch') {
      move((x - .22) / .56)
    }
  }

  if (unavailable) {
    return <img className="rv-print-art" src={`/prints/${id}${inverted ? '-dark' : ''}.webp`}
      alt="" width="720" height="460" />
  }

  const art = <span ref={host} className="mesh-stage" aria-hidden="true" />

  if (id === 'xbox') {
    const added = cart.includes(position)
    return (
      <div className="rv-print-art mesh-controls">
        <button type="button" className="mesh-action" aria-label="Show next game cover"
          aria-describedby="current-cover" onClick={() => move((target.current + 1) % covers.length, true)}>
          {art}
        </button>
        <button type="button" className="cart-key" value="A" aria-label={`A: ${covers[position]} in cart`}
          aria-pressed={added} title={added ? 'Remove from cart' : 'Add to cart'}
          onClick={() => setCart(added ? cart.filter(index => index !== position) : [...cart, position])} />
        <span id="current-cover" className="rv-sr" role="status">
          {covers[position]}{added && ', in cart'}
        </span>
      </div>
    )
  }

  if (id === 'mahjong') {
    return (
      <button type="button" className="rv-print-art tile-run" aria-pressed={position === 1}
        aria-label="Join the four-dot tile with three and five" onClick={() => move(1 - position, true)}>
        {art}
        {playing && position === 1 && <TileClick />}
      </button>
    )
  }

  if (id === 'azure') {
    return (
      <div className="rv-print-art billing-circuit">
        <button className="mesh-action" type="button"
          aria-label="Add one unit of usage"
          aria-describedby="sample-bill"
          onClick={() => move(target.current + 1, true)}>
          {art}
          <span className="bill-add rv-label" aria-hidden="true">+1 unit</span>
        </button>
        <p className="bill-total rv-label" id="sample-bill" role="status">
          <span><span className="rv-sr">Sample: </span>{position} units × $0.25</span>
          <strong><span className="rv-sr">Total: </span>${(position * .25).toFixed(2)}</strong>
        </p>
      </div>
    )
  }

  if (!control) {
    return (
      <div className="rv-print-art arena">
        <div className="mesh-controls" role="group" aria-label="Choose a rival" aria-describedby="dash-hint">
          {art}
          {['left', 'back', 'right'].map((side, i) => (
            <button type="button" key={side} value={side} aria-label={`Dash at the ${side} rival`}
              aria-pressed={position === i + 1} onClick={() => move(i + 1, true)} />
          ))}
        </div>
        <p id="dash-hint" className="rv-label">
          Pick a rival to dash.
          {playing && <span className="rv-sr"> The outline shows server lag.</span>}
        </p>
      </div>
    )
  }

  return (
    <div className="rv-print-art">
      <div role="slider" tabIndex={0} className="rv-drag"
        aria-label={control.label} aria-valuemin={0} aria-valuemax={100}
        aria-valuenow={Math.round(position * 100)} aria-valuetext={describe(id, position)}
        aria-description={id === 'happyEnding'
          ? 'Tap to open or close the door. Drag sideways or use the arrow keys to leave it ajar.'
          : 'Drag sideways, tap a position, or use the left and right arrow keys.'}
        onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0) return
          if (event.pointerType === 'mouse') playback.current?.interrupt()
          event.currentTarget.setPointerCapture(event.pointerId)
          drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, start: playback.current?.position ?? position, moved: false }
        }}
        onPointerMove={trace}
        onPointerCancel={event => {
          if (drag.current?.id !== event.pointerId) return
          if (drag.current.moved) move(drag.current.start)
          drag.current = null
        }}
        onClick={event => {
          const moved = drag.current?.moved
          drag.current = null
          if (event.detail && moved) return
          const rect = event.currentTarget.getBoundingClientRect()
          const x = (event.clientX - rect.left) / rect.width
          const tap = (x - (1 - control.travel) / 2) / control.travel
          if (id === 'happyEnding') toggleDoor()
          else move(event.detail ? tap : (position < .5 ? 1 : 0), true)
        }}
        onKeyDown={event => {
          const value = target.current
          const keys: Record<string, number> = {
            ArrowLeft: value - .1, ArrowRight: value + .1,
            ArrowDown: value - .1, ArrowUp: value + .1, Home: 0, End: 1,
          }
          if (id === 'happyEnding' && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault()
            if (!event.repeat) toggleDoor()
          } else if (Object.hasOwn(keys, event.key)) {
            event.preventDefault()
            move(keys[event.key])
          }
        }}>
        {art}
      </div>
      {id === 'paper' && <p className="film-caption">{caption(position)}</p>}
    </div>
  )
}
