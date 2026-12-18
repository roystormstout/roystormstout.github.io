import { useContext, useEffect, useRef, useState, type PointerEvent } from 'react'
import { MotionContext } from '../motion'
import type { Project } from '../projects'
import { createPrintPlayback } from './printPlayback'

type PrintProps = { id: Project['id']; inverted: boolean }

const controls = {
  xbox: { label: 'Rotate the game controller', start: .48, travel: .85 },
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
  if (id === 'ironman') return `Scan at ${percent}% of the chassis`
  return `${Math.round((value - .5) * 62)} degrees`
}

function TileClick() {
  return (
    <svg className="tile-click" viewBox="0 0 360 230" aria-hidden="true">
      <path d="M127 57 102 32l10-4Zm4-14-12-28 10-2Zm101 14 25-31 9 6Zm-4-17 7-31 10 4Z" />
    </svg>
  )
}

export default function ProjectPrint({ id, inverted }: PrintProps) {
  const playing = useContext(MotionContext)
  const control = id === 'azure' || id === 'mahjong' || id === 'killstreak' ? null : controls[id]
  const [position, setPosition] = useState(control?.start ?? (id === 'azure' ? 3 : 0))
  const [unavailable, setUnavailable] = useState(false)
  const host = useRef<HTMLSpanElement>(null)
  const playback = useRef<ReturnType<typeof createPrintPlayback> | null>(null)
  const target = useRef(position)
  const lastZone = useRef(-1)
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

  function move(value: number, animate = false) {
    const end = id === 'azure' ? value : Math.max(0, Math.min(1, value))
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
    } else if (playback.current?.assembling || event.pointerType === 'touch') {
      return
    } else if (id === 'ironman') {
      move((x - .22) / .56)
    } else if (id === 'xbox') {
      const zone = Math.round(x * 2)
      if (lastZone.current === zone) return
      lastZone.current = zone
      move(zone / 2, true)
    }
  }

  if (unavailable) {
    return <img className="rv-print-art" src={`/prints/${id}${inverted ? '-dark' : ''}.webp`}
      alt="" width="720" height="460" />
  }

  const art = <span ref={host} className="mesh-stage" aria-hidden="true" />

  if (id === 'mahjong') {
    return (
      <button type="button" className="rv-print-art tile-run" aria-pressed={position === 1}
        aria-label="Join the four-dot tile with three and five" onClick={() => move(1 - position, true)}>
        {art}
        {position === 1 && <TileClick />}
      </button>
    )
  }

  if (id === 'azure') {
    return (
      <div className="rv-print-art billing-circuit">
        <button className="mesh-action" type="button"
          aria-label="Add one unit of usage"
          aria-describedby="sample-bill"
          onPointerEnter={event => { if (event.pointerType === 'mouse' && !playback.current?.assembling) move(position, true) }}
          onClick={() => move(target.current + 1, true)}>
          {art}
        </button>
        <p className="film-caption" id="sample-bill" role="status">
          Sample: {position} × $0.25 = ${(position * .25).toFixed(2)}
        </p>
      </div>
    )
  }

  if (!control) {
    return (
      <button type="button" className="rv-print-art mesh-action"
        aria-label="Dash across the KillStreak free-for-all arena"
        aria-description="The player moves first. The outline shows when the server catches up."
        onPointerMove={event => {
          if (event.pointerType !== 'mouse' || event.buttons || playback.current?.assembling) return
          const rect = event.currentTarget.getBoundingClientRect()
          const x = (event.clientX - rect.left) / rect.width
          if (x > .4 && x < .6) return
          const side = x < .5 ? 0 : 1
          if (lastZone.current !== -1 && side !== lastZone.current && side !== position) move(side, true)
          lastZone.current = side
        }}
        onPointerLeave={() => { lastZone.current = -1 }}
        onClick={() => move(1 - position, true)}>
        {art}
      </button>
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
        onPointerLeave={() => { lastZone.current = -1 }}
        onPointerCancel={event => {
          if (drag.current?.id !== event.pointerId) return
          if (drag.current.moved) move(drag.current.start)
          drag.current = null
        }}
        onClick={event => {
          if (!event.detail || !drag.current?.moved) {
            const rect = event.currentTarget.getBoundingClientRect()
            const x = (event.clientX - rect.left) / rect.width
            const tap = (x - (1 - control.travel) / 2) / control.travel
            if (id === 'happyEnding') toggleDoor()
            else move(event.detail ? tap : (position < .5 ? 1 : 0), true)
          }
          drag.current = null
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
      {id === 'paper' && <p className="film-caption"><span key={caption(position)}>{caption(position)}</span></p>}
    </div>
  )
}
