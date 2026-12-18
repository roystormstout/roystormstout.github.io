import * as THREE from 'three'

// Ambient progress is independent of the visitor's selected position and interaction.
export type Pose = (
  position: number, pulse: number, entry?: number, idle?: number, start?: number,
) => void

export function settle(progress: number, delay = 0) {
  const t = Math.max(0, (progress - delay) / (1 - delay))
  return 1 - t * t * (3 - 2 * t)
}

// Phase counts complete cycles so the wave fades in only once, not on every lap.
export function sweep(phase: number, index: number, count: number) {
  const wave = .5 + .5 * Math.cos(2 * Math.PI * (phase - index / count))
  return Math.min(1, phase * 6) * wave ** 3
}

// Every print uses the same 360 x 230 stage, lit from the upper left.
export function stage(inverted: boolean) {
  const scene = new THREE.Scene()
  const black = new THREE.MeshLambertMaterial({ color: 0x282a20, flatShading: true })
  const yellow = new THREE.MeshLambertMaterial({ color: 0xedff00, flatShading: true })
  const ink = inverted ? yellow : black
  const paper = inverted ? black : yellow
  const key = new THREE.DirectionalLight(0xffffff, 2.55)
  key.position.set(-3, 6, 7)
  scene.add(key, new THREE.AmbientLight(0xffffff, .85))

  function group(parent: THREE.Object3D, x = 0, y = 0, z = 0) {
    const part = new THREE.Group()
    part.position.set(x, y, z)
    parent.add(part)
    return part
  }

  function mesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material,
    x: number, y: number, z: number) {
    const part = new THREE.Mesh(geometry, material)
    part.position.set(x, y, z)
    parent.add(part)
    return part
  }

  const cube = new THREE.BoxGeometry()
  function box(parent: THREE.Object3D, material: THREE.Material, x: number, y: number, z: number,
    width: number, height: number, depth = 2) {
    const part = mesh(parent, cube, material, x, y, z)
    part.scale.set(width, height, depth)
    return part
  }

  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 24)
  cylinder.rotateX(Math.PI / 2)
  function disc(parent: THREE.Object3D, material: THREE.Material, x: number, y: number, z: number,
    radius: number, depth = 2) {
    const part = mesh(parent, cylinder, material, x, y, z)
    part.scale.set(radius, radius, depth)
    return part
  }

  function plate(parent: THREE.Object3D, material: THREE.Material, outline: number[][], z: number, depth: number) {
    const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)))
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth, bevelSize: 1.4, bevelThickness: 1.2, bevelSegments: 1,
    })
    return mesh(parent, geometry, material, 0, 0, z)
  }

  function dispose() {
    const geometries = new Set<THREE.BufferGeometry>([cube, cylinder])
    scene.traverse(object => {
      if (object instanceof THREE.Mesh) geometries.add(object.geometry)
    })
    geometries.forEach(geometry => geometry.dispose())
    black.dispose()
    yellow.dispose()
  }

  return { scene, ink, paper, group, box, disc, plate, mesh, dispose }
}

export type Stage = ReturnType<typeof stage>
