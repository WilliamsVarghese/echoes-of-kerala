import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import RAPIER from '@dimforge/rapier3d-compat'
import { Scene, Vector3 } from 'three'
import { readFile } from 'node:fs/promises'
import { compressModel } from '../scripts/compress.ts'
import { modelLoader } from '../src/assets/models.ts'
import { Avatar } from '../src/player/Avatar.ts'
import { FollowCamera } from '../src/render/FollowCamera.ts'
import { BikeView } from '../src/vehicles/BikeView.ts'
import { Bicycle, axle, barY, barZ, sweep, gripWidth } from '../src/vehicles/Bicycle.ts'
import { Simulation } from '../src/physics/Simulation.ts'
import { village } from '../src/world/village.ts'
import { waterside } from '../src/world/water.ts'
import { landmarks } from '../src/world/landmarks.ts'
import { dressTerrain } from '../src/world/details.ts'
import { coastRoad } from '../src/world/regions/west.ts'
import { height } from '../src/world/terrain.ts'
import { bikeStand, ridgeLink, deck, riverZ, spawn, spawnYaw } from '../src/world/plan.ts'

await RAPIER.init()
const sim = new Simulation()
const scene = new Scene(),
  clock = { value: 0 }
village(scene, sim)
waterside(scene, sim, clock)
landmarks(scene, sim)
dressTerrain(scene, sim, clock)
const bike = new Bicycle(sim)
after(() => sim.world.free())
function drive(n: number, turn = 0, throttle = 0, fast = false, brake = false) {
  for (let i = 0; i < n; i++) bike.tick(turn, throttle, 0, fast, brake, false)
}
function use() {
  bike.tick(0, 0, 0, false, false, true)
}
function mount() {
  bike.reset()
  sim.reset(bikeStand[0] + 1, bikeStand[1] + 0.4)
  drive(15)
  assert.ok(bike.canMount)
  use()
  drive(24)
  assert.ok(bike.blend > 0.3 && bike.blend < 0.8)
  drive(24)
  assert.equal(bike.mode, 'riding')
}
function rideTo(stops: number[][]) {
  for (const [x, z] of stops) {
    let frames = 0
    while (Math.hypot(x - bike.position.x, z - bike.position.z) > 1.55) {
      const d = Math.atan2(x - bike.position.x, bike.position.z - z) - bike.yaw
      const turn = Math.min(1, Math.max(-1, Math.atan2(Math.sin(d), Math.cos(d)) * 3))
      drive(1, turn, bike.speed < 3.8 ? 1 : 0)
      assert.ok(++frames < 550, 'blocked on way to ' + [x, z] + ' at ' + bike.position.toArray())
    }
  }
}
test('cycle from home across the three western bridges and dismount near the market', () => {
  mount()
  rideTo([
    ...coastRoad.slice(2),
    [-58, -68],
    [-40, -68],
    [-36, -65],
    [-32, -61],
    [-25, -55],
    [-30, -49],
    [-30, -27],
    [-31, -19],
  ])
  use()
  drive(120)
  assert.equal(bike.mode, 'parked')
  assert.ok(bike.canMount)
})
test('seafront lane connects the garden, beach cottages, bridge and lighthouse by bicycle', () => {
  mount()
  rideTo([
    ...coastRoad.slice(2, 5),
    [-69, 39],
    [-80, 38],
    [-82, 28],
    [-83, 16],
    [-81, 5],
    [-81, -9],
    [-75, -16],
    [-63, -15],
    [-63, -26],
    [-63, -50],
    [-65, -54],
    [-72, -56],
    [-78, -61],
    [-83, -63],
  ])
  use()
  drive(120)
  assert.equal(bike.mode, 'parked')
  assert.ok(bike.canMount)
})
test('walk from the garden to the parked bicycle, then mount and leave the stand', () => {
  bike.reset()
  sim.reset(...spawn)
  drive(12)
  use()
  assert.equal(bike.mode, 'parked')
  for (let i = 0; i < 96; i++) bike.tick(0, 1, spawnYaw, false, false, false)
  assert.ok(bike.canMount, sim.feet.toArray().join())
  use()
  drive(48)
  assert.equal(bike.mode, 'riding')
  drive(145, 0, 1)
  assert.ok(bike.speed > 7 && bike.position.z < bikeStand[1] - 9)
  assert.ok(bike.crank > 0 && bike.wheel > bike.crank)
})
test('coasting keeps the wheels turning, braking stops and S backs away', () => {
  mount()
  drive(80, 0, 1)
  const { speed, crank, wheel } = bike
  drive(18)
  assert.ok(bike.speed < speed && bike.speed > 0 && bike.wheel > wheel)
  assert.equal(bike.crank, crank)
  drive(60, 0, 0, false, true)
  assert.equal(bike.speed, 0)
  drive(60, 0, -1)
  assert.ok(bike.speed < 0)
})
test('steer, lean, stop before stepping off, leave the bike parked and remount', () => {
  mount()
  drive(38, 0, 1)
  drive(27, 1, 1)
  assert.ok(bike.yaw > 0.54 && bike.steer > 0 && bike.lean < 0)
  use()
  assert.equal(bike.mode, 'stopping')
  drive(100)
  assert.equal(bike.mode, 'parked')
  const parked = bike.position.clone()
  assert.ok(bike.distance > 0.8 && bike.canMount)
  use()
  drive(50)
  assert.equal(bike.mode, 'riding')
  use()
  drive(60)
  drive(30, 1, 0)
  assert.deepEqual(bike.position, parked)
  bike.reset()
  assert.equal(bike.position.x, bikeStand[0])
})
test('ride through the village and across the bridge, climb to the temple and stop before its walls', () => {
  mount()
  // Join the original route via the lane beside Arjun's garden.
  const stops = [
    [-50, 47],
    [-53, 39],
    [-61, 34],
    [-64, 27],
    [-62, 18],
    [-60, 10],
    [-54, 6],
    [-49, 2],
    [-39, 2],
    [-34, -5],
    [-34, -16],
    [-31, -19],
    [-20, -19],
    [-5, -19],
    [0, -21],
  ]
  rideTo(stops)
  let crossed = false,
    climbed = false
  for (let i = 0; i < 700; i++) {
    const desired = Math.atan2(-bike.position.x, Math.max(4, 25 + bike.position.z))
    const delta = desired - bike.yaw
    const turn = Math.min(1, Math.max(-1, Math.atan2(Math.sin(delta), Math.cos(delta)) * 3))
    drive(1, turn, 1, true)
    if (Math.abs(bike.position.z - riverZ) < 1) {
      crossed = true
      assert.ok(Math.abs(bike.position.y - deck) < 0.02)
    }
    if (bike.pitch > 0.15) climbed = true
  }
  assert.ok(crossed && climbed, bike.position.toArray().join())
  assert.ok(bike.position.z < -74 && bike.position.z > -77.3, bike.position.toArray().join())
  assert.equal(bike.speed, 0)
  const stopped = bike.position.z
  drive(75, 0, -1)
  assert.ok(bike.position.z > stopped + 0.5)
})
test('blocked exits keep the rider seated until either side is free', () => {
  mount()
  const walls = [-1, 1].map((s) =>
    sim.world.createCollider(
      RAPIER.ColliderDesc.cuboid(0.08, 1.6, 1.3).setTranslation(
        bike.position.x + s * 0.75,
        deck + 1,
        bike.position.z,
      ),
    ),
  )
  drive(5)
  use()
  drive(60)
  assert.equal(bike.mode, 'riding')
  sim.world.removeCollider(walls[0], true)
  drive(2)
  use()
  drive(55)
  assert.equal(bike.mode, 'parked')
  assert.ok(sim.feet.x < bike.position.x)
  sim.world.removeCollider(walls[1], true)
})

