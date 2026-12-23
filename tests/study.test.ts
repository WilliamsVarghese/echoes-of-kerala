import test from 'node:test'
import assert from 'node:assert/strict'
import RAPIER from '@dimforge/rapier3d-compat'
import { readFile } from 'node:fs/promises'
import { Box3, Mesh, Scene, Vector3, PointLight, Raycaster } from 'three'
import { actorLoader } from './actorLoader.ts'
import { Simulation, step } from '../src/physics/Simulation.ts'
import { study } from '../src/world/regions/study.ts'
import { studySite, plots, district } from '../src/world/plan.ts'
import { roofMask } from '../src/render/Weather.ts'
import { edge, northEdge } from '../src/world/terrain.ts'

test('guest streams once, waits for clear floor and leaves the door and desk accessible', async () => {
  await RAPIER.init()
  const data = await readFile(new URL('../public/assets/characters/guest.glb', import.meta.url))
  const asset = await actorLoader().parseAsync(Uint8Array.from(data).buffer, '')
  assert.ok(asset.parser.json.extensionsRequired.includes('EXT_meshopt_compression'))
  assert.ok(data.length < 4_000_000)
  const bounds = new Box3().setFromObject(asset.scene, true)
  assert.ok(Math.abs(bounds.min.y) < 0.005 && Math.abs(bounds.max.y - 1.74) < 0.01)
  const portrait = asset.scene.getObjectByName('Portrait')
  assert.ok(portrait instanceof Mesh)
  // Lines of sight from the three-quarter view that passed through the
  // original hole between the temple and the raised forearm.
  const eye = new Vector3(0.296, 1.59, 0.357)
  for (const y of [1.619, 1.623, 1.626]) {
    const direction = new Vector3(0.066, y, -0.018).sub(eye).normalize()
    const ray = new Raycaster(eye, direction, 0, 0.43)
    assert.ok(ray.intersectObject(portrait).length, 'Missing hair behind the temple')
  }
  const normal = portrait.geometry.getAttribute('normal')
  const n = new Vector3()
  for (let i = 0; i < normal.count; i++) {
    assert.ok(Math.abs(n.fromBufferAttribute(normal, i).lengthSq() - 1) < 0.01)
  }
  const sim = new Simulation()
  const { x, z, floor } = studySite
  let requests = 0
  const room = study(new Scene(), sim, async () => {
    requests++
    return asset.scene
  })
  const walk = (right = 0, frames = 16) => {
    for (let i = 0; i < frames; i++) {
      sim.tick(right, 0, 0, false, false)
      room.tick(step)
    }
  }
  try {
    room.tick(step)
    assert.equal(requests, 0)
    const pos = room.guest.position
    sim.reset(pos.x, pos.z, floor + 0.02)
    walk()
    await Promise.resolve()
    walk()
    assert.equal(room.guest.visible, false)
    assert.equal(room.atGuest(), false)
    sim.reset(x, z - 3.5, floor + 0.02)
    walk()
    assert.equal(room.guest.visible, true)
    assert.equal(room.atGuest(), false)
    const materials = new Set<string>()
    let triangles = 0
    room.guest.traverse((part) => {
      if (!(part instanceof Mesh)) return
      assert.ok(part.castShadow && part.receiveShadow)
      assert.ok(part.geometry.attributes.uv && part.geometry.attributes.normal)
      materials.add(part.material.name)
      triangles += part.geometry.index.count / 3
    })
    assert.ok(materials.has('Portrait') && materials.size === 8)
    assert.ok(triangles > 40_000 && triangles < 65_000)
    sim.reset(x, z + 1, floor + 0.02)
    walk()
    assert.ok(room.atBoat() && !room.atGuest())
    sim.reset(x + 1, z - 0.4, floor + 0.02)
    walk()
    assert.ok(room.atGuest() && !room.atBoat())
    sim.reset(x, pos.z, floor + 0.02)
    walk(1, 60)
    assert.ok(pos.x - sim.feet.x > 0.59 && pos.x - sim.feet.x < 0.65)
    assert.ok(room.atGuest() && !room.atBoat())
    room.restore(pos.x, pos.z)
    sim.reset(pos.x, pos.z, floor + 0.02)
    walk()
    assert.ok(!room.guest.visible && !room.atGuest())
    walk(-1, 19)
    assert.ok(room.guest.visible && room.atGuest())
    sim.reset()
    room.tick(step)
    assert.ok(!room.guest.visible && !room.atGuest())
    assert.equal(requests, 1)
  } finally {
    sim.world.free()
  }
})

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
