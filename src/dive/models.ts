import * as T from 'three'
import { level, gates } from './path.ts'
type Obj = T.Object3D
type Action = (time: number, span: number) => void
const PI = Math.PI,
  TAU = PI * 2,
  sin = Math.sin,
  cos = Math.cos
const cream = 0xffe4a7,
  ink = 0x292633,
  brass = 0xd99743,
  shade = 0x784121,
  wood = 0x573429,
  blue = 0x237585
const geometries = new Map<string, T.BufferGeometry>()
const materials = new Map<number, T.MeshLambertMaterial>()
function geometry(key: string, build: () => T.BufferGeometry) {
  if (!geometries.has(key)) geometries.set(key, build())
  return geometries.get(key)!
}
function group(p: Obj, x = 0, y = 0, z = 0, s = 1) {
  const g = new T.Group()
  g.position.set(x, y, z)
  g.scale.setScalar(s)
  p.add(g)
  return g
}
function mesh(
  p: Obj,
  geo: T.BufferGeometry,
  c: number,
  x: number,
  y: number,
  z: number,
  w = 1,
  h = 1,
  d = 1,
) {
  if (!materials.has(c)) materials.set(c, new T.MeshLambertMaterial({ color: c, flatShading: true }))
  const obj = new T.Mesh(geo, materials.get(c))
  obj.position.set(x, y, z)
  obj.scale.set(w, h, d)
  p.add(obj)
  return obj
}
const box = (p: Obj, c: number, x: number, y: number, z: number, w: number, h: number, d: number) =>
  mesh(
    p,
    geometry('box', () => new T.BoxGeometry()),
    c,
    x,
    y,
    z,
    w,
    h,
    d,
  )
const oval = (
  p: Obj,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  hi = false,
) =>
  mesh(
    p,
    geometry('oval' + hi, () => new T.SphereGeometry(1, hi ? 14 : 7, hi ? 10 : 5)),
    c,
    x,
    y,
    z,
    w,
    h,
    d,
  )
