import { terrain, STEP } from './world.ts'

// Orthographic terrain rasterizer for browsers without WebGL2.
// Two textured triangles per grid cell, using the same height and slope as the GPU.
export function raster(src: Uint8ClampedArray, out: Uint8ClampedArray, plate: number, slope: number) {
  const width = 1024,
    height = 1536,
    cell = 6.4,
    stride = 161
  const light = [-0.6 + 1.2 * slope, 0.65, 0.78],
    length = Math.hypot(...light)
  const vertices = [] as number[][]
  for (let j = 0; j <= 240; j++)
    for (let i = 0; i <= 160; i++) {
      const x = i * cell,
        y = j * cell,
        t = plate * STEP + y,
        h = terrain(x, t)
      const nx = (terrain(x - cell, t) - terrain(x + cell, t)) / (2 * cell),
        ny = (terrain(x, t + cell) - terrain(x, t - cell)) / (2 * cell)
      const lum = (light[0] * nx + light[1] * ny + light[2]) / (length * Math.hypot(nx, ny, 1))
      vertices.push([x + h * slope, y - Math.abs(slope) * h * 0.65, x, y, 0.72 + 0.44 * lum])
    }
  function triangle(a: number[], b: number[], c: number[]) {
    const bx = b[0] - a[0],
      by = b[1] - a[1],
      cx = c[0] - a[0],
      cy = c[1] - a[1],
      det = bx * cy - by * cx
    if (Math.abs(det) < 0.00001) return
    const startX = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))),
      endX = Math.min(width, Math.ceil(Math.max(a[0], b[0], c[0])))
    const startY = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))),
      endY = Math.min(height, Math.ceil(Math.max(a[1], b[1], c[1])))
    for (let y = startY; y < endY; y++)
      for (let x = startX; x < endX; x++) {
        const dx = x + 0.5 - a[0],
          dy = y + 0.5 - a[1],
          u = (dx * cy - dy * cx) / det,
          v = (dy * bx - dx * by) / det,
          w = 1 - u - v
        if (Math.min(u, v, w) < -0.00001) continue
        const sx = Math.min(1023, Math.max(0, Math.floor(w * a[2] + u * b[2] + v * c[2])))
        const sy = Math.min(1535, Math.max(0, Math.floor(w * a[3] + u * b[3] + v * c[3])))
        const light = w * a[4] + u * b[4] + v * c[4],
          from = 4 * (sy * width + sx),
          to = 4 * (y * width + x)
        out[to] = src[from] * light
        out[to + 1] = src[from + 1] * light
        out[to + 2] = src[from + 2] * light
        out[to + 3] = 255
      }
  }
  for (let j = 0; j < 240; j++)
    for (let i = 0; i < 160; i++) {
      const p = j * stride + i,
        a = vertices[p],
        b = vertices[p + 1],
        c = vertices[p + stride],
        d = vertices[p + stride + 1]
      triangle(a, c, b)
      triangle(c, d, b)
    }
}
