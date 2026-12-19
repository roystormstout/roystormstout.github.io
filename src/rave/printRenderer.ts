import { Color, MeshLambertMaterial, Vector3, WebGLRenderer } from 'three'
import { Projector, RenderableFace } from 'three/addons/renderers/Projector.js'
import type { Project } from '../projects'
import { createPrint } from './printModels'

type Model = ReturnType<typeof createPrint>
const maxWidth = 720

// All seven prints share one context. Idle prints keep their last frame.
function makeRenderer() {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true })
  if (!context || context.isContextLost()) return null
  return new WebGLRenderer({ canvas, context, antialias: true, alpha: true })
}

let gpu: WebGLRenderer | null | undefined

// Software fallback for WebGL-disabled browsers. Depth-test the projected triangles
// so that the door, wheel hubs and tile markings don't bleed through the front faces.
function softwareRenderer() {
  const projector = new Projector()
  let depth: Float32Array
  let image: ImageData
  let pixels: Uint32Array
  const rgba = new Uint8ClampedArray([0, 0, 0, 255])
  const packed = new Uint32Array(rgba.buffer)
  const light = new Vector3(-3, 6, 7).normalize()
  const color = new Color()

  return (model: Model, output: CanvasRenderingContext2D) => {
    const { width, height } = output.canvas
    if (!image || image.width !== width || image.height !== height) {
      depth = new Float32Array(width * height)
      image = new ImageData(width, height)
      pixels = new Uint32Array(image.data.buffer)
    }
    const { elements }: { elements: unknown[] } = projector.projectScene(model.scene, model.camera, false, false)
    depth.fill(Infinity)
    pixels.fill(0)
    for (const face of elements) {
      if (!(face instanceof RenderableFace) || !(face.material instanceof MeshLambertMaterial)) continue
      const a = face.v1.positionScreen
      const b = face.v2.positionScreen
      const c = face.v3.positionScreen
      const ax = (1 + a.x) * width / 2
      const ay = (1 - a.y) * height / 2
      const bx = (1 + b.x) * width / 2
      const by = (1 - b.y) * height / 2
      const cx = (1 + c.x) * width / 2
      const cy = (1 - c.y) * height / 2
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
      if (Math.abs(area) < .001) continue
      // The triangle's barycentric gradients are constant for the entire bounding box.
      const ux = (cy - ay) / area
      const uy = (ax - cx) / area
      const vx = (ay - by) / area
      const vy = (bx - ax) / area
      const intensity = (.85 + 2.55 * Math.max(0, face.normalModel.dot(light))) / Math.PI
      color.copy(face.material.color).multiplyScalar(intensity).convertLinearToSRGB()
      // Flat-shaded triangles share a single clamped RGBA value.
      rgba[0] = color.r * 255
      rgba[1] = color.g * 255
      rgba[2] = color.b * 255
      const pixel = packed[0]
      const right = Math.min(width, Math.ceil(Math.max(ax, bx, cx)))
      const bottom = Math.min(height, Math.ceil(Math.max(ay, by, cy)))
      const left = Math.max(0, Math.floor(Math.min(ax, bx, cx)))
      for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy))); y < bottom; y++) {
        const uRow = (y + .5 - ay) * uy
        const vRow = (y + .5 - ay) * vy
        for (let x = left; x < right; x++) {
          const u = (x + .5 - ax) * ux + uRow
          const v = (x + .5 - ax) * vx + vRow
          if (u < 0 || v < 0 || u + v > 1) continue
          const z = a.z + u * (b.z - a.z) + v * (c.z - a.z)
          const index = y * width + x
          if (z >= depth[index]) continue
          depth[index] = z
          pixels[index] = pixel
        }
      }
    }
    output.putImageData(image, 0, 0)
  }
}

let software: ReturnType<typeof softwareRenderer> | undefined

function layer(host: HTMLElement, width: number, height: number) {
  const image = document.createElement('canvas')
  image.width = width
  image.height = height
  const output = image.getContext('2d')
  if (!output) throw new Error('Cannot display the portfolio illustration: canvas unavailable.')
  host.append(image)
  return output
}