function barrel(
  p: Obj,
  c: number,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  t = 1,
  sides = 10,
) {
  return mesh(
    p,
    geometry('barrel' + t + '-' + sides, () => new T.CylinderGeometry(t, 1, 1, sides)),
    c,
    x,
    y,
    z,
    r,
    h,
    r,
  )
}
function ring(p: Obj, c: number, r: number, thickness: number, x = 0, y = 0, z = 0) {
  const key = (thickness / r).toFixed(3)
  return mesh(
    p,
    geometry('ring' + key, () => new T.TorusGeometry(1, +key, 6, 40)),
    c,
    x,
    y,
    z,
    r,
    r,
    r,
  )
}
const up = new T.Vector3(0, 1, 0)
type Pt = [number, number, number]
function rod(p: Obj, c: number, r: number, a: Pt, b: Pt, t = 1) {
  const start = new T.Vector3(...a),
    end = new T.Vector3(...b),
    dir = end.clone().sub(start)
  const o = barrel(p, c, ...(start.lerp(end, 0.5).toArray() as Pt), r, dir.length(), t, 6)
  o.quaternion.setFromUnitVectors(up, dir.normalize())
  return o
}
function compass(p: Obj, actions: Action[]) {
  const g = group(p)
  const outer = ring(g, brass, 112, 6)
  ring(g, shade, 102, 2)
  for (let i = 0; i < 32; i++) {
    const a = (i * TAU) / 32
    box(
      outer,
      cream,
      0.945 * sin(a),
      0.945 * cos(a),
      0.044,
      0.018,
      i % 4 ? 0.042 : 0.1,
      0.018,
    ).rotation.z = -a
  }
  const latitude = group(g)
  ring(latitude, brass, 88, 5)
  ring(latitude, cream, 82, 1.4)
  const orbit = ring(g, brass, 96, 3.8)
  orbit.rotation.x = PI * 0.5
  for (const s of [-1, 1]) oval(g, brass, 0, s * 108, 0, 11, 14, 11)
  ring(g, brass, 13, 3, 0, 133)
  rod(g, wood, 2.6, [0, 145, 0], [0, 5100, -5])
  const gem = group(g)
  for (const s of [-1, 1]) {
    const needle = barrel(gem, s > 0 ? 0x68cbe4 : 0x1b779d, 0, s * 38, 0, 21, 77, 0, 6)
    if (s < 0) needle.rotation.x = PI
  }
  barrel(gem, brass, 0, 0, 0, 22, 6)
  ring(gem, cream, 29, 2).rotation.x = PI / 2
  actions.push((t) => {
    g.rotation.z = 0.023 * sin(t * 1.2)
    latitude.rotation.y = t * 0.75
    orbit.rotation.x = 1.1 + 0.6 * sin(t * 0.78)
    gem.rotation.y = t * 0.85
    gem.rotation.z = 0.13 * sin(t * 1.1)
  })
}
function mill(p: Obj, x: number, y: number, z: number, size: number, actions: Action[]) {
  const tower = group(p, x, y, z, size)
  barrel(tower, 0xcaa673, 0, -219, 0, 36, 434, 0.44, 9)
  barrel(tower, 0x884323, 0, 10, 0, 25, 35, 0)
  barrel(tower, wood, 0, -7, 0, 23, 5)
  for (let i = 0; i < 3; i++) box(tower, ink, -2, -24 - 24 * i, 18 + i * 2, 6, 12, 2)
  const sails = group(tower, 0, 0, 27)
  for (let j = 0; j < 4; j++) {
    const blade = group(sails)
    blade.rotation.z = (PI * j) / 2
    box(blade, wood, 0, 37, 0, 2.5, 80, 2)
    box(blade, 0xe0bd7a, -7, 47, -0.8, 13, 54, 1)
    for (let n = 0; n < 7; n++) box(blade, shade, -6, 21 + n * 9, 0.1, 15, 0.95, 1)
  }
  oval(sails, brass, 0, 0, 2, 6, 6, 6)
  actions.push((t) => {
    sails.rotation.z = t * 0.42 + x
  })
}
function explorer(
  p: Obj,
  x: number,
  y: number,
  z: number,
  s: number,
  actions: Action[],
  walking = false,
) {
  const person = group(p, x, y, z, s)

  const body = group(person)
  oval(body, 0x347570, 0, 17, 0, 6, 10, 4.6)
  barrel(body, 0x22726c, 0, 12, 0, 7, 8, 0.8)
  box(body, wood, 0, 15, 0, 12, 2, 10)
  box(body, brass, 0, 15, 5, 3, 2, 1)
  box(body, 0x874225, -1, 22, -5, 13, 16, 7)
  barrel(body, shade, 0, 28, -7, 3, 16).rotation.z = PI / 2
  oval(body, ink, 0, 30, 0, 6.6, 7, 6.6)
  oval(body, 0xcb8d4c, 0, 34, 0, 7.8, 5, 7.8)
  barrel(body, 0x986335, 0, 32, 0, 9, 1.6)
  box(body, brass, 0, 34, 8, 5, 5, 2)
  oval(body, 0xfff1ae, 0, 34, 9, 1.9, 1.9, 1)
  for (const i of [-1, 1]) {
    const arm = group(body, i * 5, 24, 0),
      leg = group(person, i * 3, 10, 0)
    barrel(leg, ink, 0, -4.5, 0, 2, 10)
    box(leg, wood, 0, -9, 1.3, 4.7, 4, 7)
    rod(arm, 0x347570, 2, [0, 0, 0], [i * 2, -7, 1])
    rod(arm, shade, 1.8, [i * 2, -7, 1], [i * 2, -10, 5])
    actions.push((t) => {
      leg.rotation.x = walking ? i * 0.56 * sin(t * 4.1) : 0
      arm.rotation.x = walking ? -leg.rotation.x : i === 1 ? 0.22 * sin(t * 1.6) - 1.9 : 0
    })
  }
  const scarf = group(body, 0, 24, 0)
  barrel(scarf, 0xaf3621, 0, 1, 0, 6.8, 3)
  box(scarf, 0xd14420, -9, 0, -3, 18, 3, 2)
  actions.push((t) => {
    scarf.rotation.z = 0.24 * sin(t * 4)
    body.position.y = walking ? 0.8 * Math.abs(sin(t * 4.1)) : 0.37 * sin(t * 2)
    if (walking) {
      person.position.x = x + 47 * sin(t * 0.42)
      person.rotation.y = 1.1 * Math.tanh(8 * cos(t * 0.42))
    }
  })
}
function gondola(p: Obj, actions: Action[], close: boolean) {
  const cable = (x: number) => x * x * 0.00032 - x * 0.15
  const h = close ? 125 : 97,
    z = close ? 0 : 115
  for (let x = -900; x < 900; x += 60)
    rod(p, ink, close ? 2 : 1, [x, h + cable(x), z], [x + 60, h + cable(x + 60), z])
  const car = group(p, 0, 0, z, close ? 2.75 : 0.91)
  if (!close) car.userData.destination = 5
  for (const a of [-1, 1]) {
    barrel(car, ink, a * 6, 1, 0, 4, 5).rotation.x = PI / 2
    rod(car, wood, 1.5, [a * 6, 1, 0], [0, -13, 0])
    for (const b of [-1, 1]) {
      rod(car, wood, 0.85, [0, -13, 0], [a * 24, -30, b * 14])
      box(car, shade, a * 21, -49, b * 13, 2.6, 46, 2.8)
    }
  }
  box(car, 0x683322, 0, -30, 0, 52, 4, 34)
  box(car, wood, 0, -74, 0, 48, 4, 32)
  for (let n = 0; n < 5; n++) box(car, n % 2 ? 0x9b552e : 0xa56631, 0, -72 + n * 3, 0, 46, 2.8, 30)
  for (let n = -20; n <= 20; n += 10) box(car, ink, n, -66, 15.4, 1.7, 16, 1)
  explorer(car, 0, -61, 0, 0.71, actions)
  for (const i of [-1, 1]) oval(car, 0xffca56, i * 20, -40, 13, 2.2, 4, 2.2)
  actions.push((t, span) => {
    const x = close ? 18 * sin(t * 0.48) : Math.min(277, span * 0.3) * sin(t * 0.21 - 0.4)
    car.position.set(x, h + cable(x), z)
    car.rotation.z = 0.034 * sin(t * 1.8)
    car.rotation.y = close ? -0.35 : 0.3
  })
}
function bird(p: Obj, actions: Action[], i: number, white: boolean) {
  const g = group(p, 0, 0, 0, 0.48 + (i % 4) * 0.19)
  const main = white ? 0xfff7ef : 0x243444
  oval(g, main, 0, 0, 0, 8, 3, 3)
  oval(g, main, 6, 2, 0, 3.5, 3.6, 3.6)
  rod(g, 0xbb7136, 1.5, [8, 2, 0], [14, 1, 0], 0)
  rod(g, main, 3, [-6, 0, 0], [-15, 1, 0], 0.28)
  for (const j of [-1, 1]) {
    const wing = group(g)
    oval(wing, main, 0, 0, j * 8, 5, 1.1, 10)
    const tip = group(wing, 0, 0, j * 15)
    for (let k = 0; k < 4; k++) {
      const feather = oval(
        tip,
        white ? (k % 2 ? 0x931e2e : 0xc83233) : main,
        k * 1.7 - 5,
        0,
        j * (5 + k * 0.32),
        1.55,
        0.6,
        7 + k * 0.49,
      )
      feather.rotation.y = -0.32 * j
    }
    actions.push((t) => {
      const beat = t * (4.2 + (i % 3) * 0.25) + i * 1.85
      const force = 0.12 + 0.77 * Math.pow(0.5 + 0.5 * sin(t * 1.3 + i), 2)
      wing.rotation.x = -j * (0.28 + force * sin(beat))
      tip.rotation.x = j * (0.26 + force * 0.68 * sin(beat - 0.9))
    })
  }
  actions.push((t) => {
    const a = 0.235 * t + i * 2.44
    g.position.set(
      485 * sin(a),
      106 + 72 * sin(1.7 * a + i) + 14 * sin(t * 1.24 + i),
      -140 - 372 * cos(a),
    )
    g.rotation.y = -Math.atan2(372 * sin(a), 485 * cos(a))
    g.rotation.z = 0.15 * cos(a * 1.7 + i)
    g.rotation.x = 0.25 * cos(a)
  })
}
function bloom(p: Obj, x: number, y: number, z: number, s: number, actions: Action[]) {
  const stem = group(p, x, y, z, s)
  stem.userData.destination = 14
  rod(stem, 0x4d7639, 1.9, [0, 0, 0], [3, 74, 0], 0.56)
  for (const i of [-1, 1]) {
    const leaf = oval(stem, i > 0 ? 0x76953c : 0x567535, i * 11, 28 + i * 5, 0, 6, 22, 2)
    leaf.rotation.z = -i * 0.79
  }
  const head = group(stem, 3, 74, 0)
  for (let i = 0; i < 5; i++) {
    const a = (TAU * i) / 5
    const petal = group(head)
    petal.rotation.z = a
    oval(petal, 0xfff9e9, 0, 13, 1, 9.7, 14, 3.1, s > 1).rotation.x = 0.2
    rod(petal, 0xe1ce98, 0.63, [0, 3, 3], [0, 16, 5.7], 0.22)
  }
  oval(head, 0xe7991a, 0, 0, 4, 6, 6, 3)
  for (let i = 0; i < 9; i++) oval(head, 0xffcf32, 5 * sin(i * 0.7), 5 * cos(i * 0.7), 6, 1.3, 1.3, 1.3)
  actions.push((t) => {
    stem.rotation.z = 0.18 * sin(x) + 0.075 * sin(t * 1.7 + x * 0.04)
    head.rotation.y = 0.29 * sin(t * 0.77 + z)
    head.rotation.x = -0.4 + sin(x) * 0.3
  })
}
function telescope(p: Obj, actions: Action[]) {
  const tube = group(p, 0, 22, 0)
  for (const s of [-1, 1]) rod(p, wood, 7, [0, 14, 0], [s * 99, -164, 35], 0.55)
  rod(p, wood, 7, [0, 14, 0], [0, -155, -120], 0.55)
  barrel(p, brass, 0, 12, 0, 18, 25)
  const lens = group(tube)
  lens.rotation.z = -PI / 2
  barrel(lens, 0x385260, 0, 0, 0, 26, 186, 1.6, 20)
  barrel(lens, 0x814b25, 0, -110, 0, 15, 39)
  for (let i = 0; i < 6; i++) barrel(lens, brass, 0, -90 + i * 36, 0, 28 + i * 3, 7, 1, 20)
  barrel(lens, 0x1e5b79, 0, 96, 0, 38, 6, 1, 24)
  oval(lens, 0x72bfdb, 0, 99, 0, 31, 5, 31, true)
  actions.push((t) => {
    tube.rotation.y = -0.73 + 0.43 * sin(t * 0.43)
    tube.rotation.z = 0.18 + 0.09 * sin(t * 0.54)
  })
}
function animal(p: Obj, actions: Action[], x: number, z: number, s: number) {
  const g = group(p, x, 0, z, s)
  g.scale.set(1.12 * s, 0.69 * s, 1.13 * s)
  const head = group(g, 0, 28, 20)
  oval(g, 0xb5998b, 0, 0, -12, 49, 44, 55, true)
  oval(head, 0xcbb3a1, 0, 0, 0, 47, 38, 33, true)
  oval(head, 0xe1cbb7, 0, -11, 18, 34, 22, 19, true)
  for (const i of [-1, 1]) {
    oval(g, 0x956454, i * 26, -33, 18, 12, 11, 17)
    const ear = group(head, i * 30, 23, 0)
    oval(ear, 0xaa857b, i * 6, 5, 0, 14, 15, 8)
    oval(ear, 0xd09683, i * 7, 6, 7, 9, 10, 3)
    const eye = oval(head, 0x28171b, i * 22, 0, 31, 3.5, 5.6, 3.4)
    for (let j = 0; j < 3; j++)
      rod(head, 0x674e42, 0.74, [i * 15, -13, 35], [i * 49, j * 8 - 23, 41], 0.25)
    actions.push((t) => {
      ear.rotation.z = i * (0.26 + 0.13 * sin(t * 3 + x))
      eye.scale.y = 5.6 * Math.min(1, 0.05 + Math.abs(sin(t * 1.1 + x)) * 13)
    })
  }
  oval(head, 0x5b372e, 0, -9, 37, 4.8, 3.3, 2.8)
  actions.push((t) => {
    g.position.y = -40 + 29 * s + 2 * sin(t * 3.3 + x)
    head.rotation.y = 0.45 * sin(t * 0.8 + x)
    head.rotation.x = 0.12 * sin(t * 2 + z)
  })
}
function pod(p: Obj, actions: Action[]) {
  oval(p, 0x384451, 0, 0, 0, 90, 102, 90, true)
  for (let i = -2; i <= 2; i++) {
    const r = Math.sqrt(1 - i * i * 0.135)
    barrel(p, 0xa87139, 0, i * 36, 0, r * 95, 8, 1, 24)
  }
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12
    const rib = group(p)
    rib.rotation.y = a
    box(rib, 0xd38a39, 0, 0, 90, 7, 69, 6)
    box(rib, 0xffb649, 8, 13, 89, 4, 22, 4)
  }
  for (const j of [-1, 1]) {
    const rim = ring(p, brass, 119, 3)
    actions.push((t) => {
      rim.rotation.x = j * (1.15 + 0.4 * sin(0.6 * t))
      rim.rotation.z = t * 0.2
    })
    rod(p, ink, 3, [j * 24, 90, 0], [j * 156, 3800, 0])
  }
  actions.push((t) => {
    p.rotation.y = t * 0.2
    p.position.y = sin(t * 0.83) * 12
  })
}

