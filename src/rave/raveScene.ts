import * as THREE from 'three'
import { leadOffset } from './lead'

type Frame = {
  width: number
  height: number
  time: number
  x: number
  y: number
  scroll: number
  turn: number
  reaction: number
}

const vertexShader = `
  varying vec3 local;
  varying vec3 facing;
  #ifdef LEAD
    attribute vec3 spine;
    uniform float outlet;
  #endif

  void main() {
    local = position;
    facing = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    #ifdef LEAD
      // Pin the last bend to the lineup while the headphones turn independently.
      vec4 axis = projectionMatrix * modelViewMatrix * vec4(spine, 1.);
      gl_Position.x += (outlet - axis.x) * smoothstep(.72, .99, -axis.y);
    #endif
  }
`

const fragmentShader = `
  uniform vec3 ink;
  uniform vec3 paper;
  uniform float pitch;
  uniform float wink;
  uniform int plate;
  varying vec3 local;
  varying vec3 facing;

  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }

  float smile(vec2 p) {
    float blink = p.x > 0. ? wink : 0.;
    p.x = abs(p.x);
    vec2 radius = mix(vec2(.089, .237), vec2(.135, .03), blink);
    float eye = length((p - vec2(.226, .20)) / radius) - 1.;
    vec2 q = p - vec2(0., .073);
    vec2 end = vec2(.576, -.235);
    float arc = q.y * end.x < q.x * end.y
      ? abs(length(q) - length(end)) : length(q - end);
    vec2 dimple = q - end;
    dimple -= end * clamp(dot(dimple, end) / dot(end, end), -.146, .146);
    return min(eye, min(arc - .055, length(dimple) - .034));
  }

  void main() {
    vec3 n = normalize(facing);
    float front = abs(n.z);
    vec3 light = normalize(vec3(-.64, .83, .52));
    float lit = dot(n, light);
    float edge = 1. - smoothstep(.025, .28, front);
    float density;

    if (plate == 0) {
      // Black ink carried from the cheek into the shadow at the edge.
      density = .026 + .94 * pow(1. - smoothstep(-.87, .61, lit), 1.6);
      density += .28 * pow(1. - front, 2.);
      density += .34 * smoothstep(.62, .98, abs(local.x));
      density = max(density, edge);
      if (local.z > 0. && smile(local.xy) < 0.) density = 1.;
    } else if (plate == 1) {
      density = .042 + .71 * (1. - smoothstep(-.95, .62, lit));
      density = max(density, edge);
    } else {
      float gleam = pow(max(0., dot(n, normalize(vec3(-.42, .57, 1.)))), 14.);
      density = 1. - .17 * max(lit, 0.) - .66 * gleam;
      if (plate == 3) {
        float pleat = sin(atan(local.y, local.x) * 96. + local.z * 10.);
        density += .20 * pleat * (1. - front * .6);
      }
      if (plate == 4) {
        float radius = length(local.xz);
        if (radius > .155 && radius < .279) {
          float sector = floor(atan(local.z, local.x) * 5.093);
          float ring = floor((radius - .155) / .062);
          density = mix(.085, .995, mod(sector + ring, 2.));
        } else if (radius < .092) {
          density = .035;
        }
      }
      density = max(density, edge);
    }

    // Rotate the screen independently of the object, as on a printed photo.
    vec2 pixel = gl_FragCoord.xy;
    vec2 grid = mat2(.866, .5, -.5, .866) * pixel * (6.283185 / pitch);
    float dots = .5 + .25 * (cos(grid.x) + cos(grid.y));
    float grit = hash(floor(pixel)) - .5;
    float amount = smoothstep(-.065, .065, density - dots + grit * .29);
    if (density >= .999) amount = 1.;
    gl_FragColor = vec4(mix(paper, ink, amount), 1.);
    #include <colorspace_fragment>
  }
`

