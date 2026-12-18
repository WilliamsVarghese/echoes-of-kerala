import test from 'node:test'
import assert from 'node:assert/strict'
import RAPIER from '@dimforge/rapier3d-compat'
import { Vector3 } from 'three'
import { Simulation } from '../src/physics/Simulation.ts'
import { FollowCamera } from '../src/render/FollowCamera.ts'
import { height, northEdge } from '../src/world/terrain.ts'

await RAPIER.init()
const sim = new Simulation()
function walk(frames: number, forward = 0, run = false, yaw = 0, right = 0) {
  for (let i = 0; i < frames; i++) sim.tick(right, forward, yaw, run, false)
}
test('ground, walk, sprint, diagonal normalization and camera-relative input', () => {
  walk(30)
  assert.ok(sim.grounded)
  walk(60, 1)
  assert.ok(sim.feet.z < -2.7 && sim.feet.z > -3.4, String(sim.feet.z))
  walk(60, 1, true, Math.PI / 2)
  assert.ok(sim.feet.x > 5.5)
  walk(40, 1, true, 0, 1)
  assert.ok(sim.speed < 6.6)
})
test('jump takes off once, falls back and stays on slopes', () => {
  sim.reset()
  walk(20)
  const y = sim.feet.y
  sim.tick(0, 0, 0, false, true)
  walk(17)
  assert.ok(!sim.grounded && sim.feet.y > y + 1)
  sim.tick(0, 0, 0, false, true)
  walk(32)
  assert.ok(sim.grounded)
  for (let i = 0; i < 660; i++) {
    walk(1, 1, true)
    assert.ok(Math.abs(sim.feet.y - height(sim.feet.x, sim.feet.z)) < 0.13)
  }
  assert.ok(sim.feet.z < -55)
})
test('camera probe stops before obstacles and ground, recovers, respects zoom bounds', () => {
  sim.reset()
  const wall = sim.world.createCollider(RAPIER.ColliderDesc.cuboid(2, 3, 0.2).setTranslation(0, 3, 2))
  walk(10)
  const rig = new FollowCamera()
  rig.update(sim, sim.feet, 1)
  assert.ok(rig.camera.position.z > 1 && rig.camera.position.z < 1.8)
  walk(90, -1, true)
  assert.ok(sim.feet.z < 1.5 && sim.feet.z > 1.25)
  sim.world.removeCollider(wall, true)
  sim.reset()
  rig.update(sim, sim.feet, 1)
  assert.ok(rig.camera.position.z > 4)
  rig.orbit(5200, -700)
  rig.scroll(5000)
  rig.update(sim, sim.feet, 1)
  const p = rig.camera.position
  assert.ok(rig.zoom <= 9 && p.y > height(p.x, p.z) + 0.12)
  rig.scroll(-5000)
  assert.ok(rig.zoom >= 2)
  assert.ok(sim.cameraLimit(new Vector3(0, 5, 0), new Vector3(0, 1, 0), 3) === 3)
})
test('perimeter contains player', () => {
  sim.reset(0, -northEdge + 4)
  walk(120, 1, true)
  assert.ok(sim.feet.z > -northEdge + 1 && sim.feet.z < -northEdge + 2, String(sim.feet.z))
  sim.world.free()
})
