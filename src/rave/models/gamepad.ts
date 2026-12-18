import * as THREE from 'three'
import { settle, type Pose, type Stage } from './stage'

export function gamepad(stage: Stage): Pose {
  const { scene, group, box, disc, plate, ink, paper } = stage
  const pad = group(scene, 0, -47)
  pad.scale.setScalar(.83)
  pad.rotation.set(-.26, -.12, .04)
  const shelf = gameShelf(stage)
  const outline = [
    [-130, -51], [-112, 39], [-88, 61], [-42, 61], [-30, 49], [30, 49], [42, 61],
    [88, 61], [112, 39], [130, -51], [114, -70], [89, -70], [53, -35], [-53, -35],
    [-89, -70], [-114, -70],
  ]
  plate(pad, ink, outline, -14, 18)
  plate(pad, paper, outline, 5, 3).scale.set(.985, .97, 1)
  plate(pad, ink, outline, 9, 8).scale.set(.96, .91, 1)
  const sticks = [-1, 1].map(side => {
    const stick = side < 0 ? group(pad, -73, 16) : group(pad, 14, -11)
    box(pad, ink, side * 63, 61, -6, 38, 15, 19)
    disc(stick, paper, 0, 0, 19, 19)
    disc(stick, ink, 0, 0, 24, 15, 9)
    disc(stick, paper, 0, 0, 29, 10)
    disc(stick, ink, 0, 0, 31, 7)
    for (let i = 0; i < 6; i++) {
      box(pad, paper, side * (88 + i * 3.4), -24 - i * 4.5, 18, 14, 1.8).rotation.z = side * .5
    }
    return stick
  })
  const dpad = group(pad, -31, -9, 23)
  box(dpad, paper, 0, 0, 0, 13, 40, 6)
  box(dpad, paper, 0, 0, 0, 40, 13, 6)
  plate(dpad, ink, [[10, 3], [15, 0], [10, -3]], 3, 1)
  for (const tilt of [-1, 1]) box(pad, paper, -6, 26, 19, 22, 4).rotation.z = tilt * .78
  const a = group(pad, 70, -9)
  // Compensate for the ink in the letter so the face reads like the solid keys.
  disc(a, paper, 0, 0, 0, 11.5, 8).name = 'A'
  for (const side of [-1, 1]) {
    box(a, ink, side * 2.4, 0, 5, 2.5, 12).rotation.z = side * .36
  }
  box(a, ink, 0, -2, 5, 6, 2)
  const keys = [disc(pad, paper, 70, 40, 22, 10, 8), disc(pad, paper, 95, 16, 22, 10, 8),
    a, disc(pad, paper, 45, 16, 22, 10, 8)]
  return (index, progress, entry = 1, idle = 0, start = index) => {
    sticks.forEach((stick, i) => { stick.position.z = 42 * settle(entry, i * .12) })
    const press = start === index ? Math.sin(Math.PI * progress ** .65) : 0
    dpad.rotation.y = start === index ? 0 : .28 * Math.sin(Math.PI * progress)
    shelf(index, start, progress, entry, idle)
    keys.forEach((button, i) => {
      button.position.z = 22 + 46 * settle(entry, .14 + i * .08)
    })
    a.position.z -= 5 * press
    a.position.y = -9 - 2 * press
    a.scale.set(1 - .16 * press, 1 - .16 * press, 1)
  }
}

function gameShelf({ scene, group, box, plate, disc, mesh, ink, paper }: Stage) {
  const covers = Array.from({ length: 3 }, () => {
    const cover = group(scene)
    box(cover, ink, 0, 0, 0, 58, 72, 6)
    box(cover, paper, 0, 0, 4, 52, 66)
    box(cover, ink, 0, 0, 6, 47, 60)
    const badge = group(cover, 19, 25, 16)
    badge.name = 'cart-badge'
    badge.visible = false
    box(badge, paper, 0, 0, 0, 24, 24)
    box(badge, ink, 0, 0, 2, 20, 20)
    box(badge, paper, -4, -2, 4, 8, 3.5).rotation.z = -.78
    box(badge, paper, 3, 0, 4, 14, 3.5).rotation.z = .84
    return cover
  })
  const [race, planet, peaks] = covers
  const lane = [[4, 4], [5, 4], [21, -26], [17, -26]]
  plate(race, paper, lane, 8, 1)
  plate(race, paper, lane.map(([x, y]) => [-x, y]), 8, 1)
  disc(race, paper, 0, 14, 8, 9)
  const car = group(race)
  plate(car, paper, [[-12, -18], [-12, -11], [-7, -4], [7, -4], [12, -11], [12, -18]], 11, 1)
  box(car, ink, 0, -8, 14, 13, 4)
  for (const side of [-1, 1]) box(car, ink, side * 7, -15, 14, 7, 3)
  disc(planet, paper, -3, 6, 9, 12)
  const ring = mesh(planet, new THREE.TorusGeometry(19, 2, 5, 36), paper, -3, 6, 10)
  ring.rotation.z = .48
  ring.scale.y = .38
  const ship = plate(planet, paper, [[-7, -25], [17, -7], [14, -22], [9, -18]], 8, 1)
  plate(peaks, paper, [[-20, -20], [-4, 14], [5, -3], [11, 5], [20, -20]], 8, 1)
  box(peaks, paper, -4, 17, 9, 3, 16)
  const flag = group(peaks, -4, 21, 0)
  plate(flag, paper, [[0, 3], [12, 0], [0, -3]], 9, 1)

  const frame = group(scene, 0, 67, 18)
  for (const x of [-1, 1]) {
    for (const y of [-1, 1]) {
      box(frame, ink, x * 32, y * 44, 0, 12, 3)
      box(frame, ink, x * 37, y * 39, 0, 3, 12)
    }
  }

  return (index: number, start: number, progress: number, entry: number, idle: number) => {
    const slide = start === index ? 0 : settle(progress)
    const spread = settle(entry)
    frame.visible = entry > .9 && (slide < .12 || slide > .88)
    const wave = Math.sin(idle * 2 * Math.PI)
    covers.forEach((cover, i) => {
      // Shrink the outgoing case out of view as it wraps to the other end.
      const offset = (i - index + covers.length + 1.5 + slide) % covers.length - 1.5
      const distance = Math.abs(offset)
      const depth = Math.min(1, distance)
      // Only the focused game's artwork moves. Leave the controller at rest.
      const motion = wave * (1 - depth)
      if (cover === race) car.position.x = 4 * motion
      if (cover === planet) {
        ship.position.x = 4 * motion
        ship.position.y = 3 * motion
      }
      if (cover === peaks) flag.rotation.z = .38 * motion
      const scale = 1 - 2 * (distance - depth)
      cover.visible = scale > .01
      cover.position.set(offset * (78 + 42 * spread), 67 - 9 * depth, -24 * depth)
      cover.rotation.y = -.32 * offset
      cover.scale.setScalar((1.05 - .28 * depth) * (1 - .24 * spread) * scale)
    })
  }
}
