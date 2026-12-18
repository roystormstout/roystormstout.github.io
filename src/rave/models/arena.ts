import { TorusGeometry } from 'three'
import { settle, type Pose, type Stage } from './stage'

const rivals = [
  { side: 'left', x: -116, y: 9 },
  { side: 'back', x: 0, y: 70 },
  { side: 'right', x: 116, y: 9 },
]
const stops = [[0, -77], [-55, -49], [-37, -57], [55, -49]]

export function arena({ scene, group, box, plate, mesh, ink, paper }: Stage): Pose {
  const field = group(scene, 0, -22)
  field.rotation.x = -.96
  const outline = [[-166, -28], [-98, -102], [98, -102], [166, -28],
    [166, 28], [98, 102], [-98, 102], [-166, 28]]
  const base = group(field)
  plate(base, ink, outline, -22, 22)
  plate(base, paper, outline, 1, 2).scale.set(.94, .91, 1)
  const dial = group(field)
  const arc = new TorusGeometry(69, 1.8, 4, 28, Math.PI * .78)
  for (const angle of [0, Math.PI]) {
    mesh(dial, arc, ink, 0, 0, 6).rotation.z = angle
  }

  const targets = rivals.map(({ side, x, y }, i) => {
    const stand = group(field, x, y, 6)
    const rival = group(stand, 0, 0, 5)
    rival.rotation.x = Math.PI / 2
    group(rival, 0, 29).name = side
    plate(rival, ink, [[-20, 0], [-12, 21], [-23, 34], [-17, 51], [0, 57],
      [17, 51], [23, 34], [12, 21], [20, 0]], -8, 16)
    box(rival, paper, 0, 36, 11, 28, 7).rotation.z = (i - 1) * .16
    const pointer = group(stand, 0, 0, 82)
    pointer.rotation.x = Math.PI / 2
    plate(pointer, ink, [[-10, 5], [0, -4], [10, 5], [10, 0], [0, -9], [-10, 0]], 0, 1)
    return { rival, pointer }
  })

  const hero = group(field)
  const echo = group(field)
  hero.rotation.x = echo.rotation.x = Math.PI / 2
  const cloak = [[-29, 0], [-16, 30], [-23, 43], [-16, 59], [0, 74],
    [16, 59], [23, 43], [16, 30], [29, 0]]
  plate(hero, ink, cloak, -9, 18)
  plate(hero, paper, [[-14, 42], [-10, 54], [0, 60], [10, 54], [14, 42], [0, 35]], 11, 2)
  box(hero, ink, 0, 47, 15, 20, 5)
  for (const side of [-1, 1]) {
    box(hero, paper, side * 10, 16, 12, 4, 20).rotation.z = side * .45
  }
  box(hero, ink, 32, 28, 4, 4, 56)
  plate(hero, ink, [[24, 60], [32, 75], [40, 60], [32, 48]], 0, 7)
  cloak.forEach(([x, y], i) => {
    const [u, v] = cloak[(i + 1) % cloak.length]
    const edge = box(echo, ink, (x + u) / 2, (y + v) / 2, 0, Math.hypot(u - x, v - y), 3)
    edge.rotation.z = Math.atan2(v - y, u - x)
  })

  return (target, progress, entry = 1, idle = 0, start = target) => {
    const [x, y] = stops[target]
    const [fromX, fromY] = stops[start]
    const lift = 24 * settle(entry, .25)
    base.position.z = -13 * settle(entry)
    dial.rotation.z = -idle * Math.PI / 2

    // The solid piece leads. A repeated strike pulls back before lunging again.
    const player = settle(Math.min(1, progress / .41))
    const server = settle(progress, .52)
    const strike = Math.sin(Math.PI * Math.min(1, progress / .5))
    const side = Math.sign(x)
    const repeat = start === target && target !== 0
    const retreat = (t: number) => repeat ? Math.sin(Math.PI * t) * 52 : 0
    hero.position.set(x + (fromX - x) * player + side * (7 * strike - retreat(player)),
      y + (fromY - y) * player - .4 * retreat(player), 11 + 6 * strike + lift)
    hero.scale.x = -side || 1
    echo.position.set(x + (fromX - x) * server + lift - side * retreat(server),
      y + (fromY - y) * server - .4 * retreat(server), 11)
    echo.visible = hero.position.distanceToSquared(echo.position) > 100
    targets.forEach(({ rival, pointer }, i) => {
      const selected = i + 1 === target
      const hit = selected ? Math.max(0, 1 - Math.abs(progress - .42) * 4) : 0
      rival.scale.y = 1 - .8 * settle(entry, .1 * i) - .2 * hit
      rival.rotation.z = (.08 - hit * .4) * (1 - i)
      pointer.position.z = 85 + 12 * hit
      pointer.visible = selected
    })
  }
}