function render(model: Model, output: CanvasRenderingContext2D) {
  if (gpu === undefined) gpu = makeRenderer()
  if (!gpu || gpu.getContext().isContextLost()) {
    software ??= softwareRenderer()
    software(model, output)
    return
  }
  const { width, height } = output.canvas
  if (gpu.domElement.width !== width || gpu.domElement.height !== height) {
    gpu.setSize(width, height, false)
  }
  gpu.render(model.scene, model.camera)
  output.clearRect(0, 0, width, height)
  output.drawImage(gpu.domElement, 0, 0)
}

function meshButtons(host: HTMLElement, model: Model) {
  const buttons = host.closest('.mesh-controls')?.querySelectorAll<HTMLButtonElement>('button[value]')
  if (!buttons?.length) return
  const keys = Array.from(buttons, button => {
    const anchor = model.scene.getObjectByName(button.value)
    if (!anchor) throw new Error(`Missing artwork target: ${button.value}`)
    return { button, anchor }
  })
  const center = new Vector3()
  let lastPosition: number | undefined
  let lastEntry: number | undefined
  let lastPulse: number | undefined

  return (position: number, entry: number, pulse: number) => {
    // Idle motion doesn't change target positions.
    if (position === lastPosition && entry === lastEntry && pulse === lastPulse) return
    for (const { button, anchor } of keys) {
      center.setFromMatrixPosition(anchor.matrixWorld).project(model.camera)
      button.style.left = `${(1 + center.x) * 50}%`
      button.style.top = `${(1 - center.y) * 50}%`
    }
    lastPosition = position
    lastEntry = entry
    lastPulse = pulse
  }
}

export function mountPrint(host: HTMLElement, id: Project['id'], inverted: boolean) {
  function pixelWidth() {
    return Math.max(1, Math.min(maxWidth, Math.round(host.clientWidth * window.devicePixelRatio)))
  }
  let width = pixelWidth()
  let height = Math.round(width * 230 / 360)
  const output = layer(host, width, height)
  const model = createPrint(id, inverted)
  const cartBadges = id === 'xbox' ? model.scene.getObjectsByProperty('name', 'cart-badge') : []
  const positionButtons = meshButtons(host, model)
  let cutaway: CanvasRenderingContext2D | undefined
  let wheelAngle = 0
  let scanning = false
  let scanEnd: number | undefined
  function drawCutaway() {
    cutaway ??= layer(host, width, height)
    model.pose(wheelAngle, 1)
    render(model, cutaway)
  }
  function roll(angle: number, entry = 1, idle = 0) {
    wheelAngle = angle
    model.pose(angle, 0, entry, idle)
    render(model, output)
    if (scanning) drawCutaway()
  }
  function endScan() {
    window.clearTimeout(scanEnd)
    scanning = false
    host.classList.remove('scanning')
  }
  function draw(position: number, pulse = 0, entry = 1, idle = 0, start = position) {
    if (id === 'ironman') {
      if (!scanning) {
        drawCutaway()
        scanning = true
        host.classList.add('scanning')
      }
      window.clearTimeout(scanEnd)
      scanEnd = window.setTimeout(endScan, 1500)
      host.style.setProperty('--scan', `${22 + position * 56}%`)
      return
    }
    model.pose(position, pulse, entry, idle, start)
    render(model, output)
    positionButtons?.(position, entry, pulse)
  }

  function resize() {
    const next = pixelWidth()
    if (next === width || !host.clientWidth) return
    width = next
    height = Math.round(width * 230 / 360)
    output.canvas.width = width
    output.canvas.height = height
    if (cutaway) {
      cutaway.canvas.width = width
      cutaway.canvas.height = height
    }
    if (id === 'ironman') roll(wheelAngle)
    else render(model, output)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  window.addEventListener('resize', resize)
  return {
    roll, endScan, draw,
    setCart(cart: readonly number[]) {
      for (const [index, cover] of cartBadges.entries()) cover.visible = cart.includes(index)
    },
    dispose() {
      observer.disconnect()
      window.removeEventListener('resize', resize)
      endScan()
      model.dispose()
      host.replaceChildren()
    },
  }
}