for (const variant of ['source', 'Meshopt']) {
  test(`the ${variant} GLB follows the moving pedals and steering grips on both sides`, async () => {
    const source = await readFile(new URL('../public/assets/characters/arjun.glb', import.meta.url))
    const file = variant === 'source' ? source : await compressModel(source)
    const gltf = await modelLoader().parseAsync(Uint8Array.from(file).buffer, '')
    const avatar = new Avatar(gltf)
    const view = new BikeView()
    mount()
    for (let i = 0; i <= 72; i++) {
      bike.crank = (i * Math.PI) / 18
      bike.steer = 0.59 * Math.cos((i * Math.PI) / 36)
      bike.lean = -bike.steer * 0.5
      bike.pitch = 0.13
      avatar.update(sim.feet, sim.facing, 0, true, 1 / 60, 1, bike)
      view.update(bike, sim.feet)
      for (const s of [-1, 1]) {
        const id = s === 1 ? 'L' : 'R'
        const foot = avatar.root
          .getObjectByName('foot' + id)!
          .localToWorld(new Vector3(0, -0.09, -0.052))
        const pedal = view.crank.children[s === 1 ? 1 : 0].getWorldPosition(new Vector3())
        const hand = avatar.root.getObjectByName('elbow' + id)!.localToWorld(new Vector3(0, -0.296, 0))
        const grip = view.fork.localToWorld(new Vector3(s * gripWidth, barY, barZ + axle + sweep))
        assert.ok(foot.distanceTo(pedal) < 0.004, 'pedal gap ' + foot.distanceTo(pedal))
        assert.ok(hand.distanceTo(grip) < 0.012, 'grip gap ' + hand.distanceTo(grip))
      }
    }
  })
}
test('the chase camera eases out, permits a manual look, then follows the moving rider', () => {
  mount()
  const rig = new FollowCamera()
  const update = () => rig.update(sim, sim.feet, 1 / 60, bike)
  rig.update(sim, sim.feet, 1)
  const before = rig.camera.position.clone()
  update()
  assert.ok(before.distanceTo(rig.camera.position) < 0.15)
  for (let i = 0; i < 90; i++) update()
  assert.ok(rig.camera.position.distanceTo(sim.feet) > 6)
  rig.orbit(220, 0)
  const manual = rig.yaw
  drive(20, 0, 1)
  update()
  assert.equal(rig.yaw, manual)
  for (let i = 0; i < 160; i++) update()
  assert.ok(Math.abs(rig.yaw - bike.yaw) < 0.01)
})

