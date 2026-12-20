import { leadOffset } from './lead'

const svg = 'http://www.w3.org/2000/svg'
const clamp = (n: number, low = 0, high = 1) => Math.max(low, Math.min(high, n))

type Stop = {
  id: string
  x: number
  y: number
  lane: number
  top: number
  bend: number
  dark: boolean
  size: number
  at: number
  dock: number
  leave: number
}

// Room inside each print's transparent margin, as a fraction of its width.
const inset: Record<string, number> = {
  xbox: .17, azure: .1, ironman: .035, paper: .04, killstreak: .035, happyEnding: .07, mahjong: .06,
}

const symbols: Record<string, string> = {
  xbox: 'M-9 0H9M0-9V9',
  azure: 'M-7-6H7M-7 0H3M-7 6H7',
  ironman: 'M-9-6l6 6-6 6M1-6l6 6-6 6',
  paper: 'M-5-8L8 0-5 8Z',
  killstreak: 'M-7-7L7 7M-7 7 7-7',
  happyEnding: 'M0 8-8 0Q-11-10 0-5Q11-10 8 0Z',
  mahjong: 'M-5-7v4M5-7v4M-5 3v4M5 3v4',
}

function measureStops(lineup: HTMLElement, end: number) {
  const cards = Array.from(lineup.querySelectorAll<HTMLElement>('article:not([hidden])'))
  const bounds = lineup.getBoundingClientRect()
  const width = bounds.width
  const latest = end - Math.min(112, end * .22)
  const gap = Math.min(144, latest / (cards.length + 1))
  const stops: Stop[] = cards.map((card, i) => {
    const row = card.getBoundingClientRect()
    const art = card.querySelector('.mesh-stage, img.rv-print-art')!.getBoundingClientRect()
    const paired = row.width < width * .75
    const dark = card.dataset.inverted === 'true'
    const left = paired ? row.left > bounds.left : dark
    const edge = paired ? width / 2 : left ? 0 : width
    const direction = left ? 1 : -1
    const room = Math.abs((left ? art.left : art.right) - bounds.left - edge) + art.width * (inset[card.id] ?? 0)
    const gutter = Math.max(24, card.querySelector('.rv-meta')!.getBoundingClientRect().left - row.left)
    const y = art.top + art.height / 2 - bounds.top + (paired ? direction * Math.min(92, art.height * .28) : 0)
    return {
      id: card.id,
      dock: 0,
      leave: 0,
      x: edge + direction * room * .5,
      y,
      lane: paired ? edge + direction * gutter * .4 : edge + direction * gutter * .5,
      top: row.top - bounds.top,
      bend: Math.min(138, art.height * .45),
      dark,
      size: Math.min(width < 768 ? .62 : 1.05, room / 76),
      at: clamp(y + bounds.top + window.scrollY - window.innerHeight * .5, gap * (i + 1), latest),
    }
  })
  // On wide screens both games occupy one row. Give each jack its own stop.
  for (let i = stops.length - 2; i >= 0; i--) {
    stops[i].at = Math.min(stops[i].at, stops[i + 1].at - gap)
  }
  return stops
}

function socket(stop: Stop) {
  const jack = document.createElementNS(svg, 'g')
  jack.setAttribute('transform', `translate(${stop.x} ${stop.y}) scale(${stop.size})`)
  jack.toggleAttribute('data-dark', stop.dark)
  const nut = document.createElementNS(svg, 'use')
  nut.setAttribute('href', '#cable-socket')
  const signal = document.createElementNS(svg, 'g')
  signal.setAttribute('class', 'jack-on')
  const cap = document.createElementNS(svg, 'circle')
  cap.setAttribute('r', '16')
  cap.setAttribute('fill', 'currentColor')
  const stamp = document.createElementNS(svg, 'path')
  stamp.setAttribute('d', symbols[stop.id] ?? 'M-6 0H6')
  stamp.setAttribute('stroke', 'var(--jack-bg)')
  stamp.setAttribute('stroke-width', '4')
  stamp.setAttribute('fill', 'none')
  signal.append(cap, stamp)
  const hit = document.createElementNS(svg, 'path')
  hit.setAttribute('class', 'jack-hit')
  hit.setAttribute('d', 'M-20-17l-7-6m5 14-9-2m51-6 7-6m-5 14 9-2')
  hit.setAttribute('stroke', 'currentColor')
  hit.setAttribute('stroke-width', '3.5')
  jack.append(nut, signal, hit)
  return jack
}

