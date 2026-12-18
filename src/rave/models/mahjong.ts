import { settle, type Pose, type Stage } from './stage'

export function mahjong({ scene, group, disc, plate, ink, paper }: Stage): Pose {
  const hand = group(scene)
  hand.rotation.set(-.28, -.14, 0)
  const outline = [[-42, -55], [-34, -63], [34, -63], [42, -55], [42, 55], [34, 63], [-34, 63], [-42, 55]]
  const [left, middle, right] = [3, 4, 5].map(dots => {
    const tile = group(hand, (dots - 4) * 92)
    plate(tile, ink, outline, -14, 25)
    plate(tile, paper, outline, 12, 4).scale.set(.91, .94, 1)
    for (let i = 0; i < dots; i++) {
      const x = dots === 3 ? (i - 1) * 16 : i === 4 ? 0 : i % 2 ? 17 : -17
      const y = dots === 3 ? (1 - i) * 33 : i === 4 ? 0 : i < 2 ? 30 : -30
      disc(tile, ink, x, y, 19, 13)
      disc(tile, paper, x, y, 21, 10)
      disc(tile, ink, x, y, 23, 6)
    }
    return tile
  })
  return (position, _pulse, entry = 1, idle = 0) => {
    const lift = 1 - position
    const hover = 5 * Math.sin(2 * Math.PI * idle)
    middle.position.set(0, (21 + hover) * lift - 32 * settle(entry, .32), 49 * lift)
    middle.rotation.set(.14 * lift, -.22 * lift, -.16 * lift)
    left.position.x = -92 - 20 * lift - 16 * settle(entry)
    right.position.x = 92 + 20 * lift + 16 * settle(entry, .16)
  }
}
