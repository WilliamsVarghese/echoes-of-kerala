import test from 'node:test'
import assert from 'node:assert/strict'
import RAPIER from '@dimforge/rapier3d-compat'
import { Scene, Vector3 } from 'three'
import { Simulation, step } from '../src/physics/Simulation.ts'
import { Avatar } from '../src/player/Avatar.ts'
import { dressTerrain } from '../src/world/details.ts'
import { height, trail } from '../src/world/terrain.ts'
import { FollowCamera } from '../src/render/FollowCamera.ts'

await RAPIER.init()

test('terrain landmarks stop the player and camera while the trail stays clear', () => {
  const sim = new Simulation()
  const scene = new Scene()
  const update = dressTerrain(scene, sim, { value: 0 })
  sim.reset()
  update(sim.feet)
  // Cast from open ground towards the near boulder and the trunk behind it.
  for (const [x, z, level] of [
    [-3.47, -1.7, 0.46],
    [-5.6, -2.8, 1.72],
  ]) {
    const origin = new Vector3(x + 2, height(x, z) + level, z)
    const limit = sim.cameraLimit(origin, new Vector3(-1, 0, 0), 3.5)
    assert.ok(limit > 0.1 && limit < 2, 'missed landmark at ' + x + ' with distance ' + limit)
  }
  sim.reset(-1.5, -1.7)
  for (let i = 0; i < 22; i++) sim.tick(-1, 0, 0, false, false)
  assert.ok(sim.feet.x > -2.7 && sim.feet.x < -1.8, 'rock collision at x=' + sim.feet.x)
  // Follow the centerline for more than 60 metres of varying slope.
  sim.reset()
  for (let i = 0; i < 820; i++) {
    const dx = trail(sim.feet.z - 1) - sim.feet.x
    sim.tick(dx, 1, 0, true, false)
    assert.ok(Math.abs(sim.feet.y - height(sim.feet.x, sim.feet.z)) < 0.16)
  }
  assert.ok(sim.feet.z < -60, 'trail blocked at ' + sim.feet.z)
  sim.world.free()
})

test('orbit stays above the terrain across a full revolution at every pitch limit', () => {
  const sim = new Simulation()
  const rig = new FollowCamera()
  for (const pitch of [-1.12, -0.28, 0, 1.39]) {
    rig.pitch = pitch
    for (let i = 0; i < 72; i++) {
      rig.yaw = (i * Math.PI) / 36
      rig.update(sim, sim.feet, 0.05)
      const p = rig.camera.position
      const clearance = p.y - height(p.x, p.z)
      assert.ok(clearance > 0.1, 'clearance ' + clearance + ' pitch ' + pitch + ' yaw ' + rig.yaw)
    }
  }
  sim.world.free()
})

test('articulated avatar cycles with speed, settles at rest and changes pose in air', () => {
  const avatar = new Avatar()
  const leg = avatar.root.getObjectByName('hipL')!
  const feet = new Vector3()
  const pose = (speed: number, grounded: boolean) => {
    avatar.update(feet, 0, speed, grounded, step, 1)
    return leg.rotation.x
  }
  const angles = Array.from({ length: 90 }, () => pose(3.15, true))
  assert.ok(Math.max(...angles) - Math.min(...angles) > 0.85)
  for (let i = 0; i < 30; i++) pose(0, true)
  assert.ok(Math.abs(leg.rotation.x) < 0.01)
  for (let i = 0; i < 20; i++) pose(0, false)
  assert.ok(leg.rotation.x > 0.86)
})