function buildRoute(layer: HTMLElement, lineup: HTMLElement, deck: HTMLElement, stripe: HTMLElement) {
  const hero = document.querySelector('.rv-print')!.getBoundingClientRect()
  const band = lineup.querySelector('h2')!.getBoundingClientRect()
  const width = band.width
  const input = deck.querySelector<HTMLElement>('.deck-input')!
  const deckBox = deck.getBoundingClientRect()
  const socketY = deckBox.top - band.top + deckBox.height / 2
  const scrollRange = document.documentElement.scrollHeight - window.innerHeight
  const end = Math.max(1, scrollRange)
  const stops = measureStops(lineup, end)
  const leadX = hero.left + hero.width / 2 + leadOffset(hero.width, hero.height)
  const stripeBox = stripe.getBoundingClientRect()
  const lines = layer.querySelector('.cable-lines')!
  const jacks = layer.querySelector('.cable-jacks')!
  const plug = layer.querySelector<SVGSVGElement>('.cable-plug')!
  const sections: { path: SVGPathElement; d: string; dark: boolean; start: number; finish: number }[] = []
  const ports = stops.map(socket)
  const plugLength = clamp(width * .045, 30, 60)
  const dockLength = plugLength / 2
  let x = leadX
  let y = 0
  let start = 0

  // Each short path owns its ink and time range. The browser follows the same
  // curve for the plug and the stroke, without measuring SVG geometry on scroll.
  function add(finish: number, dark: boolean, commands: string, toX: number, toY: number) {
    const path = document.createElementNS(svg, 'path')
    const d = `M${x} ${y} ${commands} ${toX} ${toY}`.replace(/\s+/g, ' ')
    path.setAttribute('d', d)
    path.setAttribute('pathLength', '1')
    path.setAttribute('stroke', dark ? 'var(--acid)' : 'var(--ink)')
    sections.push({ path, d, dark, start, finish })
    x = toX
    y = toY
    start = finish
  }

  const first = stops[0]
  const exit = width - clamp(width * .0225, 12, 42)
  const baseline = band.height - 9
  const margin = width < 600 ? 12 : 20
  add(0, true, 'L', leadX, dockLength)
  add(first.at * .31, true,
    `V${baseline - margin}q0 ${margin} ${margin} ${margin}H${exit - margin}Q${exit} ${baseline}`, exit, band.height)
  add(first.at * .45, false, `Q${exit} ${band.height + 6}`, exit, first.top + 8)

  stops.forEach((s, i) => {
    const prev = stops[i - 1]
    const duration = s.at - start
    const time = (fraction: number) => s.at - duration * (1 - fraction)
    const seam = s.top
    if (prev && prev.top === seam) {
      const mid = (y + s.y) / 2
      add(time(.4), prev.dark, `C${x} ${mid} ${width / 2 - 24} ${mid}`, width / 2, mid)
      add(time(.83), s.dark, `C${x + 22} ${mid} ${s.x} ${mid}`, s.x, s.y - dockLength - 12)
    } else {
      if (prev) {
        const lane = prev.lane
        const dir = Math.sign(s.lane - lane)
        const mid = (lane + s.lane) / 2
        const bend = y + prev.bend
        add(time(.22), prev.dark, `C${x} ${bend - prev.bend * .38} ${lane} ${y + prev.bend * .38} ${lane} ${bend} L`, lane, seam - 40)
        if (Math.abs(s.lane - lane) > 55) {
          const coil = Math.min(18, width / 30)
          const loop = i % 2 === 1
            ? `c${dir * 3 * coil} 0 ${dir * 2 * coil} ${-2 * coil} ${dir * coil} ${-1.7 * coil}
               s${-dir * 1.5 * coil} ${1.7 * coil} ${dir * 1.5 * coil} ${1.7 * coil}`
            : ''
          add(time(.47), prev.dark,
            `Q${lane} ${seam - 12} ${lane + dir * 28} ${seam - 12}H${mid - dir * 86}${loop}
             Q${mid - dir * 28} ${seam - 12}`, mid, seam)
          add(time(.67), s.dark,
            `Q${mid + dir * 28} ${seam + 12} ${mid + dir * 64} ${seam + 12}
             H${s.lane - dir * 26}Q${s.lane} ${seam + 12}`, s.lane, seam + 34)
        } else {
          add(time(.36), prev.dark, 'L', s.lane, seam)
        }
      }
      const turn = s.y - s.bend
      const cross = !prev && Math.abs(x - s.lane) > 45 ? `H${s.lane}` : ''
      add(time(.8), s.dark, `${cross} L${s.lane} ${turn}
        C${s.lane} ${turn + s.bend * .42} ${s.x} ${s.y - s.bend * .57}`, s.x, s.y - dockLength - 12)
    }
    s.dock = time(.94)
    add(s.dock, s.dark, 'L', s.x, s.y - dockLength)
    s.leave = s.at + Math.min(30, ((stops[i + 1]?.at ?? end) - s.at) * .09)
    start = s.leave
  })

  const last = stops.at(-1)!
  const outro = end - last.at
  const mid = width / 2
  const seam = deckBox.top - band.top
  const lane = last.lane
  const dir = Math.sign(mid - lane)
  add(end - outro * .6, last.dark, `C${x} ${y + last.bend * .6} ${lane} ${y + last.bend * .4}
    ${lane} ${y + last.bend}L`, lane, seam - 38)
  const returnBend = Math.abs(mid - lane) < 55
    ? `C${lane} ${seam - 14} ${mid} ${seam - 25}`
    : `Q${lane} ${seam - 14} ${lane + dir * 28} ${seam - 14} H${mid - dir * 24}Q${mid} ${seam - 14}`
  add(end - outro * .23, last.dark, returnBend, mid, seam)
  const liveAt = end - Math.min(28, outro * .11)
  add(liveAt, true, 'L', mid, socketY - dockLength)

  plug.style.width = `${plugLength}px`
  stripe.style.setProperty('--lead-x', `${leadX - stripeBox.left}px`)
  lines.replaceChildren(...sections.map(section => section.path))
  jacks.replaceChildren(...ports)

  let current = -1
  let previous = -1
  let level = -1
  return (scrollY: number) => {
    const scroll = scrollRange <= 0 ? end : clamp(scrollY, 0, end)
    let index = 0
    while (index + 1 < sections.length && scroll >= sections[index + 1].start) index++
    const section = sections[index]
    if (index !== current) {
      for (let i = Math.max(0, current); i < index; i++) sections[i].path.style.strokeDashoffset = '0'
      for (let i = current; i > index; i--) sections[i].path.style.strokeDashoffset = '1'
      plug.style.offsetPath = `path("${section.d}")`
      plug.toggleAttribute('data-dark', section.dark)
      plug.style.visibility = 'visible'
      stops.forEach((stop, i) => {
        ports[i].toggleAttribute('data-connected', section.start >= stop.leave)
        ports[i].toggleAttribute('data-docked', section.finish === stop.dock)
      })
      current = index
      previous = -1
    }
    const t = scroll >= section.finish ? 1 : clamp((scroll - section.start) / (section.finish - section.start))
    if (t === previous) return
    previous = t
    const progress = t * (.72 + .28 * t * (3 - 2 * t))
    section.path.style.strokeDashoffset = String(1 - progress)
    if (index === 1) plug.style.visibility = t < .08 ? 'hidden' : 'visible'
    plug.style.offsetDistance = `${progress * 100}%`
    const mix = clamp(1 - (liveAt - scroll) / outro)
    if (level !== mix) {
      level = mix
      deck.style.setProperty('--spin', `${mix * 360}deg`)
      deck.style.setProperty('--level', String(mix))
      input.toggleAttribute('data-connected', scroll >= liveAt)
    }
  }
}

