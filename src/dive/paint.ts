import * as T from 'three'
import { build, type Habitat } from './models.ts'
import { photo, level, gates, type Journey, type Gate } from './path.ts'
type Context = CanvasRenderingContext2D
const linear = (x: number) => Math.min(1, Math.max(0, x))
const smooth = (x: number) => linear(x) ** 2 * (3 - 2 * linear(x))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const projection = new T.Matrix4(),
  local = new T.Matrix4()
const vector = new T.Vector3()
const mats = new Map<number, number[]>()
function shades(hex: number) {
  if (!mats.has(hex))
    mats.set(
      hex,
      Array.from({ length: 16 }, (_, i) => {
        const f = 0.57 + i * 0.042
        const rgb = [hex >> 16, (hex >> 8) & 255, hex & 255].map((v, j) =>
          Math.min(255, Math.round(v * f + 2 * j)),
        )
        return (255 << 24) | (rgb[2] << 16) | (rgb[1] << 8) | rgb[0]
      }),
    )
  return mats.get(hex)!
}
type Tri = [number, number, number, number, number, number, number, number, number, number]
// Render the exact same articulated Three scene on devices without WebGL.
// Camera clipping occurs before the painter's depth test. No poster fallback.
export function triangles(scene: T.Scene, camera: T.PerspectiveCamera, w: number, h: number) {
  const list: Tri[] = []
  projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  scene.traverseVisible((obj) => {
    if (!(obj instanceof T.Mesh)) return
    local.multiplyMatrices(projection, obj.matrixWorld)
    const values = local.elements
    const geo = obj.geometry,
      pos = geo.attributes.position,
      idx = geo.index?.array
    const ps = pos.array,
      verts = new Float32Array(pos.count * 3)
    const palette = shades(obj.material.color.getHex())
    for (let j = 0; j < ps.length; j += 3) {
      const x = ps[j],
        y = ps[j + 1],
        z = ps[j + 2]
      const d = values[3] * x + values[7] * y + values[11] * z + values[15]
      verts[j + 2] = d
      verts[j] = w * 0.5 * (1 + (values[0] * x + values[4] * y + values[8] * z + values[12]) / d)
      verts[j + 1] = h * 0.5 * (1 - (values[1] * x + values[5] * y + values[9] * z + values[13]) / d)
    }
    const n = idx?.length ?? pos.count,
      m = obj.matrixWorld.elements
    for (let j = 0; j < n; j += 3) {
      const a = 3 * (idx ? idx[j] : j),
        b = 3 * (idx ? idx[j + 1] : j + 1),
        c = 3 * (idx ? idx[j + 2] : j + 2)
      const ax = verts[a],
        ay = verts[a + 1],
        bx = verts[b],
        by = verts[b + 1],
        cx = verts[c],
        cy = verts[c + 1]
      if (
        Math.min(verts[a + 2], verts[b + 2], verts[c + 2]) < 5 ||
        Math.min(ax, bx, cx) > w ||
        Math.max(ax, bx, cx) < 0 ||
        Math.min(ay, by, cy) > h ||
        Math.max(ay, by, cy) < 0
      )
        continue
      const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
      if (area >= -0.09) continue
      const ux = ps[b] - ps[a],
        uy = ps[b + 1] - ps[a + 1],
        uz = ps[b + 2] - ps[a + 2]
      const vx = ps[c] - ps[a],
        vy = ps[c + 1] - ps[a + 1],
        vz = ps[c + 2] - ps[a + 2]
      const ix = m[0] * ux + m[4] * uy + m[8] * uz,
        iy = m[1] * ux + m[5] * uy + m[9] * uz,
        iz = m[2] * ux + m[6] * uy + m[10] * uz
      const jx = m[0] * vx + m[4] * vy + m[8] * vz,
        jy = m[1] * vx + m[5] * vy + m[9] * vz,
        jz = m[2] * vx + m[6] * vy + m[10] * vz
      const nx = iy * jz - iz * jy,
        ny = iz * jx - ix * jz,
        nz = ix * jy - iy * jx
      const l = (-0.424 * nx + 0.707 * ny + 0.566 * nz) / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1)
      list.push([
        ax,
        ay,
        bx,
        by,
        cx,
        cy,
        1 / verts[a + 2],
        1 / verts[b + 2],
        1 / verts[c + 2],
        palette[Math.round(15 * linear(l * 0.8 + 0.24))],
      ])
    }
  })
  return list
}
// Barycentric fill, interpolating reciprocal depth. Cache the frame buffers
// and composite once instead of submitting thousands of Canvas path calls.
export function rasterize(faces: Tri[], w: number, h: number, pixels: Uint32Array, depth: Float32Array) {
  pixels.fill(0)
  depth.fill(0)
  for (const [ax, ay, bx, by, cx, cy, za, zb, zc, rgba] of faces) {
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))),
      x1 = Math.min(w, Math.ceil(Math.max(ax, bx, cx)))
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))),
      y1 = Math.min(h, Math.ceil(Math.max(ay, by, cy)))
    const abx = bx - ax,
      aby = by - ay,
      acx = cx - ax,
      acy = cy - ay
    const inv = 1 / (abx * acy - aby * acx)
    const du = acy * inv,
      dv = -aby * inv
    for (let y = y0; y < y1; y++) {
      const dy = y + 0.5 - ay
      let u = du * (x0 + 0.5 - ax) - acx * dy * inv
      let v = dv * (x0 + 0.5 - ax) + abx * dy * inv
      for (let x = x0, k = y * w + x0; x < x1; x++, k++, u += du, v += dv) {
        if (u < 0 || v < 0 || u + v > 1) continue
        const z = za + u * (zb - za) + v * (zc - za)
        if (z > depth[k]) {
          pixels[k] = rgba
          depth[k] = z
        }
      }
    }
  }
}
function makeSurface() {
  const surface = document.createElement('canvas')
  const c = surface.getContext('2d')!
  let frame: ImageData, pixels: Uint32Array, depth: Float32Array
  return (ctx: Context, scene: T.Scene, cam: T.PerspectiveCamera, w: number, h: number) => {
    if (!frame || w !== surface.width || h !== surface.height) {
      surface.width = w
      surface.height = h
      frame = c.createImageData(w, h)
      pixels = new Uint32Array(frame.data.buffer)
      depth = new Float32Array(w * h)
    }
    rasterize(triangles(scene, cam, w, h), w, h, pixels, depth)
    c.putImageData(frame, 0, 0)
    ctx.drawImage(surface, 0, 0)
  }
}
const images = new Map<string, HTMLImageElement>()
function loadImage(id: number) {
  const url = photo(id)
  if (!images.has(url)) {
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    images.set(url, img)
  }
  return images.get(url)!
}
const D = 680
export const worldHeight = (aspect: number) => Math.max(560, 395 / aspect)
const point = (g: Gate, w: number, h: number) => new T.Vector3(g.x * w * 0.5, g.y * h * 0.5, 0)
export function viewCamera(w: number, h: number) {
  return new T.PerspectiveCamera((360 / Math.PI) * Math.atan(worldHeight(w / h) / 2 / D), w / h, 5, 5000)
}
export function createPainter(element: HTMLCanvasElement) {
  const software = makeSurface()
  const ctx = element.getContext('2d', { alpha: false })!
  const overlay = document.createElement('canvas'),
    nested = overlay.getContext('2d')!
  const glSurface = document.createElement('canvas')
  const diffuse = document.createElement('canvas'),
    soft = diffuse.getContext('2d')!
  let blurred: HTMLImageElement | undefined
  let renderer: T.WebGLRenderer | null = null
  try {
    const gl = glSurface.getContext('webgl2', { alpha: true, antialias: true })
    if (gl) {
      renderer = new T.WebGLRenderer({ canvas: glSurface, context: gl, antialias: true, alpha: true })
      renderer.setClearColor(0, 0)
      glSurface.addEventListener('webglcontextlost', () => {
        renderer = null
      })
    }
  } catch {
    renderer = null
  }
  const models = new Map<number, Habitat>()
  let w = 0,
    h = 0,
    cam = viewCamera(1, 1)
  const dot = new T.Vector3()
  function drawScene(
    c: Context,
    id: number,
    time: number,
    dist: number,
    x: number,
    y: number,
    turn: number,
    lift: number,
  ) {
    const i = level(id),
      macro = id % 3 === 2
    let place = models.get(id)
    if (!place) {
      place = build(id)
      models.set(id, place)
    }
    const img = loadImage(id)
    cam.position.set(x, y, dist)
    cam.updateMatrixWorld()
    const ratio = img.naturalWidth / (img.naturalHeight || 1) || 1.53
    const dh = Math.max(h, w / ratio) * 1.11 * Math.max(1, (D + 1700) / (dist + 1700))
    const ox = (w - dh * ratio) / 2,
      oy = (h - dh) / 2
    const px = Math.max(ox, Math.min(-ox, ((x * h) / worldHeight(w / h)) * 0.23)),
      py = Math.max(oy, Math.min(-oy, ((y * h) / worldHeight(w / h)) * 0.23))
    if (img.naturalWidth) {
      if (macro && blurred !== img) {
        diffuse.width = Math.round(800 * ratio)
        diffuse.height = 800
        soft.filter = 'blur(5px) brightness(57%)'
        soft.drawImage(img, 0, 0, diffuse.width, 800)
        blurred = img
      }
      c.drawImage(macro ? diffuse : img, ox - px, oy + py, dh * ratio, dh)
    } else {
      c.fillStyle = i >= 5 ? '#26223d' : '#527878'
      c.fillRect(0, 0, w, h)
    }
    if (macro) {
      const shadow = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, h * 0.64)
      shadow.addColorStop(0, '#91613724')
      shadow.addColorStop(1, '#160d14a0')
      c.fillStyle = shadow
      c.fillRect(0, 0, w, h)
    }
    place.update(time, turn, lift, (worldHeight(w / h) * w) / h, worldHeight(w / h))
    if (renderer) {
      renderer.render(place.scene, cam)
      c.drawImage(glSurface, 0, 0)
    } else software(c, place.scene, cam, w, h)
    c.save()
    const cold = i === 5 || i === 7
    c.fillStyle = cold ? '#8ddfff' : i === 6 ? '#ffb745' : '#fff5bc'
    c.globalCompositeOperation = 'lighter'
    for (let j = 0; j < 58; j++) {
      const z = 400 * Math.cos(j * 8) - 100
      if (z > dist - 25) continue
      const u = ((j * 733.2 + time * (7 + 3 * Math.sin(j))) % 1300) - 650
      const v = ((j * 113 + time * (cold ? 11 : 6)) % 840) - 420
      dot.set(u + 18 * Math.sin(time * 0.56 + j), v + 7 * Math.cos(time * 0.76 + j), z).project(cam)
      if (Math.abs(dot.x) > 1 || Math.abs(dot.y) > 1) continue
      const r = Math.max(0.5, Math.min(3.4, (h * 0.0016 * D) / (dist - z)))
      c.globalAlpha = 0.27 + 0.22 * Math.sin(j + time * 1.4)
      c.beginPath()
      c.ellipse(((dot.x + 1) * w) / 2, ((1 - dot.y) * h) / 2, r, r * 0.68, j + time, 0, Math.PI * 2)
      c.fill()
    }
    c.restore()
  }
  function render(
    journey: Journey,
    time: number,
    lookX: number,
    lookY: number,
    turn: number,
    tilt: number,
  ) {
    if (element.width !== w || element.height !== h) {
      w = overlay.width = element.width
      h = overlay.height = element.height
      cam = viewCamera(w, h)
      renderer?.setSize(w, h, false)
    }
    const id = journey.current,
      progress = journey.position - journey.edge
    const gatesHere = gates(id)
    const focus = gatesHere.find((g) => g.id === journey.next)
    const height = worldHeight(w / h),
      width = (height * w) / h
    const aim = focus ? point(focus, width, height) : new T.Vector3()
    if (focus && focus.id % 3 === 2 && models.get(id)?.feature.children.length) aim.y += height * 0.114
    const p = smooth(progress),
      dist = D * Math.pow(5, -p)
    const x = lerp(lookX * width * 0.23, aim.x, 1 - (1 - p) ** 2)
    const y = lerp(lookY * height * 0.22, aim.y, 1 - (1 - p) ** 2)
    if (p < 0.966) drawScene(ctx, id, time, dist, x, y, turn, tilt)
    const projected = gatesHere.map((g) => {
      const v = point(g, width, height).project(cam)
      return { gate: g, x: (1 + v.x) / 2, y: (1 - v.y) / 2 }
    })
    if (progress > 0 && focus) {
      const next = journey.next
      const center = aim.project(cam)
      const cx = p < 0.966 ? w * (1 + center.x) * 0.5 : w / 2,
        cy = p < 0.966 ? h * (1 - center.y) * 0.5 : h / 2
      const dx = (cx - w / 2) * (1 - p),
        dy = (cy - h / 2) * (1 - p)
      const radius = Math.hypot(w, h) * (0.04 + 0.89 * Math.pow(p, 1.68))
      drawScene(nested, next, time, D * (1 + 1.65 * (1 - p) ** 2), 0, 0, 0, 0)
      const mask = nested.createRadialGradient(cx - dx, cy - dy, radius * 0.48, cx - dx, cy - dy, radius)
      mask.addColorStop(0, '#000')
      mask.addColorStop(1, '#0000')
      if (p < 0.966) {
        nested.globalCompositeOperation = 'destination-in'
        nested.fillStyle = mask
        nested.fillRect(0, 0, w, h)
        nested.globalCompositeOperation = 'source-over'
      }
      ctx.globalAlpha = smooth(p * 4.3)
      ctx.drawImage(overlay, dx, dy)
      ctx.globalAlpha = 1
    }
    if (!progress) for (const g of gatesHere) loadImage(g.id)
    return projected
  }
  const ray = new T.Raycaster()
  function pick(id: number, u: number, v: number) {
    const place = models.get(id)
    if (!place || id % 3 === 2) return
    const pin = gates(id).find((g) => g.id % 3 === 2)
    if (pin && place.feature.children.length) {
      const center = place.feature.position.clone().project(cam)
      const radius = Math.max(23, h * (id % 3 ? 0.082 : 0.052))
      if (Math.hypot(((center.x - u) * w) / 2, ((center.y - v) * h) / 2) < radius) return pin.id
    }
    ray.setFromCamera(new T.Vector2(u, v), cam)
    const hit = ray.intersectObject(place.root, true)[0]
    for (let obj: T.Object3D | null = hit?.object; obj; obj = obj.parent) {
      const destination = obj.userData.destination
      if (destination !== undefined && gates(id).some((g) => g.id === destination))
        return destination as number
    }
  }
  return {
    render,
    pick,
    hardware: !!renderer,
    dispose() {
      renderer?.dispose()
      models.clear()
    },
  }
}