test('riding to the river away from the bridge stops on land and allows backing up', () => {
  mount()
  bike.position.set(9, deck, -28)
  bike.yaw = 0
  drive(160, 0, 1, true)
  assert.equal(bike.speed, 0)
  assert.match(bike.message, /Water/)
  const z = bike.position.z
  drive(60, 0, -1)
  assert.ok(bike.position.z > z + 0.25)
})

test('returning to spawn mid-ride restores parked collision, walking and jumping', () => {
  mount()
  drive(90, 0, 1, true)
  bike.reset()
  sim.reset()
  drive(15)
  assert.equal(bike.mode, 'parked')
  assert.equal(bike.blend, 0)
  assert.equal(bike.speed, 0)
  bike.tick(0, 0, 0, false, true, false)
  drive(8)
  assert.ok(!sim.grounded)
  drive(65)
  assert.ok(sim.grounded)
  // Approach the frame broadside from the right and try to walk through it.
  const c = Math.cos(bike.yaw),
    s = Math.sin(bike.yaw)
  sim.reset(bikeStand[0] + 1.6 * c, bikeStand[1] + 1.6 * s)
  drive(15)
  // The forward input points down the negative world Z axis.
  drive(60, -c, s)
  assert.ok(bike.canMount)
  const lateral = (sim.feet.x - bike.position.x) * c + (sim.feet.z - bike.position.z) * s
  assert.ok(lateral > 0.48, 'distance from parked bicycle centreline in metres ' + lateral)
})
test('a saved bicycle on regraded terrain can ride from Falls Ridge back to the temple loop', () => {
  const [x, z] = ridgeLink[0]
  sim.reset(x, z)
  bike.restore([x, height(x, z) - 2, z], Math.PI, 0, true)
  assert.ok(Math.abs(bike.position.y - height(x, z)) < 0.12)
  rideTo(ridgeLink.slice(1))
  use()
  drive(120)
  assert.equal(bike.mode, 'parked')
})
test('freewheeling responds to grade and the chase camera leaves manual pitch intact', () => {
  mount()
  bike.speed = 4
  bike.pitch = -0.35
  drive(1)
  assert.ok(bike.speed > 4)
  bike.pitch = 0.35
  drive(1)
  assert.ok(bike.speed < 4)
  const rig = new FollowCamera()
  const initial = rig.pitch
  bike.pitch = 0.3
  for (let i = 0; i < 60; i++) rig.update(sim, sim.feet, 1 / 60, bike)
  assert.ok(rig.camera.position.y - sim.feet.y < 2.3)
  assert.equal(rig.pitch, initial)
  rig.orbit(0, 80)
  for (let i = 0; i < 36; i++) rig.update(sim, sim.feet, 1 / 60, bike)
  assert.ok(rig.camera.position.y - sim.feet.y > 3.3)
})
