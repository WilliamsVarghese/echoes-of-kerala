import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import RAPIER from '@dimforge/rapier3d-compat'
import { Scene, Vector3 } from 'three'
import { Simulation } from '../src/physics/Simulation.ts'
import { village } from '../src/world/village.ts'
import { waterside } from '../src/world/water.ts'
import { landmarks } from '../src/world/landmarks.ts'
import { dressTerrain } from '../src/world/details.ts'
import { crossings, type Point } from '../src/world/plan.ts'
import { initializeNavigation, bakeLanes } from '../src/navigation/lanes.ts'
import { residents } from '../src/life/residents.ts'
import { VillageLife } from '../src/life/VillageLife.ts'
import { Bicycle } from '../src/vehicles/Bicycle.ts'
import { spawn, openWater, onBridge } from '../src/world/plan.ts'
import { height, groundHeight } from '../src/world/terrain.ts'
import { coastRoad } from '../src/world/regions/west.ts'
import { FollowCamera } from '../src/render/FollowCamera.ts'
await Promise.all([RAPIER.init(), initializeNavigation()])
const scene = new Scene(),
  sim = new Simulation(),
  time = { value: 0 }
village(scene, sim)
waterside(scene, sim, time)
landmarks(scene, sim, time)
dressTerrain(scene, sim, time)
sim.world.step()
const lanes = bakeLanes(sim, residents.length + 2)
after(() => {
  lanes.destroy()
  sim.world.free()
})

function path(a: Point, b: Point) {
  const start = lanes.waypoint(a),
    end = lanes.waypoint(b)
  const result = lanes.crowd.navMeshQuery.computePath(start, end)
  assert.ok(
    result.success &&
      result.path.length &&
      new Vector3().copy(end).distanceTo(result.path.at(-1)!) < 0.24,
    'incomplete path ' + [...a, ...b],
  )
  return result.path
}
test('Recast crosses all four bridges directly both ways', () => {
  for (const { x, z, l, across } of crossings) {
    const d = l + 1,
      dx = across ? d : 0,
      dz = across ? 0 : d
    for (const s of [-1, 1]) {
      const points = path([x - dx * s, z - dz * s], [x + dx * s, z + dz * s])
      for (const p of points) assert.ok(Math.abs(across ? p.z - z : p.x - x) < 1.4)
    }
  }
})
for (const r of residents)
  test(r.name + ' has a connected daily route', () => {
    r.stops.forEach((p, i) => path(p, r.stops[(i + 1) % r.stops.length]))
  })
