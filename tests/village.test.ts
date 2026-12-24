import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import RAPIER from '@dimforge/rapier3d-compat'
import { Scene, Vector3, Mesh } from 'three'
import { Simulation } from '../src/physics/Simulation.ts'
import { FollowCamera } from '../src/render/FollowCamera.ts'
import { village } from '../src/world/village.ts'
import { houseShell } from './actorLoader.ts'
import { waterside } from '../src/world/water.ts'
import { landmarkArt } from '../src/world/regions/landmarkArt.ts'
import { landmarks } from '../src/world/landmarks.ts'
import { dressTerrain } from '../src/world/details.ts'
import {
  plots,
  roads,
  threshold,
  deck,
  shops,
  riverZ,
  channel,
  waterLevel,
  well,
  type Point,
} from '../src/world/plan.ts'
import { groundHeight, height } from '../src/world/terrain.ts'
import { coastRoad, shore, spawn } from '../src/world/regions/west.ts'
import { crossings } from '../src/world/plan.ts'

await RAPIER.init()
const scene = new Scene(),
  sim = new Simulation(),
  time = { value: 0 }
village(scene, sim, await houseShell())
waterside(scene, sim, time)
landmarks(scene, sim)
landmarkArt(scene, sim)
const draw = dressTerrain(scene, sim, time)
after(() => sim.world.free())
function start(...pos: Point) {
  sim.reset(...pos)
  for (let j = 0; j < 12; j++) sim.tick(0, 0, 0, false, false)
}
// Exercise real WASD input at fixed timesteps. No warping between waypoints.
function follow(...targets: Point[]) {
  for (const [x, z] of targets) {
    let frames = 0
    while (Math.hypot(x - sim.feet.x, z - sim.feet.z) > 0.24) {
      const dx = x - sim.feet.x,
        dz = z - sim.feet.z
      sim.tick(dx, -dz, 0, true, false)
      assert.equal(sim.recoveryTime, 0, 'unexpected water recovery')
      if (++frames > 1000) assert.fail('blocked on way to ' + [x, z] + ' at ' + sim.feet.toArray())
    }
    draw(sim.feet)
  }
}
test('residential plots have at least 25 metres between centres', () => {
  for (const [i, a] of plots.entries())
    for (const b of plots.slice(i + 1))
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= 25, a.name + ' and ' + b.name)
})
test('all render batches have finite positions and bounds', () => {
  scene.traverse((obj) => {
    if (obj instanceof Mesh) {
      obj.geometry.computeBoundingSphere()
      assert.ok(Number.isFinite(obj.geometry.boundingSphere.radius), obj.name)
    }
  })
  for (const name of [
    'Lotus Temple',
    'Vellara River',
    'Vellara Bridge',
    'Stone Hollow',
    'Lotus Pond',
    'Old Courtyard',
    'Village well',
    'Rice Terraces',
    'Arjun’s garden',
    'Moored rowboat',
    'Fishing canoe',
    'Shore lift net',
    'Vellara Lighthouse',
    'Boat landing',
    'Upper Falls',
    'Tea Hills',
    ...crossings.map((b) => b.name),
  ])
    assert.ok(scene.getObjectByName(name), name)
})

test('well rim and the roof over Arjun’s room constrain the camera', () => {
  const [x, z] = well
  start(x, z + 2.5)
  const rim = sim.cameraLimit(new Vector3(x, height(x, z) + 0.7, z + 2.5), new Vector3(0, 0, -1), 5)
  assert.ok(rim > 1 && rim < 1.7)
  const home = plots[0]
  start(home.x, home.z)
  const ceiling = sim.cameraLimit(sim.feet.clone().add(new Vector3(0, 1.5, 0)), new Vector3(0, 1, 0), 5)
  assert.ok(ceiling > 1 && ceiling < 1.5)
})
test('camera orbits stay above ground at the garden, inside the home, along the shore and over the canal', () => {
  const locations: Point[] = [spawn, [plots[0].x, plots[0].z], [-86, 19], [-49, -68]]
  for (const point of locations) {
    start(...point)
    const rig = new FollowCamera()
    for (const pitch of [-1.12, 0.12, 1.39]) {
      rig.pitch = pitch
      for (let i = 0; i < 72; i++) {
        rig.yaw = (i * Math.PI) / 36
        rig.update(sim, sim.feet, 0.04)
        const { x, y, z } = rig.camera.position
        assert.ok(y > height(x, z) + 0.07, 'camera at ' + [x, y, z] + ' near ' + point)
      }
    }
  }
})

