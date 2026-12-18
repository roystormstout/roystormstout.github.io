import * as THREE from 'three'
import type { Pose, Stage } from './stage'

export function gamepad({ scene, group, box, disc, plate, mesh, ink, paper }: Stage): Pose {
  const pad = group(scene)
  const outline = [
    [-124, -51], [-100, 38], [-76, 57], [-42, 57], [-30, 47], [30, 47], [42, 57],
    [76, 57], [100, 38], [124, -51], [110, -67], [89, -67], [53, -31], [-53, -31],
    [-89, -67], [-110, -67],
  ]
  plate(pad, ink, outline, -14, 18)
  plate(pad, paper, outline, 5, 3).scale.set(.985, .97, 1)
  plate(pad, ink, outline, 9, 8).scale.set(.96, .91, 1)
  for (const side of [-1, 1]) {
    box(pad, ink, side * 63, 55, -6, 38, 15, 19)
    disc(pad, paper, side * 31, -7, 19, 19)
    disc(pad, ink, side * 31, -7, 24, 15, 9)
    disc(pad, paper, side * 31, -7, 29, 10)
    disc(pad, ink, side * 31, -7, 31, 7)
    for (let i = 0; i < 6; i++) {
      box(pad, paper, side * (88 + i * 3.4), -24 - i * 4.5, 18, 14, 1.8).rotation.z = side * .5
    }
    const traces = group(scene, 0, 0, -50)
    traces.scale.x = side
    for (let i = 0; i < 3; i++) {
      const y = 59 - i * 12
      box(traces, ink, 106 + i * 5, y - 12, 0, 52, 2)
      box(traces, ink, 138 + i * 5, y - 6, 0, 18, 2).rotation.z = Math.PI / 4
      box(traces, ink, 154 + i * 5, y, 0, 20, 2)
      disc(traces, ink, 164 + i * 5, y, 0, 3)
    }
    box(pad, paper, side * 66, 39, 18, 26, 2)
  }
  box(pad, paper, -70, 15, 21, 12, 38, 6)
  box(pad, paper, -70, 15, 21, 38, 12, 6)
  for (const tilt of [-1, 1]) box(pad, paper, 0, 26, 19, 22, 4).rotation.z = tilt * .78
  const keys = [[70, 30], [85, 15], [70, 0], [55, 15]].map(([x, y]) =>
    disc(pad, paper, x, y, 22, 6, 8))
  const halo = group(scene, 0, 0, -65)
  for (let i = 0; i < 3; i++) {
    const arc = new THREE.TorusGeometry(100, 2.2, 5, 28, 1.76)
    mesh(halo, arc, ink, 0, 0, 0).rotation.z = i * Math.PI * 2 / 3
  }
  return (position, pulse) => {
    pad.rotation.set(-.42, -.54 + 1.08 * position, .14)
    halo.rotation.z = position * .75
    keys.forEach((button, i) => { button.position.z = 22 - 4 * pulse * (i % 2 ? .5 : 1) })
  }
}