export function connectCable(layer: HTMLElement) {
  const lineup = layer.parentElement!
  const deck = lineup.querySelector<HTMLElement>('.cable-deck')!
  const stripe = lineup.querySelector<HTMLElement>('.rv-stripe')!
  let update: ReturnType<typeof buildRoute> | undefined
  let request = 0
  function draw() {
    request = 0
    update ??= buildRoute(layer, lineup, deck, stripe)
    update(window.scrollY)
  }
  function schedule() {
    if (!request) request = requestAnimationFrame(draw)
  }
  function measure() {
    update = undefined
    schedule()
  }
  const observer = new ResizeObserver(measure)
  observer.observe(lineup)
  observer.observe(document.querySelector('.rv-cover')!)
  observer.observe(document.querySelector('.rv-header')!)
  observer.observe(document.querySelector('.rv-footer')!)
  observer.observe(stripe)
  lineup.querySelectorAll('article, .rv-print-art, hgroup, .rv-filters').forEach(node => observer.observe(node))
  window.addEventListener('resize', measure)
  window.addEventListener('scroll', schedule, { passive: true })
  measure()
  return () => {
    observer.disconnect()
    cancelAnimationFrame(request)
    window.removeEventListener('resize', measure)
    window.removeEventListener('scroll', schedule)
    stripe.style.removeProperty('--lead-x')
    deck.style.removeProperty('--spin')
    deck.style.removeProperty('--level')
    deck.querySelector('.deck-input')!.removeAttribute('data-connected')
  }
}
