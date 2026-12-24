import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import RAPIER from '@dimforge/rapier3d-compat'
import { Scene } from 'three'
import { Simulation, step } from '../src/physics/Simulation.ts'
import { village } from '../src/world/village.ts'
import { landmarkArt } from '../src/world/regions/landmarkArt.ts'
import { landmarks } from '../src/world/landmarks.ts'
import { dressTerrain } from '../src/world/details.ts'
import { waterside } from '../src/world/water.ts'
import { camps } from '../src/world/regions/camps.ts'
import { storySites } from '../src/world/regions/storySites.ts'
import { kingdomSites } from '../src/world/regions/kingdom.ts'
import { meeting } from '../src/story/kingdom.ts'
import { QuestRuntime } from '../src/story/QuestRuntime.ts'
import { Journey } from '../src/story/Journey.ts'
import { Bicycle } from '../src/vehicles/Bicycle.ts'
import { ChapterOne } from '../src/story/ChapterOne.ts'
import { Saves, decode } from '../src/story/Saves.ts'
import { importSave, exportSave } from '../src/story/portable.ts'
import { Climate } from '../src/world/Climate.ts'
import { TreasureHunt } from '../src/story/TreasureHunt.ts'
import { FollowCamera } from '../src/render/FollowCamera.ts'
import type { VillageLife } from '../src/life/VillageLife.ts'
import { jobs } from '../src/story/VillageTrade.ts'
import { chapters } from '../src/story/chapters.ts'
await RAPIER.init()
const sim = new Simulation(),
  scene = new Scene(),
  clock = { value: 0 }
