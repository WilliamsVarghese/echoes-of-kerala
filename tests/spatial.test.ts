import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Vector3, Scene } from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import { StaticQueries } from '../src/spatial/StaticQueries.ts'
import { Simulation } from '../src/physics/Simulation.ts'
import { Build } from '../src/world/build.ts'
import { Bicycle } from '../src/vehicles/Bicycle.ts'
import { bikeStand } from '../src/world/plan.ts'
import { FollowCamera } from '../src/render/FollowCamera.ts'

await RAPIER.init()
test('camera recentres across the yaw seam and manual look cancels a return', () => {
  const sim = new Simulation()
  try {
    const rig = new FollowCamera()
    rig.reset(Math.PI - 0.08)
    sim.facing = Math.PI - 0.1
    rig.pitch = 0.9
    rig.recenter()
    rig.update(sim, sim.feet, 1 / 60)
    assert.ok(rig.yaw > Math.PI - 0.08 && rig.yaw < Math.PI)
    for (let i = 0; i < 60; i++) rig.update(sim, sim.feet, 1 / 60)
    assert.ok(Math.abs(rig.yaw - (Math.PI + 0.1)) < 0.003)
    assert.ok(Math.abs(rig.pitch - 0.155) < 0.003)
    rig.recenter()
    rig.orbit(450, -37)
    const manual = rig.yaw
    rig.update(sim, sim.feet, 0.3)
    assert.equal(rig.yaw, manual)
  } finally {
    sim.world.free()
  }
})

test('nearest BVH hit retains the owning structure across regions and index rebuilds', () => {
  const structures = new StaticQueries()
  const origin = new Vector3(1, 2, 6),
    direction = new Vector3(0, 0, -4)
  for (let i = 0; i < 40; i++)
    structures.addBox('house ' + i, new Matrix4().makeTranslation(1, 2, -i * 3))
  const first = structures.build()
  assert.equal(structures.pick(origin, direction, 5), null)
  const hit = structures.pick(origin, direction, 10)!
  assert.equal(hit.name, 'house 0')
  assert.equal(hit.distance, 5.5)
  assert.equal(structures.pick(new Vector3(1, 2, -125), new Vector3(0, 0, 1), 20)?.name, 'house 39')
  assert.equal(structures.build(), first)
  structures.addBox('gate', new Matrix4().makeRotationY(Math.PI / 4).setPosition(1, 2, 3))
  assert.equal(structures.pick(origin, direction, 8)?.name, 'gate')
  assert.notEqual(first, structures.build())
  assert.equal(structures.occluded(origin, new Vector3(1, 2, 4)), false)
  assert.equal(structures.occluded(origin, new Vector3(1, 2, 0)), true)
})
test('non-solid roof panels limit the camera and block interactions through them', () => {
  const sim = new Simulation()
  try {
    const bike = new Bicycle(sim)
    sim.reset(bikeStand[0] + 1, bikeStand[1])
    for (let j = 0; j < 10; j++) sim.tick(0, 0, 0, false, false)
    assert.ok(bike.canMount)
    const origin = sim.feet.clone().add(new Vector3(0, 1.52, 0))
    const dir = new Vector3(-1, 0, 0)
    assert.equal(sim.cameraLimit(origin, dir, 2), 2)
    const roof = new Build(new Scene(), sim, 'Low eave', ...bikeStand)
    roof.panel([0.3, 0, -1], [0.3, 0, 1], [0.7, 2, 1], [0.7, 2, -1])
    const limit = sim.cameraLimit(origin, dir, 2)
    assert.ok(limit > 0.1 && limit < 0.22, String(limit))
    assert.equal(bike.canMount, false)
  } finally {
    sim.world.free()
  }
})