function spiral(p: Obj, actions: Action[], last = false) {
  const spiral = group(p)
  for (let i = 0; i < 65; i++) {
    const a = 0.24 * i,
      r = last ? 108 + 8 * sin(a * 3) : 13 + 6.8 * a
    const obj = barrel(
      spiral,
      last ? (i % 4 ? 0xa69de4 : 0x6bb3ea) : i % 4 ? 0xc38254 : 0xffde9c,
      r * cos(a),
      r * sin(a),
      -i * 1.4 + 40,
      3 + i * 0.39,
      last ? 57 : 25 + i * 0.43,
      0.22,
      6,
    )
    obj.rotation.set(0.5 * sin(a * 3), a, 1.57 + a)
  }
  actions.push((t) => {
    spiral.rotation.z = 0.15 * t
    spiral.rotation.y = 0.33 * sin(t * 0.4)
  })
}
function plant(p: Obj, x: number, y: number, z: number, s: number, actions: Action[], invert = false) {
  const stem = group(p, x, y, z, s)
  if (invert) stem.rotation.x = PI
  const leafColors = [0x375746, 0x65823b, 0x9dad4a, 0xccbd60]
  for (let i = 0; i < 10; i++) {
    const leaf = group(stem, 0, i * 0.45, 0)
    leaf.rotation.y = i * 2.39
    const tip = barrel(leaf, leafColors[i % 4], 0, 19, 0, 4.6, 38, 0.02, 4)
    tip.scale.z = 1.1
    actions.push((t) => {
      leaf.rotation.z = 0.16 + i * 0.112 + 0.15 * sin(2 * t + x * 0.03 + i * 0.28)
    })
  }
}
function bridge(p: Obj, actions: Action[], y: number, z: number) {
  const g = group(p, 0, y, z)
  box(g, wood, 0, -7, 0, 980, 14, 68)
  for (let x = -480; x < 485; x += 60) {
    box(g, 0x744229, x, 13, 11, 4, 30, 4)
    rod(g, 0x322423, 1.15, [x, 24, 11], [x + 30, 20, 11])
    rod(g, 0x322423, 1.15, [x + 30, 20, 11], [x + 60, 24, 11])
  }
  explorer(g, -70, 0, 0, 1.25, actions, true)
}
function jelly(p: Obj, i: number, actions: Action[]) {
  const g = group(p)
  oval(g, 0x70d8de, 0, 0, 0, 13, 7, 13)
  oval(g, 0x4787bb, 0, -2, 0, 14, 2, 14)
  for (let j = 0; j < 5; j++) {
    const strand = barrel(g, 0x9ddce3, 4 * j - 8, -15, 0, 0.36, 27)
    actions.push((t) => {
      strand.rotation.z = 0.2 * sin(t * 2 + j * 0.47)
    })
  }
  actions.push((t) => {
    const a = t * 0.25 + i * 2.54
    g.scale.set(1 + 0.12 * sin(t * 2), 1 - 0.18 * sin(t * 2), 1)
    g.position.set(370 * cos(a), 115 * sin(a) + 8 * cos(t * 2), -110 + 210 * sin(a * 0.9))
  })
}
export function build(id: number) {
  const scene = new T.Scene(),
    actions: Action[] = []
  const root = group(scene)
  const feature = group(root)
  const i = level(id),
    section = id % 3
  const sun = new T.DirectionalLight(i === 7 ? 0xb1baff : 0xffefd1, 2.25)
  sun.position.set(-3, 5, 4)
  scene.add(sun, new T.HemisphereLight(0xf3f8ff, 0xd0a378, 1.7))
  if (section === 2) {
    if (i === 0) compass(root, actions)
    if (i === 1) gondola(root, actions, true)
    if (i === 2) telescope(root, actions)
    if (i === 3) {
      oval(root, 0x523d36, 0, -77, 0, 175, 34, 114)
      animal(root, actions, 0, 0, 1)
      animal(root, actions, 97, 22, 0.66)
      animal(root, actions, -99, 12, 0.71)
    }
    if (i === 4) {
      for (let j = -2; j <= 2; j++)
        bloom(root, j * 42, -130, Math.abs(j) * -32, 1.95 + 0.45 * cos(j * 1.6), actions)
      for (let j = -2; j <= 2; j++) plant(root, j * 36, -129, 0, 2, actions)
    }
    if (i === 5) pod(root, actions)
    if (i > 5) spiral(root, actions, i === 7)
  } else {
    if (!section) {
      if (i === 0) {
        mill(root, -218, -97, 104, 0.72, actions)
        mill(root, 231, -105, 90, 0.64, actions)
      }
      if (i === 1) gondola(root, actions, false)
      if (i === 2) {
        bridge(root, actions, -158, 134)
        for (let j = -4; j <= 4; j++) plant(root, 64 * j, 210, 201, 1.1 + sin(j) * 0.66, actions, true)
      }
      if (i === 5) {
        for (let j = 0; j < 4; j++) {
          const ball = group(root)
          oval(ball, 0xd78932, 0, 0, 0, 4, 8, 4)
          box(ball, 0x453528, 0, -10, 0, 6, 4, 5)
          actions.push((t) =>
            ball.position.set(200 * cos(j * 1.44 + t * 0.03), ((t * 10 + j * 101) % 390) - 195, -j * 60),
          )
        }
      }
      if (i === 6) bridge(root, actions, -167, 103)
      if ([0, 1, 2, 3, 4, 6].includes(i))
        for (let j = 0; j < (i === 3 ? 3 : 6); j++) bird(root, actions, j, i > 0 && i !== 3)
    } else {
      if (i === 0 || i === 2 || i === 6) {
        bridge(root, actions, -153, 118)
      }
    }
    // Object routes have a small, selectable version already in the habitat.
    // Keeping the same clock on both sides preserves the phase of moving parts.
    const target = gates(id).find((g) => g.id % 3 === 2)!
    feature.userData.destination = target.id
    feature.scale.setScalar(section ? 0.36 : 0.21)
    if (i === 0) compass(feature, actions)
    if (i === 1 && section) gondola(root, actions, false)
    if (i === 2) {
      telescope(feature, actions)
      oval(feature, 0x564638, 0, -172, -20, 162, 28, 165)
      barrel(feature, wood, 0, -1900, 0, 105, 3470, 0.48)
      for (let j = 0; j < 8; j++) barrel(feature, brass, 0, -210 - j * 148, 0, 56 + 2 * j, 18)
    }
    if (i === 3) {
      animal(group(feature, 0, 4, 0, 1.38), actions, 0, 0, 1)
      oval(feature, 0x684f42, 0, -91, -35, 146, 46, 116)
      oval(feature, 0x584338, 109, -134, -90, 174, 82, 127)
      oval(feature, 0x44312c, 610, -430, -200, 640, 351, 200)
      oval(feature, 0x503e36, 1750, -610, -260, 1180, 504, 271)
    }
    if (i === 5) pod(feature, actions)
    if (i === 6 || i === 7) spiral(feature, actions, i === 7)
    if (i === 7) for (let j = 0; j < 5; j++) jelly(root, j, actions)
    if (i === 4 || i === 1 || i === 0 || i === 6) {
      for (const sign of [-1, 1])
        for (let n = 0; n < 6; n++) {
          const x = sign * (114 + 35 * n),
            y = -207 - 13 * sin(n),
            z = 142 + 35 * cos(n * 4)
          plant(root, x, y, z, 1.1 + 0.37 * sin(x), actions)
          if (i === 4 && n % 2 === 0) bloom(root, x, y, z, 0.68 + 0.22 * cos(n), actions)
        }
    }
  }
  const marker = gates(id).find((g) => g.id % 3 === 2)
  return {
    scene,
    root,
    feature,
    update(t: number, turn = 0, elevation = 0, width = 660, height = 560) {
      if (marker)
        feature.position.set(marker.x * width * 0.5, marker.y * height * 0.5 + height * 0.114, 0)
      root.rotation.y = section === 2 ? turn : 0
      root.rotation.x = section === 2 ? elevation : 0
      for (const f of actions) f(t, width)
      scene.updateMatrixWorld()
    },
  }
}
export type Habitat = ReturnType<typeof build>