const life = new VillageLife(sim, lanes)
const bike = new Bicycle(sim)
function settle(x: number, z: number) {
  sim.reset(x, z)
  for (let i = 0; i < 10; i++) sim.tick(0, 0, 0, false, false)
}
test('crowd walks complete circuits on dry ground or bridge decks', () => {
  settle(...spawn)
  const crossed = new Set<string>()
  const body = new RAPIER.Capsule(0.52, 0.255)
  const rotation = { x: 0, y: 0, z: 0, w: 1 }
  const solid = (c: RAPIER.Collider) =>
    c.handle !== sim.terrain.handle &&
    !sim.decks.has(c.handle) &&
    !life.walkers.some((w) => w.body.handle === c.handle)
  for (let frame = 0; frame < 60 * 200; frame++) {
    life.tick(bike)
    for (const w of life.walkers) {
      const { x, y, z } = w.position
      if (frame % 15 === 0) {
        const hit = sim.world.intersectionWithShape(
          { x, y: y + 0.85, z },
          rotation,
          body,
          RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC,
          undefined,
          undefined,
          undefined,
          solid,
        )
        assert.ok(!hit, w.person.name + ' intersects obstacle ' + [x, z])
      }
      assert.equal(y, Math.max(height(x, z), groundHeight(x, z)))
      assert.ok(!openWater(x, z) || onBridge(x, z), w.person.name + ' water ' + [x, z])
      assert.ok(w.previous.distanceTo(w.position) < 0.1, w.person.name + ' jump ' + [x, z])
      for (const b of crossings) if (Math.hypot(x - b.x, z - b.z) < 1.45) crossed.add(b.name)
    }
  }
  assert.equal(crossed.size, 4)
  for (const w of life.walkers) assert.ok(w.visits >= w.route.length, w.person.name)
})
test('conversations require a nearby unobstructed villager and a grounded player on foot', () => {
  life.reset()
  settle(...spawn)
  assert.equal(life.begin(bike), false)
  settle(-52, 60.8)
  assert.equal(life.nearby(bike), life.walkers[0])
  const wall = sim.world.createCollider(
    RAPIER.ColliderDesc.cuboid(0.6, 1, 0.055).setTranslation(-52, 1.8, 59.8),
  )
  sim.world.step()
  assert.equal(life.begin(bike), false)
  sim.world.removeCollider(wall, true)
  sim.world.step()
  bike.mode = 'riding'
  assert.equal(life.begin(bike), false)
  bike.reset()
  sim.tick(0, 0, 0, false, true)
  assert.equal(life.begin(bike), false)
})
test('a conversation holds Arjun, frames both faces and leaves other villagers free to walk', () => {
  life.reset()
  settle(-52, 60.8)
  const elder = life.walkers[0],
    other = life.walkers[1]
  const start = sim.feet.clone(),
    pedestrian = other.position.clone()
  const rig = new FollowCamera()
  rig.camera.aspect = 1.6
  rig.camera.updateProjectionMatrix()
  assert.ok(life.begin(bike))
  assert.equal(life.line, elder.person.greeting)
  const wait = elder.wait
  for (let frame = 0; frame < 300; frame++) {
    sim.hold()
    life.tick(bike)
    rig.update(sim, sim.feet, 1 / 60, bike, life.speaker)
  }
  assert.equal(elder.wait, wait)
  assert.ok(sim.feet.distanceTo(start) < 1e-4)
  assert.ok(other.position.distanceTo(pedestrian) > 1)
  rig.camera.updateMatrixWorld()
  const screen = [sim.feet, elder.position].map((p) =>
    p
      .clone()
      .add(new Vector3(0, 1.58, 0))
      .project(rig.camera),
  )
  for (const p of screen) assert.ok(Math.abs(p.x) < 0.88 && p.y > -0.2 && p.y < 0.85)
  assert.ok(Math.abs(screen[0].x - screen[1].x) > 0.25)
  const closeUp = rig.dialogueFocus
  assert.ok(closeUp > 0 && closeUp < rig.zoom)
  rig.camera.aspect = 360 / 640
  rig.camera.updateProjectionMatrix()
  for (let frame = 0; frame < 90; frame++) rig.update(sim, sim.feet, 1 / 60, bike, life.speaker)
  rig.camera.updateMatrixWorld()
  for (const feet of [sim.feet, elder.position]) {
    const face = feet
      .clone()
      .add(new Vector3(0, 1.58, 0))
      .project(rig.camera)
    assert.ok(Math.abs(face.x) < 0.9 && face.y > 0)
  }
  for (const choice of [0, 1] as const) {
    life.topic = choice
    assert.equal(life.line, elder.person.topics[choice][1])
  }
  life.end()
  rig.update(sim, sim.feet, 1 / 60, bike)
  assert.equal(rig.dialogueFocus, 0)
  assert.equal(rig.zoom, 5.15)
  assert.ok(life.begin(bike))
  assert.equal(life.line, elder.person.again)
  life.reset()
  assert.equal(life.line, '')
  assert.equal(elder.met, false)
})
test('moving merchants stop for conversation then resume the same errand', () => {
  life.reset()
  settle(...spawn)
  for (let i = 0; i < 480; i++) life.tick(bike)
  const vendor = life.walkers[6]
  assert.ok(vendor.speed > 0.6)
  settle(vendor.position.x, vendor.position.z + 1.6)
  assert.ok(life.begin(bike))
  assert.equal(life.speaker, vendor)
  const stop = vendor.destination
  for (let i = 0; i < 60; i++) life.tick(bike)
  const here = vendor.position.clone()
  for (let i = 0; i < 100; i++) life.tick(bike)
  assert.ok(here.distanceTo(vendor.position) < 0.05)
  life.end()
  assert.equal(vendor.destination, stop)
  for (let i = 0; i < 180; i++) life.tick(bike)
  assert.ok(here.distanceTo(vendor.position) > 1)
})
test('the elder yields to an approaching player and leaves the garden ride clear', () => {
  life.reset()
  settle(-51.7, 60.8)
  let closest = Infinity
  for (let i = 0; i < 75; i++) {
    sim.tick(0, 1, 0, false, false)
    life.tick(bike)
    const p = life.walkers[0].position
    closest = Math.min(closest, Math.hypot(p.x - sim.feet.x, p.z - sim.feet.z))
  }
  assert.ok(closest >= 0.59 && closest < 0.85, 'separation ' + closest)
  settle(-52.95, 57.3)
  assert.ok(bike.canMount)
  for (let i = 0; i < 52; i++) {
    bike.tick(0, 0, 0, false, false, i === 0)
    life.tick(bike)
  }
  assert.equal(bike.mode, 'riding')
  for (let i = 0; i < 60; i++) {
    bike.tick(0, 1, 0, false, false, false)
    life.tick(bike)
  }
  assert.ok(bike.speed > 1)
  for (let i = 0; i < 110; i++) {
    bike.tick(0, 0, 0, false, true, i === 0)
    life.tick(bike)
  }
  assert.equal(bike.mode, 'parked')
})
test('a villager’s physical capsule stops Arjun even without crowd steering', () => {
  bike.reset()
  life.reset()
  const { x, z } = life.walkers[0].position
  settle(x, z + 1.5)
  for (let i = 0; i < 45; i++) sim.tick(0, 1, 0, false, false)
  assert.ok(sim.feet.z > z + 0.59 && sim.feet.z < z + 0.7)
})
test('riding through moving traffic from the garden across three bridges to market', () => {
  life.reset()
  bike.reset()
  settle(-53, 57.3)
  function ride(turn = 0, throttle = 0, use = false) {
    bike.tick(turn, throttle, 0, false, false, use)
    life.tick(bike)
  }
  ride(0, 0, true)
  for (let i = 0; i < 48; i++) ride()
  assert.equal(bike.mode, 'riding')
  const route: Point[] = [
    ...coastRoad.slice(2),
    [-58, -68],
    [-40, -68],
    [-36, -65],
    [-32, -61],
    [-25, -55],
    [-30, -49],
    [-30, -27],
    [-31, -19],
  ]
  for (const [x, z] of route) {
    let frames = 0
    while (Math.hypot(x - bike.position.x, z - bike.position.z) > 1.55) {
      const d = Math.atan2(x - bike.position.x, bike.position.z - z) - bike.yaw
      ride(Math.max(-1, Math.min(1, Math.atan2(Math.sin(d), Math.cos(d)) * 3)), bike.speed < 3.8 ? 1 : 0)
      assert.ok(++frames < 550, 'blocked near ' + [x, z] + ' at ' + bike.position.toArray())
    }
  }
  ride(0, 0, true)
  for (let i = 0; i < 120; i++) ride()
  assert.equal(bike.mode, 'parked')
  assert.ok(bike.canMount)
})
