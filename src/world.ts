import data from './atlas.json' with { type: 'json' }
export const { entries, layers } = data
export type Entry = (typeof entries)[number]
export type View = { x: number; y: number; z: number }
export type Size = { w: number; h: number }
export const kinds = ['Lugares', 'Personajes', 'Flora y fauna', 'Objetos', 'Sucesos', 'Misterios']
export const colors = ['#82351c', '#4e4235', '#345937', '#365669', '#873f3b', '#5e405f']
export const acts = ['Sin trama', 'Temporada 1', 'Amanecer del alma profunda', 'Temporada 2', 'Manga']
export const H = 5796,
  W = 1024,
  STEP = 1420
export const plates = ['rim', 'grove', 'garden', 'depths']
export const art = (i: number) => './art/' + plates[i] + '.webp'
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
export const format = (n: number) => n.toLocaleString('es-MX') + ' m'
export const range = (i: number) =>
  !i
    ? 'Superficie'
    : i === 7
      ? 'Desde 15,500 m'
      : layers[i].depth.toLocaleString('es-MX') + ' – ' + format(layers[i + 1].depth)
export const band = (y: number) => layers.reduce((i, l, j) => (l.y <= y ? j : i), 0)
// Vertical knots tie the schematic drawing to named landmarks. The underwater
// stretch is exaggerated. Do not extrapolate beyond the seventh threshold.
const knots = [
  ...layers.slice(1).map((l) => ({ y: l.y, d: l.depth })),
  ...entries.filter((e) => e.layer > 0 && e.depth !== null).map((e) => ({ y: e.y, d: e.depth! })),
].sort((a, b) => a.y - b.y)
export function meters(y: number) {
  if (y <= knots[0].y) return 0
  const i = knots.findIndex((k) => k.y >= y)
  if (i < 0) return null
  const a = knots[i - 1],
    b = knots[i]
  return a.d + ((b.d - a.d) * (y - a.y)) / (b.y - a.y)
}
export function depth(y: number) {
  const d = meters(y)
  if (d === null) return '≥ 15,500 m'
  if (!d) return '0 m'
  return '≈ ' + format(Math.max(1, Math.round(d)))
}
export const scale = ({ w, h }: Size, z: number) => Math.max(w / W, h / 1600) * z
export function limit(v: View, s: Size) {
  const z = clamp(v.z, 1, 32),
    a = scale(s, z) * 2
  return { z, x: clamp(v.x, s.w / a, W - s.w / a), y: clamp(v.y, s.h / a, H - s.h / a) }
}
export function zoomAt(v: View, s: Size, z: number, x = 0, y = 0) {
  const d = 1 / scale(s, v.z) - 1 / scale(s, clamp(z, 1, 32))
  return limit({ x: v.x + x * d, y: v.y + y * d, z }, s)
}
export const normalized = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
export const find = (id: string) => entries.find((e) => e.id === id)
export const coords = (v: View, s: Size, x: number, y: number) => [
  (x - v.x) * scale(s, v.z) + s.w / 2,
  (y - v.y) * scale(s, v.z) + s.h / 2,
]
export function terrain(x: number, y: number) {
  const edge = Math.abs(x - 512) / 512
  const wall = clamp(
    (edge - 0.22) * 1.4 + 0.07 * Math.cos(y * 0.023 + x * 0.014) + 0.06 * Math.sin(y * 0.043 - x * 0.009),
    0,
    1,
  )
  const fold =
    8 * Math.sin(0.036 * y + Math.sin(x * 0.04)) +
    4 * Math.cos(0.07 * x + 0.02 * y) +
    3 * Math.sin(y * 0.1)
  const border = clamp(Math.min(x, W - x, y, H - y) / 95, 0, 1)
  return (
    (wall * 54 + fold * (0.15 + wall * 0.6) + 9 * Math.cos(x * 0.016 + y * 0.019)) *
    border *
    clamp((y - 120) / 260, 0, 1)
  )
}
export function project(x: number, y: number, tilt: number) {
  const h = tilt ? terrain(x, y) : 0
  return [x + h * tilt, y - Math.abs(tilt) * h * 0.65]
}
export const trail = [
  [315, 337],
  [424, 373],
  [535, 405],
  [510, 477],
  [351, 566],
  [455, 616],
  [578, 628],
  [704, 706],
  [590, 763],
  [415, 840],
  [493, 934],
  [310, 1010],
  [438, 1112],
  [600, 1162],
  [540, 1265],
  [412, 1320],
  [500, 1440],
  [380, 1522],
  [512, 1630],
  [400, 1736],
  [587, 1830],
  [717, 1863],
  [545, 1965],
  [405, 2070],
  [471, 2175],
  [405, 2315],
  [258, 2460],
  [362, 2595],
  [288, 2695],
  [400, 2800],
  [524, 2920],
  [468, 2998],
  [245, 3065],
  [413, 3180],
  [800, 3235],
  [668, 3325],
  [430, 3430],
  [340, 3560],
  [508, 3650],
  [675, 3815],
  [622, 3930],
  [564, 4180],
  [490, 4300],
  [352, 4450],
  [297, 4556],
  [415, 4640],
  [574, 4673],
  [451, 4790],
  [527, 4910],
]
export const route = [
  'riko',
  'reg',
  'fosiles',
  'invertido',
  'campamento',
  'tuneles',
  'copas',
  'refugio',
  'jardin',
  'ido',
  'altar',
  'ruinas',
  'fondo',
]
export const wiki = (slug: string) => 'https://madeinabyss.fandom.com/wiki/' + slug
export const episode = (i: number) =>
  ['story01', 'story04', 'story06', 'story09', 'story11', 'comics', 'story/story01', 'comics'][i]