test('every marked side road and porch approach is traversable in both directions', () => {
  for (const { points } of roads) {
    start(...points[0])
    follow(...points.slice(1), ...points.slice(0, -1).reverse())
  }
})
test('walk into and back out of all homes, stop player and camera at rear wall', () => {
  for (const p of plots) {
    const entry = threshold(p, 3)
    start(...entry)
    follow(threshold(p), [p.x, p.z])
    const dir = new Vector3(-Math.sin(p.yaw), 0, -Math.cos(p.yaw))
    const eye = new Vector3(p.x, height(p.x, p.z) + 1.55, p.z)
    if (p === plots[0]) {
      const cabinet = sim.cameraLimit(eye, dir, 6)
      assert.ok(cabinet > 2.18 && cabinet < 2.28, 'cabinet ' + cabinet)
      // Check the exposed wall beside the new cabinet as well.
      eye.x += 1.42 * Math.cos(p.yaw)
      eye.z -= 1.42 * Math.sin(p.yaw)
    }
    const distance = sim.cameraLimit(eye, dir, 6)
    assert.ok(distance > p.d / 2 - 0.6 && distance < p.d / 2, p.name + ' wall ' + distance)
    for (let i = 0; i < 60; i++) sim.tick(dir.x, -dir.z, 0, true, false)
    assert.ok(Math.hypot(sim.feet.x - p.x, sim.feet.z - p.z) < p.d / 2, p.name)
    follow([p.x, p.z], threshold(p), entry)
  }
})

test('walk from the front gate through the fishing village to the lighthouse and back through the canal', () => {
  start(...spawn)
  follow(
    threshold(plots[0]),
    [plots[0].x, plots[0].z],
    threshold(plots[0]),
    ...coastRoad,
    [-63, -53],
    [-72, -56],
    [-78, -61],
    [-83, -63],
    [-78, -61],
    [-72, -56],
    [-63, -53],
    [-63, -68],
    [-49, -68],
    [-40, -68],
    [-36, -65],
    [-32, -61],
    [-25, -55],
    [-30, -49],
    [-30, -27],
    [-31, -19],
  )
})
test('the sea and canal recover Arjun on dry land and all decks have physical rails', () => {
  for (const [x, z] of [
    [shore(17) + 7, 17],
    [-39, -60],
  ]) {
    start(x, z)
    for (let i = 0; i < 190 && !sim.recoveryTime; i++) sim.tick(-1, 0, 0, true, false)
    assert.ok(sim.recoveryTime > 0 && sim.feet.y > waterLevel + 0.3, 'water recovery at ' + [x, z])
  }
  for (const { x, z, w, across, name } of crossings) {
    start(x, z)
    assert.ok(Math.abs(sim.feet.y - deck) < 0.04 && groundHeight(x, z) < waterLevel - 1, name)
    for (let i = 0; i < 55; i++) sim.tick(across ? 0 : 1, across ? 1 : 0, 0, true, false)
    const drift = Math.hypot(sim.feet.x - x, sim.feet.z - z)
    assert.ok(drift < w - 0.35 && drift > w - 0.85, name + ' rail ' + drift)
  }
})
test('both directions between hill lookout, market, bridge, temple gate and shrine', () => {
  start(0, 0)
  follow([0, -19], [0, -29], [0, -38])
  assert.ok(Math.abs(sim.feet.y - deck) < 0.05)
  assert.ok(groundHeight(0, -38) < waterLevel - 1)
  follow([0, -49], [0, -63], [0, -76], [0, -59], [0, -41], [0, -25], [0, 0])
})
test('deck rails hold, deep water returns to a dry bank and shallow pond is walkable', () => {
  start(0, riverZ)
  for (let i = 0; i < 68; i++) sim.tick(1, 0, 0, true, false)
  assert.ok(sim.feet.x > 1.7 && sim.feet.x < 2.2)
  start(9, channel(9) + 9)
  for (let i = 0; i < 110 && !sim.recoveryTime; i++) sim.tick(0, 1, 0, true, false)
  assert.ok(sim.recoveryTime > 0 && sim.feet.y > waterLevel + 0.3)
  start(-43, 1)
  follow([-43, -6], [-43, 1])
})
test('reach all six market fronts, farm and pond by the cross road', () => {
  start(0, -19)
  for (const [x] of shops) follow([x, -19], [x, -20.95], [x, -19])
  follow(
    [43, -20],
    [59, -16],
    [58, 2],
    [43, 3],
    [29, 3],
    [28, -3],
    [18, -3],
    [8, -4],
    [0, -5],
    [-8, -5],
    [-20, -3],
    [-34, -4],
    [-39, 2],
  )
})
test('walk from northern bridgehead through the forest, ruins and sunken chamber', () => {
  start(0, -49)
  follow(
    [0, -54],
    [19, -55],
    [31, -58],
    [41, -53],
    [57, -57],
    [64, -57],
    [64, -65],
    [64, -57],
    [57, -57],
    [51, -64],
    [52, -73],
    [52, -79],
    [52, -91],
  )
  assert.ok(sim.feet.y < 2)
  follow([52, -79], [52, -73])
})
