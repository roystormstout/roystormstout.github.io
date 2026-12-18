import * as THREE from 'three'
import type { Pose, Stage } from './stage'

export function arena({ scene, group, box, mesh, disc, plate, ink, paper }: Stage): Pose {
  const field = group(scene, 0, -20)
  field.rotation.set(-1, 0, .18)
  const outline = [[-163, -33], [-98, -98], [98, -98], [163, -33], [163, 33], [98, 98], [-98, 98], [-163, 33]]
  plate(field, ink, outline, -25, 23)
  plate(field, paper, outline, -21, 3).scale.set(1.01, 1.01, 1)
  plate(field, paper, outline, -1, 2).scale.set(.94, .91, 1)
  const crystal = new THREE.OctahedronGeometry(1)
  disc(field, ink, 0, 0, 4, 78)
  disc(field, paper, 0, 0, 6, 73)
  for (let i = 0; i < 12; i++) {
    const tick = group(field)
    tick.rotation.z = i * Math.PI / 6
    box(tick, ink, 0, 64, 8, 3, i % 3 === 0 ? 16 : 8)
  }
  for (const [x, y, height] of [[-120, 2, 38], [8, 74, 48], [117, -10, 42]]) {
    const rival = group(field, x, y, 5)
    rival.rotation.x = Math.PI / 2
    plate(rival, ink, [[-16, 0], [-9, 19], [-15, height - 8], [0, height], [15, height - 8], [9, 19], [16, 0]], -6, 12)
    box(rival, paper, 0, height - 12, 8, 19, 4)
    box(rival, ink, 0, height + 10, 0, 28, 4)
    box(rival, paper, -4, height + 10, 2, 16, 1.5)
  }

  // The solid avatar leads; its hollow server echo retraces the same dash.
  const silhouette = [[-28, 0], [-13, 33], [-24, 46], [-15, 69], [0, 78], [15, 69], [24, 46], [13, 33], [28, 0]]
  const hero = group(field)
  const echo = group(field)
  hero.rotation.x = echo.rotation.x = Math.PI / 2
  plate(hero, ink, silhouette, -8, 16)
  plate(hero, paper, [[-15, 48], [-10, 59], [0, 63], [10, 59], [15, 48], [0, 40]], 9, 2)
  box(hero, ink, 0, 52, 13, 22, 5)
  for (const side of [-1, 1]) {
    box(hero, paper, side * 11, 18, 10, 3, 23).rotation.z = side * .38
  }
  box(hero, ink, 31, 29, 3, 4, 58)
  mesh(hero, crystal, ink, 31, 66, 3).scale.set(8, 13, 8)
  silhouette.forEach(([x, y], i) => {
    const [u, v] = silhouette[(i + 1) % silhouette.length]
    box(echo, ink, (x + u) / 2, (y + v) / 2, 0, Math.hypot(u - x, v - y), 2.5).rotation.z = Math.atan2(v - y, u - x)
  })
  return (position, lag) => {
    hero.position.set((position - .5) * 113, -38, 10 + Math.abs(lag) * 14)
    echo.position.set(hero.position.x - lag * 113, -38, 10)
    echo.visible = Math.abs(lag) > .06
    hero.scale.x = position > .5 ? -1 : 1
  }
}
