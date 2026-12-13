import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import {
  layers,
  entries,
  meters,
  depth,
  limit,
  scale,
  coords,
  art,
  W,
  H,
  STEP,
  route,
  find,
  band,
  normalized,
  zoomAt,
} from '../src/world.ts'

test('Eight regions in order and continuous vertical span', () => {
  assert.deepEqual(
    layers.map((l) => l.depth),
    [0, 0, 1350, 2600, 7000, 12000, 13000, 15500],
  )
  layers.forEach((l, i) => assert.equal(band(l.center), i))
  assert.equal(3 * STEP + 1536, H)
})
test('Every record is inside its own region and has a unique link and a source', () => {
  assert.equal(entries.length, new Set(entries.map((e) => e.id)).size)
  for (const e of entries) {
    assert.ok(e.x > 0 && e.x < W && e.y > 0 && e.y < H, e.id)
    assert.equal(band(e.y), e.layer, e.id)
    assert.ok(e.wiki && e.body && e.note && e.name)
    assert.ok(e.kind >= 0 && e.kind < 6 && e.spoiler >= 0 && e.spoiler < 5)
    if (e.portrait !== null) assert.ok(e.portrait >= 0 && e.portrait < 24)
  }
})
test('Published depth anchors and interpolation are monotone, no invented bottom', () => {
  let prev = 0
  for (let y = 0; y <= layers[7].y; y++) {
    const d = meters(y)
    assert.ok(d >= prev)
    prev = d
  }
  for (const e of entries) if (e.depth !== null) assert.equal(meters(e.y), e.depth, e.name)
  assert.equal(meters(H), null)
  assert.equal(depth(H), '≥ 15,500 m')
})
test('The tour can be completed without unlocking spoilers', () => {
  assert.equal(route.length, 13)
  for (const id of route) assert.equal(find(id)?.spoiler, 0, id)
})
test('Accented search', () => assert.equal(normalized('BRÚJULA'), normalized('brujula')))
test('Map never scrolls beyond the art, even at the two zoom limits', () => {
  for (const [w, h] of [
    [320, 670],
    [390, 844],
    [810, 510],
    [1366, 768],
    [3000, 1100],
  ]) {
    for (const z of [-1, 1, 1.5, 6, 32, 100])
      for (const x of [-2e5, 2e5]) {
        const p = limit({ x, y: x, z }, { w, h }),
          k = scale({ w, h }, p.z)
        assert.ok(p.z >= 1 && p.z <= 32)
        assert.ok(p.x - w / (2 * k) >= -1e-6 && p.x + w / (2 * k) <= W + 1e-6)
        assert.ok(p.y - h / (2 * k) >= -1e-6 && p.y + h / (2 * k) <= H + 1e-6)
      }
  }
})
test('Pinch focus preserved at arbitrary screen coordinates', () => {
  const s = { w: 1024, h: 790 },
    v = { x: 512, y: 3200, z: 1 }
  const next = zoomAt(v, s, 4, 123, 65)
  assert.deepEqual(coords(next, s, 635, 3265), [635, 460])
})
test('All map and specimen images are local WebP files', () => {
  for (const path of [...[0, 1, 2, 3].map(art), 'art/portraits.webp', 'art/specimens.webp']) {
    assert.equal(readFileSync('public/' + path).toString('ascii', 8, 12), 'WEBP')
  }
  const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'))
  for (const icon of manifest.icons) assert.ok(existsSync('public/' + icon.src))
})
test('Map positions remain accessible at the new entry threshold', () => {
  for (const entry of entries) {
    assert.ok(1 + (entry.zoom - 1) * 0.4 < 1.98)
    const s = { w: 390, h: 844 }
    const v = limit({ x: entry.x, y: entry.y, z: 1.85 }, s)
    const [x, y] = coords(v, s, entry.x, entry.y)
    assert.ok(x >= 0 && x <= s.w && y >= 0 && y <= s.h)
  }
})
