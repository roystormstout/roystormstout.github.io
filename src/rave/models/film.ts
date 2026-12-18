import type { Pose, Stage } from './stage'

export function film({ scene, group, box, disc, plate, ink, paper }: Stage): Pose {
  const reel = group(scene, 0, 0, -45)
  disc(reel, ink, 0, 0, 0, 106, 12)
  disc(reel, paper, 0, 0, 7, 98)
  disc(reel, ink, 0, 0, 9, 93)
  const sprockets = group(reel)
  for (let i = 0; i < 16; i++) {
    const angle = Math.PI * i / 8
    disc(sprockets, paper, Math.cos(angle) * 78, Math.sin(angle) * 78, 11, 9)
  }
  const frame = group(scene)
  frame.rotation.y = -.1
  box(frame, ink, 0, 0, 0, 318, 130, 12)
  box(frame, paper, 0, 0, 7, 312, 104)
  for (let i = -9; i <= 9; i++) {
    for (const y of [-58, 58]) box(frame, paper, i * 16, y, 7, 8, 5)
  }
  const sun = disc(frame, ink, 52, 18, 10, 23)
  plate(frame, ink, [[-154, -14], [-88, 39], [-12, -13], [67, 24], [154, -13], [154, -50], [-154, -50]], 11, 2)
  for (let i = 0; i < 5; i++) box(frame, paper, 0, -12 - i * 8, 15, 308, 2)
  box(frame, ink, 0, -30, 19, 310, 9)
  const train = group(frame, 0, -16, 25)
  box(train, paper, 0, 0, 0, 88, 21, 6)
  box(train, ink, 0, 0, 5, 83, 16, 5)
  for (let i = -3; i <= 3; i++) box(train, paper, i * 11, 1, 9, 7, 6)
  for (const x of [-30, 30]) disc(train, paper, x, -10, 8, 4)
  return (position, _pulse, entry = 1, idle = 0) => {
    const advance = (1 - entry) ** 2
    train.position.x = (position - .5) * 218 - Math.min(48, position * 218) * advance
    sun.position.y = 8 + position * 19
    reel.rotation.z = -position * Math.PI + advance * .68
    sprockets.rotation.z = -Math.PI / 8 * idle
    frame.position.y = 9 * advance
  }
}
