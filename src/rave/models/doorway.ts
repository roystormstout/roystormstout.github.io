import type { Pose, Stage } from './stage'

export function doorway({ scene, group, box, disc, plate, ink, paper }: Stage): Pose {
  const frame = group(scene)
  for (let i = 0; i < 5; i++) {
    const width = 145 + i * 23
    for (const side of [-1, 1]) box(frame, ink, side * width / 2, 0, -i * 19, 3, 176 + i * 7, 4)
    box(frame, ink, 0, 88 + i * 3.5, -i * 19, width + 3, 3, 4)
  }
  box(frame, ink, 0, -90, 0, 305, 4, 9)
  const heart = plate(frame, ink, [[0, -46], [-49, 7], [-49, 28], [-33, 43], [-15, 43],
    [0, 28], [15, 43], [33, 43], [49, 28], [49, 7]], -42, 16)
  const hinge = group(frame, -68, 0, 8)
  box(hinge, ink, 68, 0, 0, 136, 172, 9)
  for (const side of [-1, 1]) {
    for (const x of [9, 127]) box(hinge, paper, x, 0, side * 5, 2, 155)
    for (const y of [-77, 77]) box(hinge, paper, 68, y, side * 5, 120, 2)
    disc(hinge, paper, 114, 0, side * 8, 6, 8)
  }
  return (position, _pulse, entry = 1, idle = 0) => {
    hinge.rotation.y = -(1 - position) * (2.13 - 1.43 * (1 - entry) ** 3)
    heart.rotation.y = .45 * position - .23
    heart.position.y = 6 * Math.sin(2 * Math.PI * idle)
  }
}
