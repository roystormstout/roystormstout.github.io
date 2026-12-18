import { sweep, type Pose, type Stage } from './stage'

export function billingCircuit({ scene, group, box, plate, disc, ink, paper }: Stage): Pose {
  const board = group(scene)
  board.rotation.set(-.28, -.14, .1)
  const usage = group(board, -132, 0)
  const racks = Array.from({ length: 5 }, () => {
    const rack = group(usage)
    box(rack, ink, 0, 0, 0, 62, 16, 22)
    const indicator = box(rack, paper, -8, 0, 12, 33, 4)
    disc(rack, paper, 21, 0, 12, 3)
    const trace = group(board)
    const lead = box(trace, ink, -97, 0, 0, 19, 3)
    const bend = box(trace, ink, 0, 0, 0, 1, 3)
    const tail = box(trace, ink, 0, 0, 0, 1, 3)
    return { rack, indicator, trace, lead, bend, tail }
  })

  const chip = group(board)
  for (let i = 0; i < 4; i++) {
    const edge = group(chip)
    edge.rotation.z = i * Math.PI / 2
    for (let pin = -3; pin <= 3; pin++) box(edge, ink, pin * 11, 50, 0, 5, 14, 5)
  }
  box(chip, ink, 0, 0, 1, 92, 92, 19)
  box(chip, paper, 0, 0, 12, 81, 81, 5)
  box(chip, ink, 0, 0, 16, 68, 68, 6)
  for (const y of [-19, 0, 19]) box(chip, paper, 0, y, 21, 30, 6)
  box(chip, paper, -12, 10, 21, 6, 20)
  box(chip, paper, 12, -10, 21, 6, 20)
  box(chip, paper, 0, 0, 21, 4, 55)

  const invoice = group(board, 132, 0)
  const receipt = [[-31, 53], [31, 53], [31, -53], [21, -45], [11, -53], [0, -45], [-11, -53], [-21, -45], [-31, -53]]
  plate(invoice, ink, receipt, 0, 6)
  const lines = racks.map((_, i) => {
    const line = group(invoice, 0, 37 - i * 11, 8)
    box(line, paper, -9, 0, 0, 25, 4)
    box(line, paper, 17, 0, 0, 9, 4)
    return line
  })
  box(invoice, paper, 0, -18, 8, 44, 2)
  const subtotal = box(invoice, paper, 10, -31, 8, 24, 7)

  // The pulse runs along the same copper traces that connect the three parts.
  const outgoing = group(board)
  for (const side of [-1, 1]) {
    box(outgoing, ink, 62, 11 * side, 0, 16, 3)
    box(outgoing, ink, 77, 18 * side, 0, 21, 3).rotation.z = side * Math.PI / 4
    box(outgoing, ink, 93, 25 * side, 0, 19, 3)
    for (const y of [-1, 1]) {
      box(board, ink, 33 * side, 66 * y, 0, 3, 20)
      box(board, ink, 40 * side, 83 * y, 0, 22, 3).rotation.z = side * y * Math.PI / 4
      disc(board, ink, 48 * side, 91 * y, 0, 4)
    }
  }
  box(outgoing, ink, 78, 0, 0, 51, 3)
  const packet = group(board, 0, 0, 28)
  disc(packet, paper, 0, 0, 0, 10)
  disc(packet, ink, 0, 0, 2, 7)
  disc(packet, paper, 0, 0, 4, 3)
  return (units, progress, entry = 1, idle = 0) => {
    const incoming = Math.min(1, entry * 2)
    const exit = Math.max(0, entry * 2 - 1)
    outgoing.visible = exit > 0
    outgoing.scale.x = exit
    outgoing.position.x = 54 * (1 - exit)
    const capacity = Math.ceil(units / racks.length)
    const count = Math.min(units, racks.length)
    racks.forEach(({ rack, indicator, trace, lead, bend, tail }, i) => {
      rack.visible = lines[i].visible = i < count
      trace.visible = rack.visible && incoming > 0
      trace.scale.x = incoming
      trace.position.x = -101 * (1 - incoming)
      if (!rack.visible) return
      const row = i - (count - 1) / 2
      const y = row * 23
      const pin = Math.sign(row) * Math.ceil(Math.abs(row)) * 11
      const rise = pin - y
      const elbow = -88 + Math.abs(rise)
      rack.position.y = lead.position.y = y
      bend.position.set((-88 + elbow) / 2, (y + pin) / 2, 0)
      bend.rotation.z = Math.sign(rise) * Math.PI / 4
      bend.scale.x = Math.SQRT2 * Math.abs(rise) + 2
      tail.position.set((elbow - 54) / 2, pin, 0)
      tail.scale.x = -54 - elbow + 2
      const load = Math.ceil((units - i) / racks.length)
      const activity = sweep(idle, count - 1 - i, count)
      indicator.scale.x = 33 * load / capacity * (1 - .65 * activity)
      indicator.position.x = -24 + indicator.scale.x / 2
    })
    subtotal.scale.x = 12 + 32 * units / (units + 4)
    subtotal.position.x = 22 - subtotal.scale.x / 2
    const x = (progress - .5) * 214
    packet.position.x = x
    packet.position.y = count % 2 === 0 && x < 0 ? 11 : 0
    packet.visible = progress > 0 && progress < 1 && Math.abs(x) > 44
    const lift = (center: number) => Math.max(0, 1 - Math.abs(progress - center) * 5)
    usage.position.z = 20 * lift(.2)
    chip.rotation.y = -.36 * lift(.5) - .22 * Math.sin(entry * Math.PI)
    invoice.position.y = 13 * lift(.8)
  }
}