export function createRave(canvas: HTMLCanvasElement, context: WebGL2RenderingContext) {
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 12)
  camera.position.z = 6

  const pitch = { value: 5 }
  const wink = { value: 0 }
  const materials = Array.from({ length: 5 }, (_, plate) => new THREE.ShaderMaterial({
    uniforms: {
      paper: { value: new THREE.Color(0xedff00) },
      ink: { value: new THREE.Color(0x090a07) },
      plate: { value: plate },
      pitch,
      wink,
    },
    vertexShader,
    fragmentShader,
  }))
  const [face, yellow, black, padding, record] = materials
  const geometries = new Set<THREE.BufferGeometry>()
  function add(parent: THREE.Group, geometry: THREE.BufferGeometry, material: THREE.Material) {
    geometries.add(geometry)
    const mesh = new THREE.Mesh(geometry, material)
    parent.add(mesh)
    return mesh
  }

  const head = new THREE.Group()
  scene.add(head)
  add(head, new THREE.SphereGeometry(1, 80, 56), face)

  function band(radius: number, thickness: number, depth: number, z: number, material: THREE.Material) {
    const arc = new THREE.Shape()
    arc.absarc(0, 0, radius, .12, Math.PI - .12, false)
    arc.absarc(0, 0, radius - thickness, Math.PI - .12, .12, true)
    arc.closePath()
    const shell = new THREE.ExtrudeGeometry(arc, {
      depth, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 36,
    })
    add(head, shell, material).position.set(0, 0, z - depth / 2)
  }
  band(1.26, .087, .29, 0, black)
  band(1.236, .018, .012, .149, yellow)
  band(1.155, .097, .24, 0, black)

  for (const side of [-1, 1]) {
    const ear = new THREE.Group()
    head.add(ear)
    ear.rotation.y = side * Math.PI / 2
    ear.position.set(side * .95, -.035, 0)

    const disc = (radius: number, depth: number, z: number, material: THREE.Material) => {
      const cap = add(ear, new THREE.CylinderGeometry(radius, radius, depth, 56), material)
      cap.rotation.x = Math.PI / 2
      cap.position.z = z
    }
    const ring = (radius: number, tube: number, z: number, material: THREE.Material) => {
      add(ear, new THREE.TorusGeometry(radius, tube, tube > .05 ? 16 : 8, 64), material).position.z = z
    }
    disc(.37, .18, .047, black)
    ring(.38, .126, .062, padding)
    disc(.438, .185, .225, black)
    ring(.438, .017, .189, yellow)
    ring(.405, .065, .285, black)
    disc(.365, .063, .35, yellow)
    ring(.339, .025, .38, black)
    disc(.31, .036, .39, record)
    ring(.112, .012, .409, yellow)
    disc(.031, .019, .409, black)

    add(ear, new THREE.BoxGeometry(.316, .215, .149), black).position.set(0, .484, .199)
    for (let i = 0; i < 3; i++) {
      add(ear, new THREE.BoxGeometry(.251, .012, .012), yellow).position.set(0, .473 + i * .037, .275)
    }
  }

  const jack = add(head, new THREE.CylinderGeometry(.058, .034, .21, 24), black)
  jack.position.set(1.19, -.55, 0)
  const cord = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.19, -.59, 0),
    new THREE.Vector3(1.18, -.82, .08),
    new THREE.Vector3(.96, -1.02, .17),
    new THREE.Vector3(.64, -1.18, .24),
    new THREE.Vector3(.58, -1.48, .34),
    new THREE.Vector3(.86, -1.83, .43),
    new THREE.Vector3(1.05, -3, .5),
  ])
  const tube = new THREE.TubeGeometry(cord, 80, .021, 12, false)
  const { tubularSegments, radialSegments } = tube.parameters
  const spine = new THREE.BufferAttribute(new Float32Array(tube.attributes.position.count * 3), 3)
  for (let i = 0; i <= tubularSegments; i++) {
    const { x, y, z } = cord.getPointAt(i / tubularSegments)
    for (let j = 0; j <= radialSegments; j++) spine.setXYZ(i * (radialSegments + 1) + j, x, y, z)
  }
  tube.setAttribute('spine', spine)
  const lead = black.clone()
  lead.defines = { LEAD: 1 }
  lead.uniforms.outlet = { value: 0 }
  materials.push(lead)
  add(head, tube, lead)

  return {
    resize(width: number, height: number) {
      const ratio = Math.min(window.devicePixelRatio, 2, 2048 / Math.max(width, height))
      renderer.setDrawingBufferSize(width, height, ratio)
      const halfHeight = Math.max(1.395, 1.59 * height / width)
      const halfWidth = halfHeight * width / height
      lead.uniforms.outlet.value = 2 * leadOffset(width, height) / width
      camera.left = -halfWidth
      camera.right = halfWidth
      camera.top = halfHeight
      camera.bottom = -halfHeight
      camera.updateProjectionMatrix()
      pitch.value = ratio * THREE.MathUtils.clamp(width / 132, 3.4, 6.4)
    },
    render({ time, x, y, scroll, turn, reaction }: Frame) {
      const nod = Math.sin(reaction * Math.PI * 2) * (1 - reaction)
      wink.value = Math.sin(Math.min(1, reaction * 1.6) * Math.PI) ** 2
      head.rotation.set(
        .05 + y * .12 + Math.sin(time * 1.63) * .046 - scroll * .2 + nod * .28,
        -.42 + x * .21 + Math.sin(time * .71) * .11 + turn * 1.12,
        -.23 + Math.sin(time * 1.63) * .052 + scroll * .42,
        'ZXY',
      )
      head.position.y = -.105 + .03 * Math.sin(time * 1.63) - nod * .055
      renderer.render(scene, camera)
    },
    dispose() {
      geometries.forEach(geometry => geometry.dispose())
      materials.forEach(material => material.dispose())
      renderer.dispose()
    },
  }
}
