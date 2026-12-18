import test from 'node:test'
import assert from 'node:assert/strict'
import { createRelief, terrainSeed } from '../src/world/relief.ts'
import {
  roadMargin,
  roads,
  plots,
  crossings,
  channel,
  deck,
  spawn,
  bikeStand,
  fields,
  cave,
  ruin,
  temple,
  type Point,
} from '../src/world/plan.ts'
import { groundHeight, height, vertices, northEdge, edge } from '../src/world/terrain.ts'
import { falls } from '../src/world/regions/uplandsPlan.ts'
import { inletX, shore } from '../src/world/regions/west.ts'

test('FastNoiseLite changes open ground reproducibly without moving roads or water', () => {
  const a = createRelief(),
    b = createRelief(terrainSeed),
    c = createRelief(terrainSeed + 1)
  let varied = 0,
    north = 0
  for (let z = -northEdge; z <= edge; z += 4) {
    for (let x = -edge; x <= edge; x += 4) {
      const m = roadMargin(x, z)
      const v = a(x, z, m)
      assert.ok(Number.isFinite(v))
      assert.equal(v, b(x, z, m))
      if (Math.abs(v - c(x, z, m)) > 0.05) varied++
      if (z < -115) north = Math.max(north, Math.abs(v))
    }
  }
  assert.ok(varied > 900 && north > 1.5)
  const locked: Point[] = [
    spawn,
    bikeStand,
    cave,
    ruin,
    temple,
    falls,
    ...fields,
    ...plots.map((p) => [p.x, p.z] as Point),
  ]
  for (const [x, z] of locked) assert.equal(a(x, z, 4), 0)
  for (const { points } of roads) for (const [x, z] of points) assert.equal(a(x, z, roadMargin(x, z)), 0)
  for (let i = -100; i < 100; i++) {
    assert.equal(a(i, channel(i), 4), 0)
    assert.equal(a(shore(i), i, 4), 0)
    if (i >= -88 && i <= -38) assert.equal(a(inletX(i), i, 4), 0)
  }
})
test('terrain samples match the physics vertex grid and bridge decks remain independent', () => {
  for (let i = 0; i < vertices.length; i += 3)
    assert.equal(groundHeight(vertices[i], vertices[i + 2]), vertices[i + 1])
  for (const { x, z } of crossings) {
    assert.equal(height(x, z), deck)
    assert.ok(groundHeight(x, z) < -1)
  }
})
