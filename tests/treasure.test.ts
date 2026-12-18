import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import RAPIER from '@dimforge/rapier3d-compat'
import { Scene, Vector3 } from 'three'
import { Simulation, step } from '../src/physics/Simulation.ts'
import { Bicycle } from '../src/vehicles/Bicycle.ts'
import { TreasureHunt, sites } from '../src/story/TreasureHunt.ts'
import { village } from '../src/world/village.ts'
import { waterside } from '../src/world/water.ts'
import { landmarks } from '../src/world/landmarks.ts'
import { dressTerrain } from '../src/world/details.ts'
import { district, type Point } from '../src/world/plan.ts'
import { height } from '../src/world/terrain.ts'

await RAPIER.init()
const sim = new Simulation(),
  scene = new Scene(),
  clock = { value: 0 }
village(scene, sim)
waterside(scene, sim, clock)
const draw = landmarks(scene, sim, clock)
dressTerrain(scene, sim, clock)
sim.structures.build()
const bike = new Bicycle(sim),
  hunt = new TreasureHunt(sim, bike)
after(() => sim.world.free())
function tick(x = 0, z = 0) {
  sim.tick(x, -z, 0, true, false)
  hunt.tick(step)
  draw(hunt)
}
function settle(n = 10) {
  for (let i = 0; i < n; i++) tick()
}
function start(x: number, z: number) {
  sim.reset(x, z)
  settle()
}
function follow(...points: Point[]) {
  for (const [x, z] of points) {
    let frames = 0
    while (Math.hypot(sim.feet.x - x, sim.feet.z - z) > 0.26) {
      const dir = Math.atan2(z - sim.feet.z, x - sim.feet.x)
      tick(Math.cos(dir), Math.sin(dir))
      assert.ok(++frames < 420, 'blocked at ' + sim.feet.toArray() + ' towards ' + [x, z])
    }
  }
  settle()
}
function blocked() {
  const y = height(64, -65)
  return sim.cameraLimit(new Vector3(64, y + 1.45, -66), new Vector3(0, 0, -1), 4)
}
test('locked sites reject early, remote, airborne and cycling actions', () => {
  start(0, -71)
  assert.equal(hunt.nearby(), undefined)
  hunt.start()
  hunt.start()
  assert.equal(hunt.entries.length, 1)
  assert.deepEqual([...hunt.bag], ['letter', 'fragment'])
  bike.mode = 'riding'
  assert.equal(hunt.nearby(), undefined)
  bike.reset()
  sim.tick(0, 0, 0, false, true)
  assert.equal(hunt.nearby(), undefined)
  start(64, -67)
  assert.ok(blocked() < 2.5)
  hunt.solve('unlock')
  hunt.solve('compass', [3])
  assert.ok(!hunt.unlocked && !hunt.solvedLotus)
  for (let i = 0; i < 50; i++) tick(0, -1)
  assert.ok(sim.feet.z > -68.1)
  start(52, -94)
  hunt.solve('reflect')
  hunt.solve('cipher', [1, 3, 0, 2])
  assert.ok(!hunt.illuminated && !hunt.bag.has('key'))
  start(64, -70.2)
  assert.equal(hunt.nearby(), undefined)
  hunt.reset()
})
test('Chapter II runs from Vellara Bridge through the falls, cave and secret passage on foot', () => {
  start(0, -38)
  hunt.start()
  follow([0, -53], [0, -63], [0, -71])
  assert.equal(hunt.nearby(), 'lotus')
  assert.equal(hunt.inspect().puzzle, 'compass')
  assert.equal(hunt.solve('compass', [1]).puzzle, 'compass')
  assert.ok(!hunt.solvedLotus)
  assert.equal(hunt.solve('compass', [3]).item, 'leaf')
  assert.equal(hunt.nearby(), undefined)
  follow([-2, -69], [-4.8, -68])
  assert.equal(hunt.inspect().item, 'lamp')
  assert.equal(hunt.inspect().item, undefined)
  assert.equal(hunt.combine('lamp').item, undefined)
  follow(
    [0, -66],
    [0, -54],
    [19, -55],
    [31, -58],
    [36, -69],
    [24, -81],
    [14, -91],
    [0, -93],
    [1, -99],
    [5, -103],
    [17, -102],
    [31, -100],
    [43, -103],
    [55, -104],
    [64, -102],
    [71, -103],
    [71, -107.6],
  )
  assert.equal(hunt.inspect().item, 'mirror')
  assert.equal(hunt.combine('mirror').item, 'lantern')
  assert.ok(!hunt.bag.has('mirror') && !hunt.bag.has('lamp'))
  assert.equal(hunt.combine('lamp').item, undefined)
  follow(
    [71, -103],
    [64, -102],
    [55, -104],
    [43, -103],
    [31, -100],
    [17, -102],
    [5, -103],
    [1, -99],
    [0, -93],
    [14, -91],
    [24, -81],
    [36, -69],
    [31, -58],
    [41, -53],
    [57, -57],
    [51, -64],
    [52, -73],
    [52, -80],
    [52, -93.65],
  )
  assert.equal(hunt.inspect().puzzle, 'reflect')
  assert.equal(hunt.solve('cipher', [1, 3, 0, 2]).item, undefined)
  assert.equal(hunt.solve('reflect').puzzle, 'cipher')
  assert.equal(hunt.solve('cipher', [2, 0, 3, 1]).puzzle, 'cipher')
  assert.ok(!hunt.bag.has('key'))
  assert.equal(hunt.inspect().puzzle, 'cipher')
  assert.equal(hunt.solve('cipher', [1, 3, 0, 2]).item, 'key')
  assert.equal(hunt.nearby(), undefined)
  follow([52, -79], [52, -73], [51, -64], [57, -57], [64, -57], [64, -66.7])
  assert.equal(hunt.inspect().puzzle, 'unlock')
  assert.ok(blocked() < 2.5)
  hunt.solve('unlock')
  settle(25)
  assert.ok(hunt.gateLift > 0 && hunt.gateLift < 1)
  settle(80)
  assert.equal(hunt.gateLift, 1)
  assert.equal(blocked(), 4)
  follow([64, -70.18])
  assert.equal(district(sim.feet.x, sim.feet.z), 'Hidden Treasury')
  assert.equal(hunt.inspect().item, 'east')
  settle(60)
  assert.ok(hunt.bag.has('coin') && hunt.chestLift === 1)
  assert.equal(hunt.greeting('Biju'), undefined)
  assert.equal(hunt.combine('fragment').complete, true)
  assert.match(hunt.greeting('Biju')!, /crossed oars/)
  assert.equal(hunt.greeting('Madhavan'), undefined)
  assert.ok(hunt.finished && !hunt.objective)
  assert.ok(!hunt.combine('east').complete)
  assert.ok(!hunt.bag.has('east') && !hunt.bag.has('fragment'))
  follow([64, -65], [64, -57])
  hunt.reset()
  settle()
  assert.ok(blocked() < 2.5)
  assert.ok(!hunt.started && !hunt.finished && !hunt.unlocked)
  assert.equal(hunt.entries.length, 0)
  assert.equal(hunt.bag.size, 0)
  assert.equal(hunt.chestLift, 0)
  assert.equal(hunt.greeting('Biju'), undefined)
})
test('either collection order works and map pins clear on reaching the location or restarting', () => {
  start(0, -71)
  hunt.start()
  hunt.solve('compass', [3])
  start(71, -107.5)
  assert.equal(hunt.inspect().item, 'mirror')
  assert.equal(hunt.objective?.title, 'Search the temple lamp tower')
  start(-4.8, -68)
  assert.equal(hunt.inspect().item, 'lamp')
  assert.equal(hunt.combine('lamp').item, 'lantern')
  hunt.pin = sites.lamp.clone()
  tick()
  assert.equal(hunt.pin, undefined)
  hunt.pin = sites.chest.clone()
  tick()
  assert.ok(hunt.pin)
  hunt.reset()
  assert.equal(hunt.pin, undefined)
})
