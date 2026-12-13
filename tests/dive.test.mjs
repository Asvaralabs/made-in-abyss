import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { Journey, gates, level, photo, record, choose } from '../src/dive/path.ts'
import { find } from '../src/world.ts'
import { build } from '../src/dive/models.ts'
import { triangles, viewCamera, worldHeight, rasterize } from '../src/dive/paint.ts'

const finish = (j) => {
  for (let k = 0; k < 120; k++) j.tick(1 / 60)
  assert.ok(j.settled)
}
test('Every nested route returns to the exact parent, all views have artwork and a public entry', () => {
  const reached = new Set()
  function visit(id) {
    if (reached.has(id)) return
    reached.add(id)
    assert.ok(existsSync('public/' + photo(id)))
    assert.equal(find(record(id))?.spoiler, 0)
    for (const g of gates(id)) {
      assert.ok(g.id > id)
      assert.equal(choose(id, g.x, g.y).id, g.id)
      const j = new Journey(id)
      j.advance(g.id)
      finish(j)
      assert.equal(j.id, g.id)
      j.reverse()
      finish(j)
      assert.equal(j.id, id)
      visit(g.id)
    }
  }
  visit(0)
  assert.equal(reached.size, 24)
})
test('Zoom out retraces the previous branch even after pointer movement', () => {
  const j = new Journey()
  j.scrub(0.22, 1)
  j.scrub(0.19, 2)
  j.scrub(-0.12)
  finish(j)
  assert.equal(j.id, 0)
  j.advance(1)
  finish(j)
  j.advance(2)
  finish(j)
  j.advance()
  finish(j)
  assert.equal(j.id, 3)
  j.reverse()
  finish(j)
  assert.equal(j.id, 2)
  j.reverse()
  finish(j)
  assert.equal(j.id, 1)
})
test('Continuous central dive terminates at the last unknown site', () => {
  const j = new Journey()
  for (let i = 1; i <= 7; i++) {
    j.advance()
    finish(j)
    assert.equal(level(j.id), i)
  }
  j.advance()
  finish(j)
  assert.equal(j.id, 23)
  j.advance()
  finish(j)
  assert.equal(j.id, 23)
})
test('Each habitat has animated geometry in front of the camera, including mobile framing', () => {
  for (let i = 0; i < 24; i++) {
    const stage = build(i)
    for (const [w, h] of [
      [1024, 720],
      [390, 844],
    ]) {
      const c = viewCamera(w, h)
      c.position.z = 680
      c.updateMatrixWorld()
      const height = worldHeight(w / h)
      stage.update(0.2, 0, 0, (height * w) / h, height)
      const a = triangles(stage.scene, c, w, h)
      stage.update(1.8, 0, 0, (height * w) / h, height)
      const b = triangles(stage.scene, c, w, h)
      assert.ok(a.length && b.length, 'invisible stage ' + i + ' at ' + w)
      assert.notEqual(JSON.stringify(a), JSON.stringify(b), 'frozen stage ' + i)
    }
  }
})
test('Articulated models can be inspected off-axis without changing animation time', () => {
  for (let id = 2; id < 24; id += 3) {
    const stage = build(id)
    stage.update(2)
    const cam = viewCamera(800, 600)
    cam.position.z = 680
    cam.updateMatrixWorld()
    const a = triangles(stage.scene, cam, 800, 600)
    stage.update(2, 1.02, 0.3)
    const b = triangles(stage.scene, cam, 800, 600)
    assert.ok(a.length > 50 && b.length > 50)
    assert.notDeepEqual(a.slice(0, 50), b.slice(0, 50))
  }
})

test('Foreground occludes the rear surface regardless of draw order', () => {
  const p = new Uint32Array(64),
    depth = new Float32Array(64)
  const front = [0, 0, 0, 8, 8, 0, 0.5, 0.5, 0.5, 11]
  const back = [0, 0, 0, 8, 8, 0, 0.05, 0.05, 0.05, 22]
  for (const order of [
    [front, back],
    [back, front],
  ]) {
    rasterize(order, 8, 8, p, depth)
    assert.equal(p[9], 11)
    assert.equal(p[63], 0)
  }
})