village(scene, sim)
waterside(scene, sim, clock)
landmarks(scene, sim, clock, true)
landmarkArt(scene, sim)
dressTerrain(scene, sim, clock)
camps(scene, sim)
const move = storySites(scene, sim)
sim.structures.build()
const q = new Journey()
const tick = (dx = 0, dz = 0) => {
  move(q, step)
  sim.tick(dx, -dz, 0, false, false)
}
function start(x: number, z: number, y?: number) {
  sim.reset(x, z, y)
  for (let i = 0; i < 15; i++) tick()
}
let activeRoute: QuestRuntime | undefined
function walk(...targets: [number, number][]) {
  for (const [x, z] of targets) {
    let n = 0
    while (Math.hypot(sim.feet.x - x, sim.feet.z - z) > 0.24) {
      const a = Math.atan2(z - sim.feet.z, x - sim.feet.x)
      tick(Math.cos(a), Math.sin(a))
      activeRoute?.tick(step)
      assert.ok(++n < 420, 'blocked ' + sim.feet.toArray() + ' heading to ' + [x, z])
    }
  }
}
after(() => sim.world.free())
test('the carved gate keeps the Lotus Temple route open and blocks pillar crossings', () => {
  start(0, -57)
  walk([0, -63], [0, -66], [0, -63.31])
  for (let i = 0; i < 84; i++) tick(1, 0)
  assert.ok(sim.feet.x > 1.8 && sim.feet.x < 2.3)
})
test('walk from the temple flower to the east chamber after opening', () => {
  start(0, -72)
  walk([6.8, -72], [8.42, -76.5])
  for (let i = 0; i < 40; i++) tick(0, -1)
  assert.ok(sim.feet.z > -77.4)
  q.done.add('discs')
  for (let i = 0; i < 70; i++) tick()
  walk([8.44, -79], [8.44, -75])
})
test('walk from the ferry into the fishing hut and back', () => {
  start(-85, -34.8, 0.88)
  walk([-86, -35.55], [-86, -39], [-87.25, -39], [-84.74, -39], [-86, -38.4], [-86, -35.1], [-85, -35])
})
test('the tea path leads past the veranda to both shelves and the safe', () => {
  start(12, -101.8)
  walk([13, -102.5], [13, -105.4], [11.53, -105.5], [14.45, -105.5], [14, -106], [13, -105], [13, -102])
})
test('walk from the cairn through the spray', () => {
  const story = { journey: new Journey(), stage: 'journey' } as ChapterOne
  const route = new QuestRuntime(story, sim, { mode: 'parked' } as Bicycle, {} as VillageLife)
  const game = story.journey!
  for (const s of chapters) {
    game.done.add(s.id)
    if (s.id === 'falls') break
  }
  start(70, -106)
  walk([69.6, -109], [71, -109.93])
  assert.equal(route.nearby?.id, 'wade')
  route.crossRocks()
  walk([71, -116.6])
  assert.equal(route.nearby?.id, 'story')
  game.finish('spray')
  walk([71, -113.3])
  assert.equal(route.nearby?.id, 'climb')
  route.crossRocks()
  assert.equal(route.nearby?.id, 'story')
  walk([69.6, -109], [70, -106])
})
test('walk around plates, through both open doors and back out', () => {
  q.done.clear()
  for (const s of chapters) {
    q.done.add(s.id)
    if (s.id === 'mural') break
  }
  const story = { journey: q, stage: 'journey' } as ChapterOne
  activeRoute = new QuestRuntime(story, sim, { mode: 'parked' } as Bicycle, {} as VillageLife)
  start(52, -80)
  walk([48.92, -80], [48.92, -85.3])
  for (let i = 0; i < 70; i++) tick(0, -1)
  assert.ok(sim.feet.z > -86.5, 'west side of the plate gate is sealed')
  walk([54.65, -85.3])
  for (let i = 0; i < 70; i++) tick(0, -1)
  assert.ok(sim.feet.z > -86.5, 'east side of the plate gate is sealed')
  start(52, -80)
  for (let i = 0; i < 180; i++) tick(0, -1)
  assert.ok(sim.feet.z > -86.5)
  activeRoute.recover()
  walk([52, -82], [53.46, -83.7])
  assert.equal(q.plate, 1)
  walk([53.46, -85], [50.54, -85], [50.54, -83.7], [52, -83.7])
  assert.equal(q.current.id, 'stone')
  for (let i = 0; i < 70; i++) tick()
  walk([52, -89], [47.45, -90.6])
  assert.ok(activeRoute.underground, 'recovery covers the west side of the larger chamber')
  for (let i = 0; i < 70; i++) tick(0, -1)
  assert.ok(sim.feet.z > -92.15, 'the vault cannot be bypassed')
  walk([52, -90.6])
  assert.ok(q.finish('stone', [1, 2, 3]))
  for (let i = 0; i < 70; i++) tick()
  walk([52, -94], [52, -80])
  activeRoute = undefined
})
test('versioned checkpoints preserve each story boundary, side work, purchased bicycle and legacy data', async () => {
  const life = { walkers: [], elder: {}, reset() {} } as unknown as VillageLife
  const bike = new Bicycle(sim)
  const story = new ChapterOne(sim, bike, life)
  const db = new Map<string, string>()
  const storage = {
    getItem: (k: string) => db.get(k) ?? null,
    setItem: (k: string, v: string) => db.set(k, v),
  }
  const saves = new Saves(
    sim,
    bike,
    story,
    new TreasureHunt(sim, bike),
    life,
    new FollowCamera(),
    new Climate(),
    storage,
  )
  start(-50, 47)
  story.restore('move', false)
  const classic = JSON.stringify(saves.snapshot())
  db.set('kerala.progress.v1.auto', classic)
  assert.equal(saves.read('auto')?.version, 1)
  const route = (story.journey = new Journey())
  story.restore('journey', false)
  assert.ok(saves.write('auto'))
  for (const job of jobs) {
    route.trade.accept(job)
    route.trade.collect(job)
    route.trade.deliver(job, job.deliver)
  }
  assert.ok(route.trade.buy('bicycle'))
  bike.restore([-42, 1, 41], 0.4, 0, false)
  for (const s of chapters) {
    if (s.id === 'light') route.trade.borrowed = true
    if (s.id === 'plates') route.plate = 3
    assert.ok(route.finish(s.id, s.lock?.answer), s.id)
    route.endScene()
    route.island = route.done.has('sail') && !route.done.has('third')
    if (route.island) start(-85, -35, 0.9)
    else start(-50, 47)
    saves.autosave()
    const save = saves.read('auto')!
    assert.equal(save.version, 2, s.id)
    assert.deepEqual(save.journey, route.checkpoint())
    assert.deepEqual((await importSave(new Blob([exportSave(save)]))).journey, route.checkpoint())
  }
  const save = saves.read('auto')!
  assert.equal(db.get('kerala.progress.v1.auto'), classic)
  assert.ok(!decode(JSON.stringify({ ...save, journey: { ...save.journey, money: 9999 } })))
  assert.ok(!decode(JSON.stringify({ ...save, journey: { ...save.journey, done: ['assemble'] } })))
  saves.restore(save, () => {})
  assert.ok(story.journey?.assembled)
  assert.equal(story.journey?.trade.money, 150)
  assert.equal(bike.position.x, -42)
  saves.restore(saves.classic('auto')!, () => {})
  assert.equal(story.journey, undefined)
})
test('on foot from the falls to the settlement, through the three gates and back to the forest', async () => {
  const sites = kingdomSites(scene, sim)
  const life = {
    walkers: [
      {
        person: { name: 'Meera' },
        position: meeting.clone(),
        stationAt(v: typeof meeting) {
          this.position.copy(v)
        },
      },
    ],
    nearby() {},
    reset() {},
    elder: {},
  } as unknown as VillageLife
  const bike = new Bicycle(sim),
    story = new ChapterOne(sim, bike, life)
  const game = (story.journey = new Journey())
  story.restore('journey', false)
  const run = (activeRoute = new QuestRuntime(story, sim, bike, life))
  game.done = new Set(chapters.map((s) => s.id))
  game.plate = 3
  game.trade.borrowed = true
  run.start()
  sites(game)
  start(71, -107)
  assert.ok(game.finish('studyMap'))
  const interact = (id: string) => {
    assert.equal(game.current.id, id)
    assert.equal(run.nearby?.id, 'story', id + ' at ' + sim.feet.toArray())
    assert.ok(game.finish(id, game.current.lock?.answer))
    game.endScene()
    sites(game)
  }
  walk([65, -101], [63, -98], [63, -85], [58, -84], [58, -74], [52, -72], [51, -64], [56, -57])
  interact('friend')
  walk([64, -57], [64, -64], [61.7, -63.4])
  interact('well')
  walk([66.35, -65])
  interact('canal')
  walk([62, -66.6])
  interact('tide')
  walk([64, -66.6])
  interact('waterGate')
  run.passage(true)
  assert.ok(run.palace)
  walk([64, -61])
  interact('emblem')
  walk([61, -61.5])
  interact('gallery')
  function activate(x: number, z: number, i: number) {
    walk([x, z])
    assert.equal(run.nearby?.index, i, game.current.id + ' at ' + sim.feet.toArray())
    assert.ok(game.activate(i))
  }
  activate(62, -64.5, 1)
  activate(62, -60.6, 2)
  walk([62, -63], [67, -63])
  activate(67.3, -64.5, 1)
  activate(65.4, -64.3, 2)
  walk([64, -63], [61, -63])
  activate(60.9, -59, 0)
  interact('royalKey')
  walk([61, -63], [64, -63], [64, -66.25])
  for (let i = 0; i < 44; i++) tick(0, -1)
  assert.ok(sim.feet.z > -67)
  interact('royalDoor')
  walk([64, -70], [61.4, -70])
  interact('charter')
  walk([66.6, -70])
  interact('records')
  run.recover()
  walk([64, -60], [58, -58.5])
  interact('diary')
  interact('invoice')
  walk([56.8, -58.5])
  interact('warning')
  walk([51, -56])
  interact('trailOne')
  walk([45, -55])
  interact('trailTwo')
  walk([40, -53.8])
  interact('case')
  interact('tape')
  walk([40.8, -53.8])
  interact('ambush')
  walk([54, -56], [64, -57], [64, -66.5])
  assert.equal(run.nearby?.id, 'descend')
  run.passage(true)
  walk([63, -60], [63, -63], [64, -66], [64, -72])
  interact('entrance')
  const saves = new Saves(
    sim,
    bike,
    story,
    new TreasureHunt(sim, bike),
    life,
    new FollowCamera(),
    new Climate(),
    undefined,
  )
  assert.equal(decode(JSON.stringify({ ...saves.snapshot(), feet: [0, 90.18, 16] })), undefined)
  run.travelGarden(true)
  assert.ok(run.palace)
  interact('vaultDoor')
  assert.equal(run.nearby?.id, 'enterGarden')
  run.travelGarden(true)
  assert.ok(run.garden && sim.grounded)
  const colliders = sim.world.colliders.len()
  walk([0, 10], [-11.6, 10])
  interact('coins')
  const saved = await importSave(new Blob([exportSave(saves.snapshot())]))
  assert.equal(decode(JSON.stringify({ ...saved, feet: [30, 90, 5] })), undefined)
  run.recover()
  assert.ok(run.palace)
  assert.equal(run.target?.z, -73)
  const backInVault = decode(JSON.stringify(saves.snapshot()))!
  assert.ok(backInVault)
  walk([64, -73.5])
  run.travelGarden(true)
  assert.equal(sim.world.colliders.len(), colliders)
  assert.equal(run.target, game.current.at)
  walk([-6, 14])
  assert.ok(sim.feet.y < 90.05 && sim.grounded)
  walk([-11.6, 10], [-11.6, 0], [-11.6, -10])
  interact('ornaments')
  walk([0, -10], [11.6, -10])
  interact('manuscripts')
  walk([11.6, 0], [11.6, 10])
  interact('sculpture')
  walk([0, 10], [0, 19.5])
  assert.equal(run.nearby?.id, 'returnVault')
  run.travelGarden(false)
  assert.ok(run.palace && sim.grounded)
  walk([62, -77.1])
  interact('evidence')
  walk([64, -78])
  interact('secretDoor')
  walk([64, -82.25])
  interact('lastTape')
  const underground = decode(JSON.stringify(saves.snapshot()))!
  assert.ok(underground)
  interact('confront')
  run.recover()
  walk([64, -57], [54, -56], [41, -54], [40, -60], [40, -70])
  interact('reunion')
  assert.equal(run.nearby?.id, 'story')
  const collection = scene.getObjectByName('Royal collection')!
  assert.ok(collection.visible)
  assert.ok(game.finish('legacy', [2]))
  sites(game)
  assert.ok(!collection.visible)
  walk([40, -64])
  const final = await importSave(new Blob([exportSave(saves.snapshot())]))
  saves.restore(backInVault, () => sites(story.journey))
  assert.ok(run.palace && sim.grounded)
  assert.equal(run.target?.z, -73)
  saves.restore(saved, () => sites(story.journey))
  assert.ok(run.garden && sim.grounded)
  assert.equal(run.game?.current.id, 'ornaments')
  saves.restore(underground, () => sites(story.journey))
  assert.ok(collection.visible)
  assert.ok(run.palace && sim.grounded)
  assert.equal(run.game?.current.id, 'confront')
  saves.restore(final, () => sites(story.journey))
  assert.equal(run.game?.choice, 2)
  assert.ok(!run.palace && sim.grounded)
  activeRoute = undefined
})
