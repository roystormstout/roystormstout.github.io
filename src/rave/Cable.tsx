import { useContext, useLayoutEffect, useRef } from 'react'
import { MotionContext } from '../motion'
import { connectCable } from './cableRoute'
import './cable.css'

function Turntable() {
  return (
    <svg viewBox="-110 -90 220 180" className="deck-table" fill="none" stroke="currentColor" strokeWidth="3">
      <circle r="82" />
      <circle r="76" strokeWidth="5" strokeDasharray="2 5" />
      <g className="deck-vinyl">
        <g className="deck-grooves">
          <circle r="68" strokeWidth="2" />
          <path d="M-63 0A63 63 0 0 1-35-52M63 0A63 63 0 0 1 35 52" strokeWidth="4" />
          <circle r="56" strokeWidth="1" />
          <circle r="49" strokeWidth="2" strokeDasharray="34 8 18 17" />
          <circle r="40" strokeWidth="1" />
        </g>
        <circle r="27" fill="currentColor" />
        <g stroke="var(--ink)" strokeLinecap="round" strokeWidth="4">
          <path d="M-9-12v8M9-12v8M-15 6Q0 25 15 6" />
        </g>
      </g>
      <g fill="var(--ink)">
        <circle cx="93" cy="-69" r="12" />
        <path d="M93-69V-9L57 32" stroke="var(--ink)" strokeWidth="11" />
        <path d="M93-69V-9L57 32" strokeWidth="5" />
        <path d="M47 36l14-18 10 8-15 18Z" />
      </g>
    </svg>
  )
}

function Meters() {
  return (
    <div className="deck-meters">
      {[5, 9, 7, 11, 8, 6].map(level => (
        <span key={level} style={{ height: `${level * 8}%` }} />
      ))}
    </div>
  )
}

function Mixer() {
  return (
    <div className="cable-deck" aria-hidden="true">
      <Turntable />
      <div className="deck-mixer">
        <Meters />
        <div className="deck-input">
          <span className="rv-label">Live</span>
        </div>
        <Meters />
      </div>
      <Turntable />
    </div>
  )
}

export default function Cable({ filter }: { filter: string }) {
  const playing = useContext(MotionContext)
  const layer = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (playing && layer.current) return connectCable(layer.current)
  }, [playing, filter])

  return (
    <>
      <Mixer />
      {playing && (
        <div ref={layer} className="cable" aria-hidden="true">
          <svg width="100%" height="100%" className="cable-route">
            <defs>
              <g id="cable-socket" stroke="currentColor">
                <path d="M-19-11 0-22 19-11V11L0 22-19 11Z" strokeWidth="3" fill="var(--jack-bg)" />
                <circle r="14" fill="none" strokeWidth="2" />
                <circle r="7" fill="currentColor" />
              </g>
            </defs>
            <g className="cable-lines" />
            <g className="cable-jacks" />
          </svg>
          <svg className="cable-plug" viewBox="0 0 72 24" fill="currentColor">
            <path d="M0 8L15 5V4H44V5L49 8H65L68 7L72 12L68 17L65 16H49L44 19V20H15V19L0 16Z"
              stroke="var(--jack-bg)" strokeWidth="2.5" strokeLinejoin="round" paintOrder="stroke" />
            <path d="M6 8v8M11 7v10M19 5v14M25 5v14M39 5v14M54 8v8M62 8v8"
              stroke="var(--jack-bg)" strokeWidth="2" />
          </svg>
        </div>
      )}
    </>
  )
}
