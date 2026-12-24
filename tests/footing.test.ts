import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import RAPIER from '@dimforge/rapier3d-compat'
import { Quaternion, Vector3 } from 'three'
import { Simulation, step } from '../src/physics/Simulation.ts'
import { Avatar } from '../src/player/Avatar.ts'
import { deck, riverZ } from '../src/world/plan.ts'
import { actorLoader } from './actorLoader.ts'

await RAPIER.init()

async function player(sim: Simulation) {
  const bytes = await readFile('public/assets/characters/arjun.glb')
  const actor = new Avatar(await actorLoader().parseAsync(Uint8Array.from(bytes).buffer, ''))
  actor.ground = sim
  const feet = ['footL', 'footR'].map((name) => actor.root.getObjectByName(name)!)
  function frame(forward = 0) {
    sim.tick(0, forward, 0, false, false)
    actor.update(sim.feet, sim.facing, sim.speed, sim.grounded, step, 1)
  }
  return { actor, feet, frame }
}

test('both soles align with a steep slope across and along the fall line', async (t) => {
  const sim = new Simulation()
  t.after(() => sim.world.free())
  const { feet, frame } = await player(sim)
  const rotation = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.6)
  const up = new Vector3(0, 1, 0).applyQuaternion(rotation)
  sim.world.createCollider(
    RAPIER.ColliderDesc.cuboid(3, 0.15, 3).setTranslation(0, 10, 0).setRotation(rotation),
  )
  for (const yaw of [0, Math.PI / 2, -Math.PI / 2, Math.PI]) {
    sim.reset(0, 0, 10.3)
    sim.facing = yaw
    for (let i = 0; i < 45; i++) frame()
    assert.ok(sim.grounded)
    for (const foot of feet) {
      const normal = new Vector3(0, 1, 0).applyQuaternion(foot.getWorldQuaternion(new Quaternion()))
      assert.ok(normal.dot(up) > 0.999)
      for (const z of [-0.18, 0.07]) {
        const sole = foot.localToWorld(new Vector3(0, -0.077, z))
        const gap = sole.sub(new Vector3(0, 10, 0)).dot(up) - 0.15
        assert.ok(gap >= 0 && gap < 0.025, 'slope gap ' + gap)
      }
    }
  }
})

test('walking and running plant a sole on each footfall up and down a 42 degree grade', async (t) => {
  const sim = new Simulation()
  t.after(() => sim.world.free())
  for (const grade of [-0.74, 0.74]) {
    const center = new Vector3(Math.sign(grade) * 5, 30, 0)
    const rotation = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), grade)
    const up = new Vector3(0, 1, 0).applyQuaternion(rotation)
    sim.world.createCollider(
      RAPIER.ColliderDesc.cuboid(2, 0.15, 16)
        .setTranslation(center.x, center.y, 0)
        .setRotation(rotation),
    )
    sim.world.step()
    for (const speed of [3.15, 6.4]) {
      const { actor, feet } = await player(sim)
      const pos = center.clone()
      let contacts = 0
      for (let i = 0; i < 95; i++) {
        pos.z -= speed * step
        // Follow the plane at the walking capsule's radius and contact margin.
        pos.y = center.y - pos.z * Math.tan(grade) + (0.15 + 0.335) / up.y - 0.32
        actor.update(pos, 0, speed, true, step, 1)
        if (i < 30 || !actor.footstep) continue
        contacts++
        assert.ok(
          feet.some((foot) =>
            [-0.18, 0.07].every((z) => {
              const sole = foot.localToWorld(new Vector3(0, -0.077, z))
              const gap = sole.sub(center).dot(up) - 0.15
              return gap >= 0 && gap < 0.025
            }),
          ),
          'heel and toe must meet the slope together',
        )
      }
      assert.ok(contacts >= 4)
    }
  }
})

test('one foot can rest on a higher stair while the other remains on the lower tread', async (t) => {
  const sim = new Simulation()
  t.after(() => sim.world.free())
  const { feet, frame } = await player(sim)
  sim.world.createCollider(RAPIER.ColliderDesc.cuboid(2, 0.5, 2).setTranslation(0, 9.5, 0))
  sim.world.createCollider(RAPIER.ColliderDesc.cuboid(1, 0.08, 2).setTranslation(1, 10.08, 0))
  sim.reset(0, 0, 10.2)
  for (let i = 0; i < 40; i++) frame()
  for (const foot of feet) {
    const sole = foot.localToWorld(new Vector3(0, -0.077, 0))
    const gap = sole.y - (sole.x > 0 ? 10.16 : 10)
    assert.ok(gap >= 0 && gap < 0.025, 'tread gap ' + gap)
    assert.ok(new Vector3(0, 1, 0).applyQuaternion(foot.getWorldQuaternion(new Quaternion())).y > 0.999)
  }
  assert.ok(feet[0].getWorldPosition(new Vector3()).y - feet[1].getWorldPosition(new Vector3()).y > 0.15)
})

test('Arjun walks up and down five risers without jumping and stops at a high ledge', async (t) => {
  const sim = new Simulation()
  t.after(() => sim.world.free())
  const { frame, feet } = await player(sim)
  for (let i = 0; i <= 5; i++) {
    const z = i === 0 ? 2 : i === 5 ? -3.76 : -0.44 * (i - 0.5)
    sim.world.createCollider(
      RAPIER.ColliderDesc.cuboid(1, 0.5, i === 0 || i === 5 ? 2 : 0.22).setTranslation(
        0,
        9.5 + 0.16 * i,
        z,
      ),
    )
  }
  sim.world.createCollider(RAPIER.ColliderDesc.cuboid(1, 0.3, 0.5).setTranslation(0, 11.1, -3.5))
  sim.reset(0, 1.4, 10.02)
  for (let i = 0; i < 10; i++) frame()
  for (const forward of [1, -1]) {
    for (let i = 0; i < 110; i++) {
      frame(forward)
      assert.ok(sim.grounded)
      for (const foot of feet) assert.ok(Number.isFinite(foot.getWorldPosition(new Vector3()).y))
      if (forward < 0 && sim.feet.z > 1) break
    }
    if (forward > 0) assert.ok(sim.feet.z < -2.2 && sim.feet.z > -3 && sim.feet.y > 10.8)
    else assert.ok(sim.feet.z > 1 && sim.feet.y < 10.04)
  }
})

test('probes see the bridge through sensors and skip airborne and bicycle poses', async (t) => {
  const sim = new Simulation()
  t.after(() => sim.world.free())
  const { actor } = await player(sim)
  sim.world.createCollider(
    RAPIER.ColliderDesc.cuboid(1, 0.04, 1)
      .setTranslation(0, deck + 0.14, riverZ)
      .setSensor(true),
  )
  sim.reset(0, riverZ, deck + 0.015)
  const normal = new Vector3()
  const y = sim.footSurface(0, sim.feet.y, riverZ, normal)
  assert.ok(y !== undefined && Math.abs(y - deck) < 0.001 && normal.y > 0.999)
  actor.ground = { footSurface: () => assert.fail('unexpected ground probe') }
  actor.update(sim.feet, 0, 3, false, step, 1)
  actor.update(sim.feet, 0, 0, true, step, 1, {
    blend: 1,
    pitch: 0,
    lean: 0,
    crank: 0,
    side: 1,
    speed: 5,
    steer: 0,
  })
})
