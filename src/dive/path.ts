import { layers } from '../world.ts'

// Each wide shot has two local routes and an exit in the central shaft.
// A stop is a coordinate system with its own set of models, not a crop factor.
export const districts = [
  ['orth', 'Calle del mercado', 'Brújula estelar', 'orth', 'puerto', 'brujula'],
  ['rim', 'Arboleda de fósiles', 'Gran góndola', 'puerta', 'fosiles', 'gondola'],
  ['grove', 'Campamento de vigilancia', 'Telescopio', 'invertido', 'campamento', 'campamento'],
  ['fault', 'Galerías laterales', 'Madriguera', 'pozo', 'tuneles', 'neritantan'],
  ['goblets', 'Orilla del estanque', 'Fortuna eterna', 'copas', 'refugio', 'eterna'],
  ['sea', 'Altar de la frontera', 'Cápsula de descenso', 'mar', 'altar', 'ido'],
  ['capital', 'Pasajes de las ruinas', 'Espiral de piedra', 'ruinas', 'ruinas', 'ruinas'],
  ['last', 'Grieta de cristal', 'El umbral', 'fondo', 'fondo', 'fondo'],
]
export const level = (id: number) => Math.floor(id / 3)
export const title = (id: number) => (id % 3 ? districts[level(id)][id % 3] : layers[level(id)].name)
export const record = (id: number) => districts[level(id)][3 + (id % 3)]
export const photo = (id: number) =>
  './dive/' + districts[level(id)][0] + (id % 3 === 0 ? '-wide' : '-near') + '.webp'
export const details = [
  'La aguja se orienta hacia el fondo.',
  'El carro y el cable se desplazan por encima de las terrazas.',
  'Los anillos del telescopio rodean una lente de vidrio azul.',
  'La vida continúa dentro de los túneles de la pared.',
  'Los pétalos blancos crecen en grupos junto al agua.',
  'Los aros del mecanismo se abren alrededor de la cápsula.',
  'La forma de las ruinas recuerda las vueltas de una concha.',
  'Una interpretación del límite conocido. No hay una cota confirmada para el fondo.',
]
export type Gate = { id: number; x: number; y: number; primary: boolean }
const anchors = [
  [-0.55, 0.39, 0.56, -0.34, 0, 0],
  [-0.51, -0.15, 0.51, 0.18, 0, -0.05],
  [0.58, 0.12, -0.55, -0.16, -0.01, -0.22],
  [-0.57, 0.18, 0.52, -0.2, 0, 0],
  [-0.5, 0.31, 0.6, -0.37, 0, 0.03],
  [0.56, 0.22, -0.55, -0.19, 0, -0.04],
  [-0.56, 0.04, 0.48, -0.31, 0.04, 0.2],
  [0.55, -0.18, -0.56, 0.18, 0, 0],
]
export function gates(id: number): Gate[] {
  const i = level(id),
    mode = id % 3
  const [ax, ay, bx, by, cx, cy] = anchors[i]
  const list: Gate[] = []
  if (i < 7)
    list.push({
      id: i * 3 + 3,
      x: mode === 2 ? 0.67 : mode ? -0.04 : cx,
      y: mode === 2 ? 0.04 : mode ? -0.1 : cy,
      primary: true,
    })
  if (!mode) {
    list.push(
      { id: id + 1, x: ax, y: ay, primary: false },
      { id: id + 2, x: bx, y: by, primary: i === 7 },
    )
  } else if (mode === 1) list.push({ id: id + 1, x: 0.54, y: i === 4 ? -0.36 : 0.18, primary: i === 7 })
  return list
}

export function choose(id: number, x: number, y: number) {
  const candidates = gates(id)
  return candidates.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]
}

// A stack preserves side excursions as well as the main descent. Wheel reversal
// retraces the same ray even if the cursor crosses a different target on return.
export class Journey {
  stack: number[]
  position = 0
  target = 0
  constructor(id = 0) {
    this.stack = Array.from({ length: level(id) + 1 }, (_, i) => 3 * i)
    if (id % 3) this.stack.push(id)
    this.target = this.position = this.stack.length - 1
  }
  get index() {
    return Math.round(this.position)
  }
  get id() {
    return this.stack[this.index]
  }
  get settled() {
    return this.position === this.target
  }
  get edge() {
    return Math.floor(this.position)
  }
  get next() {
    return this.stack[this.edge + 1]
  }
  get current() {
    return this.stack[this.edge]
  }
  advance(next?: number) {
    const from = Math.floor(this.position)
    if (this.position !== from) {
      this.target = from + 1
      return
    }
    const options = gates(this.current)
    const choice = options.find((g) => g.id === next) ?? options.find((g) => g.primary)
    if (!choice) return
    this.stack.splice(from + 1, Infinity, choice.id)
    this.target = from + 1
  }
  reverse() {
    this.target = Math.max(0, Math.ceil(this.position) - 1)
  }
  scrub(delta: number, option?: number) {
    if (delta > 0) {
      this.advance(option)
      this.position = Math.min(this.target, this.position + delta)
    } else {
      this.reverse()
      this.position = Math.max(this.target, this.position + delta)
    }
    const p = this.position - this.edge
    if (p && (delta > 0 ? p < 0.14 : p > 0.86)) this.target = this.edge + (delta > 0 ? 0 : 1)
  }
  tick(seconds: number) {
    const d = this.target - this.position
    this.position += Math.sign(d) * Math.min(Math.abs(d), seconds * 0.89)
    if (Math.abs(this.target - this.position) < 0.0001) this.position = this.target
  }
}
