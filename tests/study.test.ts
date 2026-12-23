import test from 'node:test'
import assert from 'node:assert/strict'
import RAPIER from '@dimforge/rapier3d-compat'
import { Scene, Vector3, PointLight } from 'three'
import { Simulation, step } from '../src/physics/Simulation.ts'
import { study } from '../src/world/regions/study.ts'
import { studySite, plots, district } from '../src/world/plan.ts'
import { roofMask } from '../src/render/Weather.ts'
import { edge, northEdge } from '../src/world/terrain.ts'

test('unlisted room blocks entry until solved, permits saved exits and locks again after leaving', async () => {
  await RAPIER.init()
  const { x, z, floor } = studySite
  const sim = new Simulation(),
    scene = new Scene()
  const room = study(scene, sim)
  sim.structures.build()
  const walk = (forward: number, count: number) => {
    for (let i = 0; i < count; i++) {
      sim.tick(0, forward, Math.PI, false, false)
      room.tick(step)
    }
  }
  const enter = (keys: string, prefix = 'Digit') => [...keys].some((k) => room.tryKey(prefix + k))
  const camera = () => sim.cameraLimit(new Vector3(x, floor + 1.4, z - 4), new Vector3(0, 0, 1), 3)
  try {
    sim.reset(x, z - 8)
    assert.equal(room.atBoat(), false)
    assert.equal(enter('123'), false)
    walk(1, 150)
    assert.equal(room.atBoat(), false)
    assert.ok(sim.feet.z < z - 3)
    assert.ok(camera() < 1.1)
    assert.equal(room.savedOpen, undefined)
    assert.equal(enter('12'), false)
    walk(-1, 38)
    walk(1, 55)
    assert.equal(enter('3'), false)
    assert.equal(enter('12'), false)
    assert.equal(room.tryKey('KeyM'), false)
    assert.equal(enter('3'), false)
    assert.equal(enter('32132'), false)
    walk(1, 60)
    assert.ok(sim.feet.z < z - 3)
    assert.ok(enter('123', 'Numpad'))
    walk(0, 42)
    assert.equal(camera(), 3)
    assert.equal(enter('132'), false)
    assert.ok(enter('123'))
    walk(0, 42)
    assert.ok(camera() < 1.1)
    assert.ok(enter('123'))
    walk(0, 42)
    // Queue a close on the threshold. It must stay clear until we pass.
    sim.reset(x, z - 2.85, floor + 0.02)
    walk(0, 8)
    assert.ok(enter('123'))
    walk(0, 45)
    assert.equal(camera(), 3)
    walk(1, 100)
    assert.ok(room.atBoat())
    assert.ok(camera() < 1.1)
    assert.equal(room.savedOpen, false)
    assert.equal(enter('123'), false)
    assert.ok(Math.abs(sim.feet.y - floor) < 0.04)
    const save = sim.feet.clone()
    room.restore(0, 0)
    room.restore(save.x, save.z, false)
    sim.reset(save.x, save.z, save.y)
    walk(-1, 110)
    assert.ok(sim.feet.z > z - 2.5)
    assert.ok(enter('123'))
    walk(0, 42)
    assert.equal(camera(), 3)
    assert.equal(room.savedOpen, true)
    assert.ok(enter('123', 'Numpad'))
    walk(0, 42)
    assert.ok(camera() < 1.1)
    assert.ok(enter('123'))
    walk(0, 42)
    walk(-1, 155)
    assert.ok(sim.feet.z < z - 6)
    walk(1, 120)
    assert.equal(room.atBoat(), false)
    assert.ok(camera() < 1.1)
    assert.ok(enter('1123'))
    sim.reset(x, z + 4)
    walk(-1, 70)
    assert.equal(room.atBoat(), false)
    assert.ok(sim.feet.z > z + 3)
    assert.ok(scene.children.some((c) => c instanceof PointLight && c.intensity > 0 && c.distance > 4))
    assert.equal(roofMask().image.data[(z + northEdge) * 2 * 4 * edge + 2 * (x + edge)], 255)
    assert.ok(!plots.some((p) => p.x === x && p.z === z))
    assert.equal(district(x, z), district(x, z - 7))
  } finally {
    sim.world.free()
  }
})
