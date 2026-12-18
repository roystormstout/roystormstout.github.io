import * as THREE from 'three'
import type { Pose, Stage } from './stage'

export function rover({ scene, group, box, disc, ink, paper }: Stage): Pose {
  const rig = group(scene, 0, -18)
  const wheels: THREE.Group[] = []
  rig.rotation.set(.48, -.65, 0, 'XYZ')
  const shell = group(rig)
  const outline = group(rig)
  const sensors = group(shell)
  for (const x of [-65, 65]) {
    for (const z of [-38, 38]) box(outline, ink, x, 32, z, 2, 38, 2)
    box(outline, ink, x, 51, 0, 2, 2, 76)
  }
  for (const z of [-38, 38]) box(outline, ink, 0, 51, z, 130, 2, 2)
  box(rig, ink, 0, 0, 0, 178, 19, 88)
  box(rig, paper, 0, 12, 0, 171, 7, 84)
  box(shell, ink, 0, 32, 0, 130, 36, 76)
  box(shell, paper, 0, 51, 0, 120, 4, 64)
  for (let i = 0; i < 7; i++) box(shell, ink, -48 + i * 7, 54, 0, 3, 3, 44)
  box(sensors, ink, 28, 66, 0, 15, 28, 16)
  box(sensors, ink, 28, 84, 0, 31, 23, 81)
  const board = group(rig, 0, 22, 0)
  box(board, ink, 0, 0, 0, 140, 4, 76)
  box(board, paper, 0, 6, 0, 40, 8, 40)
  box(board, ink, 0, 11, 0, 25, 3, 25)
  for (const side of [-1, 1]) {
    for (let i = -2; i <= 2; i++) {
      box(board, paper, side * 38, 4, i * 11, 44, 3, 4)
      box(board, paper, side * 10 * i, 4, side * 27, 3, 3, 14)
    }
    const lens = group(sensors, 44, 84, 23 * side)
    lens.rotation.y = Math.PI / 2
    disc(lens, paper, 0, 0, 0, 9, 4)
    disc(lens, ink, 0, 0, 3, 6)
    for (const x of [-62, 62]) {
      const wheel = group(rig, x, 0, 52 * side)
      wheels.push(wheel)
      disc(wheel, ink, 0, 0, 0, 34, 28)
      disc(wheel, paper, 0, 0, 15 * side, 24, 3)
      disc(wheel, ink, 0, 0, 18 * side, 17, 5)
      disc(wheel, paper, 0, 0, 21 * side, 7)
      for (let i = 0; i < 3; i++) {
        const spoke = group(wheel)
        spoke.rotation.z = i * 2 * Math.PI / 3
        box(spoke, paper, 0, 11, 21 * side, 4, 12)
      }
      for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8
        box(wheel, ink, 34 * Math.sin(a), 34 * Math.cos(a), 0, 8, 5, 29).rotation.z = -a
      }
    }
  }
  return (angle, pass, entry = 1, idle = 0) => {
    for (const wheel of wheels) wheel.rotation.z = -angle
    shell.visible = pass === 0
    outline.visible = shell.visible && entry < 1
    board.visible = !shell.visible || entry < .65
    shell.scale.y = .08 + .92 * entry
    sensors.position.y = 2.5 * Math.sin(idle * Math.PI) ** 2
  }
}
