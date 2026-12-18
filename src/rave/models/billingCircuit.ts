import { settle, sweep, type Pose, type Stage } from './stage'

export function billingCircuit({ scene, group, box, plate, ink, paper }: Stage): Pose {
  const printer = group(scene, 0, -30)
  printer.rotation.set(.4, -.48, 0)

  const shell = [[-100, -27], [-92, -35], [92, -35], [100, -27],
    [100, 23], [88, 35], [-88, 35], [-100, 23]]
  plate(printer, ink, shell, -47, 94)
  box(printer, paper, 0, -27, 0, 202, 4, 98)
  for (const side of [-1, 1]) box(printer, ink, side * 72, -39, 0, 28, 8, 76)
  for (let i = 0; i < 8; i++) box(printer, paper, 102, -1, 28 - i * 8, 3, 25, 4)

  const panel = group(printer, -25, 0, 49)
  box(panel, paper, 0, 0, 0, 126, 42, 3)
  const meters = [-11, 0, 11].map(y => {
    box(panel, ink, -51, y, 2, 9, 5)
    return box(panel, ink, 0, y, 2, 96, 5)
  })
  const key = group(printer, 64, 0, 49)
  box(key, paper, 0, 0, 0, 42, 42, 4)
  box(key, ink, 0, 0, 5, 32, 32, 9)
  box(key, paper, 0, 0, 10, 20, 5)
  box(key, paper, 0, 0, 10, 5, 20)

  box(printer, paper, 0, 36, -8, 148, 3, 16)
  box(printer, paper, 0, 36, 22, 174, 3, 2)
  const slot = group(printer, 0, 37, -8)
  slot.rotation.x = -.23
  const receipt = group(slot)
  const edge = Array.from({ length: 17 }, (_, i) => [-56 + i * 7, i % 2 ? 81 : 87])
  plate(receipt, ink, [[-56, -4], ...edge, [56, -4]], -2, 2)

  let x = -45
  for (const width of [2, 4, 2, 6, 3, 2, 5, 2, 2, 6, 3, 4, 2, 5, 2, 3, 4]) {
    box(receipt, paper, x + width / 2, 65, 2, width, 12)
    x += width + 2
  }
  const rows = [48, 35, 52, 42].map((width, i) => {
    const row = group(receipt, 0, 50 - i * 9, 2)
    box(row, paper, -45 + width / 2, 0, 0, width, 4)
    box(row, paper, 35, 0, 0, 20, 4)
    return row
  })
  box(receipt, paper, 0, 16, 2, 90, 2)
  box(receipt, paper, 30, 9, 2, 30, 6)

  const rays = group(scene, -78, 51)
  for (const angle of [-.14, .38, .9]) {
    const ray = group(rays)
    ray.rotation.z = -angle
    plate(ray, ink, [[-14, 0], [-45, 4], [-45, -4]], 0, 1)
  }

  return (units, progress, entry = 1, idle = 0) => {
    const press = Math.sin(Math.PI * Math.min(1, progress * 4))
    key.position.z = 49 - 5 * press
    meters.forEach((meter, i) => {
      meter.scale.x = 92 * (1 - .62 * sweep(idle, i, meters.length))
      meter.position.x = -37 + meter.scale.x / 2
    })
    rows.forEach((row, i) => { row.visible = i < units })
    const feed = Math.sin(Math.PI * progress) ** 2
    receipt.position.y = -60 * settle(entry) - 32 * feed
    rays.scale.setScalar(1 - settle(entry, .55) + .25 * feed)
  }
}
