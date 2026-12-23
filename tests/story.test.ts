import { exportSave, importSave } from '../src/story/portable.ts'
import { Saves, decode } from '../src/story/Saves.ts'
import { TreasureHunt, sites } from '../src/story/TreasureHunt.ts'
import { Climate } from '../src/world/Climate.ts'
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import RAPIER from '@dimforge/rapier3d-compat'
import { Scene, Vector3 } from 'three'
import { Simulation, step } from '../src/physics/Simulation.ts'
import { Bicycle } from '../src/vehicles/Bicycle.ts'
import { village } from '../src/world/village.ts'
import { houseShell } from './actorLoader.ts'
import { waterside } from '../src/world/water.ts'
import { landmarks } from '../src/world/landmarks.ts'
import { dressTerrain } from '../src/world/details.ts'
import { VillageLife } from '../src/life/VillageLife.ts'
import { residents } from '../src/life/residents.ts'
import { initializeNavigation, bakeLanes } from '../src/navigation/lanes.ts'
import { ChapterOne, bedside, indoors, openingYaw } from '../src/story/ChapterOne.ts'
import { FollowCamera } from '../src/render/FollowCamera.ts'
import { Avatar } from '../src/player/Avatar.ts'
import { storyView } from '../src/story/StoryView.ts'

await Promise.all([RAPIER.init(), initializeNavigation()])
const sim = new Simulation(),
  scene = new Scene(),
  clock = { value: 0 }
const box = village(scene, sim, await houseShell())
waterside(scene, sim, clock)
const updateSites = landmarks(scene, sim, clock)
dressTerrain(scene, sim, clock)
sim.structures.build()
sim.world.step()
const lanes = bakeLanes(sim, residents.length + 2)
const life = new VillageLife(sim, lanes)
const bike = new Bicycle(sim)
const story = new ChapterOne(sim, bike, life)
const rig = new FollowCamera(),
  avatar = new Avatar()
const render = storyView(rig.camera, avatar, box)
after(() => {
  lanes.destroy()
  sim.world.free()
})
function start() {
  life.reset()
  bike.reset()
  story.reset()
  sim.reset(bedside.x, bedside.z)
  rig.reset(openingYaw)
  for (let i = 0; i < 8; i++) sim.tick(0, 0, 0, false, false)
}
function tick(n = 1, turn = 0, forward = 0, yaw = 0, use = false) {
  for (let i = 0; i < n; i++) {
    if (life.speaker || story.locked) sim.hold()
    else bike.tick(turn, forward, yaw, false, false, use && i === 0)
    life.tick(bike)
    story.tick(step)
  }
}
function walk(p: Vector3, r = 0.2) {
  for (let i = 0; i < 1400; i++) {
    const x = p.x - sim.feet.x,
      z = p.z - sim.feet.z
    if (Math.hypot(x, z) < r) return
    tick(1, 0, 1, Math.atan2(x, -z))
  }
  assert.fail('blocked ' + sim.feet.toArray() + ' going to ' + p.toArray())
}
function pose() {
  rig.update(sim, sim.feet, step, bike)
  avatar.update(sim.feet, sim.facing, 0, true, step, 1, bike)
  render(story)
  assert.ok(rig.camera.position.toArray().every(Number.isFinite))
}
function stage(expected: string) {
  assert.equal(
    story.stage,
    expected,
    'expected ' + expected + ' at ' + sim.feet.toArray() + ' got ' + story.stage,
  )
}
test('opening waits for input, animates out of bed and requires real movement', () => {
  start()
  tick(90, 0, 1, 0, true)
  stage('wake')
  pose()
  const rest = avatar.root.position.clone()
  assert.ok(story.interact())
  assert.ok(!story.interact())
  for (let i = 0; i < 125; i++) {
    tick()
    pose()
  }
  stage('move')
  assert.ok(avatar.root.position.distanceTo(rest) > 1.3)
  assert.ok(avatar.root.position.distanceTo(sim.feet) < 0.01)
  assert.equal(story.ask(), false)
  assert.equal(story.interact(), false)
})
test('Chapter I from bedroom to bicycle, village, elder and hidden box without teleporting', () => {
  start()
  story.interact()
  tick(125)
  tick(25, 0, 1, openingYaw)
  stage('leave')
  tick(78, 0, 1, openingYaw)
  stage('find')
  walk(indoors(0.3, 0, 5.62))
  walk(indoors(1.91, 0, 6.68))
  tick(10)
  stage('mount')
  assert.equal(bike.canMount, true)
  tick(15, 0, 0, 0, true)
  stage('mount')
  tick(40)
  stage('ride')
  tick(90)
  stage('ride')
  for (const [x, z] of [
    [-50, 47],
    [-51.6, 41.5],
  ]) {
    let frames = 0
    while (Math.hypot(x - bike.position.x, z - bike.position.z) > 1.25) {
      const d = Math.atan2(x - bike.position.x, bike.position.z - z) - bike.yaw
      tick(
        1,
        Math.max(-1, Math.min(1, Math.atan2(Math.sin(d), Math.cos(d)) * 3)),
        bike.speed < 3.5 ? 1 : 0,
      )
      assert.ok(++frames < 500, 'bike blocked ' + bike.position.toArray())
    }
  }
  stage('elder')
  assert.equal(life.begin(bike), false)
  assert.equal(story.ask(), false)
  tick(105, 0, 0, 0, true)
  assert.equal(bike.mode, 'parked')
  tick(60 * 48)
  const elder = life.elder
  assert.ok(elder.position.z < 44)
  walk(elder.position, 1.95)
  tick(10)
  assert.ok(life.begin(bike))
  assert.equal(life.speaker, elder)
  life.end()
  stage('elder')
  assert.ok(life.begin(bike))
  assert.ok(story.ask())
  assert.ok(!story.ask())
  life.end()
  stage('return')
  assert.equal(story.interact(), false)
  walk(new Vector3(-54, 0, 44))
  walk(new Vector3(-50, 0, 51))
  walk(new Vector3(-50, 0, 57))
  walk(new Vector3(-53, 0, 62.4))
  walk(indoors(0.25, 0, 7.9))
  walk(indoors(0, 0, 5))
  walk(indoors(0, 0, 0))
  walk(indoors(0, 0, -1.25))
  tick(9)
  assert.ok(story.canInspect)
  assert.ok(story.interact())
  stage('slide')
  tick(27)
  pose()
  assert.ok(story.slide > 0 && story.slide < 1)
  assert.equal(story.interact(), false)
  tick(40)
  pose()
  stage('box')
  story.dismiss()
  stage('return')
  assert.equal(story.chapter, 1)
  assert.ok(story.interact())
  stage('box')
  assert.ok(story.interact())
  tick(39)
  pose()
  assert.ok(story.lid > 0 && story.lid < 1)
  assert.equal(story.chapter, 1)
  tick(52)
  pose()
  stage('letter')
  assert.equal(story.chapter, 2)
  assert.ok(scene.getObjectByName('Brass-bound lid')!.rotation.x < -1.4)
  assert.ok(story.interact())
  stage('complete')
  assert.ok(story.interact())
  stage('letter')
  story.dismiss()
  stage('complete')
  start()
  pose()
  assert.equal(story.chapter, 1)
  assert.equal(story.slide, 0)
  assert.equal(story.lid, 0)
  assert.equal(life.elder.waitForStory, false)
})
test('the box cannot be opened before the clue, from outside, in mid-air or on a bicycle', () => {
  start()
  const move = (z: number) => {
    const p = indoors(0, 0, z)
    sim.reset(p.x, p.z)
    for (let i = 0; i < 12; i++) sim.tick(0, 0, 0, false, false)
  }
  move(-1.2)
  story.stage = 'find'
  assert.equal(story.interact(), false)
  story.stage = 'return'
  move(-3.95)
  assert.equal(story.interact(), false)
  move(-1.2)
  sim.tick(0, 0, 0, false, true)
  assert.equal(story.interact(), false)
  move(-1.2)
  bike.mode = 'riding'
  assert.equal(story.interact(), false)
})

function saveFixture() {
  start()
  const sky = new Climate(),
    hunt = new TreasureHunt(sim, bike)
  updateSites(hunt)
  const slots = new Map<string, string>()
  const storage = {
    getItem: (k: string) => slots.get(k) ?? null,
    setItem: (k: string, v: string) => {
      slots.set(k, v)
    },
  }
  const saves = new Saves(sim, bike, story, hunt, life, rig, sky, storage)
  return { sky, hunt, saves, slots }
}
test('manual checkpoint survives autosaves, reload at the fork restores the rider and elder', () => {
  const { saves, sky } = saveFixture()
  assert.equal(saves.write('manual'), false)
  story.interact()
  tick(125)
  rig.orbit(30, 10)
  rig.zoom = 7
  sky.restore(20, 260, 'Rain')
  assert.ok(saves.write('manual'))
  const manual = saves.read('manual')!
  assert.equal(manual.story.stage, 'move')
  tick(103, 0, 1, openingYaw)
  walk(indoors(0.3, 0, 5.62))
  walk(indoors(1.91, 0, 6.68))
  tick(10)
  tick(15, 0, 0, 0, true)
  assert.equal(saves.ready, false)
  tick(40)
  tick(40, 0, 1)
  saves.autosave()
  const record = saves.read('auto')!
  assert.ok(record.bike.riding)
  start()
  saves.restore(record, updateSites)
  assert.equal(story.stage, 'ride')
  assert.ok(life.elder.waitForStory)
  assert.equal(bike.mode, 'riding')
  assert.equal(bike.speed, 0)
  assert.equal(bike.blend, 1)
  assert.deepEqual(sim.feet.toArray(), record.bike.position)
  tick(105, 0, 0, 0, true)
  assert.equal(bike.mode, 'parked')
  assert.deepEqual(saves.read('manual'), manual)
  saves.restore(manual, updateSites)
  tick(10)
  assert.ok(sim.feet.distanceTo(bedside) < 0.1)
  assert.equal(rig.zoom, 7)
  assert.equal(sky.current, 'Rain')
  assert.equal(sky.hour, 20)
  assert.ok(!life.elder.waitForStory)
})
test('chapter checkpoint preserves box, journal, map pin, villagers and open treasury collision', () => {
  const { hunt, saves } = saveFixture()
  const at = (x: number, z: number) => {
    sim.reset(x, z)
    tick(9)
  }
  const room = indoors(0, 0, -1.25)
  story.restore('return', false)
  at(room.x, room.z)
  assert.ok(story.interact())
  tick(61)
  assert.ok(story.interact())
  tick(20)
  assert.ok(saves.write('manual'))
  const box = saves.read('manual')!
  assert.equal(box.story.stage, 'box')
  story.reset()
  saves.restore(box, updateSites)
  assert.ok(story.slide === 1 && story.interact())
  tick(90)
  hunt.start()
  story.dismiss()
  at(0, -71)
  hunt.solve('compass', [3])
  at(-4.8, -68)
  hunt.inspect()
  at(71, -107.5)
  hunt.inspect()
  hunt.combine('lamp')
  at(52, -94)
  hunt.solve('reflect')
  hunt.solve('cipher', [1, 3, 0, 2])
  at(64, -67)
  hunt.solve('unlock')
  assert.ok(hunt.unlocked)
  life.elder.met = true
  hunt.pin = sites.chest.clone()
  saves.autosave()
  const unlock = saves.read('auto')!
  hunt.reset()
  start()
  saves.restore(unlock, updateSites)
  tick(5)
  assert.equal(hunt.gateLift, 1)
  assert.equal(hunt.entries[0].title, 'A hidden passage')
  assert.equal(hunt.pin?.distanceTo(sites.chest), 0)
  assert.equal(story.lid, 1)
  assert.ok(life.elder.met)
  walk(new Vector3(64, 0, -70.1))
  tick(10)
  assert.equal(hunt.inspect().item, 'east')
  hunt.combine('east')
  saves.autosave()
  const chart = saves.read('auto')!
  hunt.reset()
  saves.restore(chart, updateSites)
  assert.ok(hunt.finished && hunt.bag.has('coin') && hunt.chestLift === 1)
  assert.equal(saves.read('manual')?.story.stage, 'box')
})
test('damaged saves, unknown versions and unavailable storage leave the current game intact', () => {
  const { saves, hunt, sky, slots } = saveFixture()
  story.interact()
  tick(125)
  saves.autosave()
  const data = saves.read('auto')!
  assert.ok(data)
  for (const bad of [
    '{',
    null,
    '{}',
    JSON.stringify({ ...data, version: 2 }),
    JSON.stringify({ ...data, feet: [8, 0, -900] }),
    JSON.stringify({ ...data, hunt: { ...data.hunt, bag: ['key'] } }),
    JSON.stringify({ ...data, hunt: { ...data.hunt, entries: [{ title: '<img>', note: 'bad' }] } }),
  ])
    assert.equal(decode(bad), undefined)
  const blocked = new Saves(sim, bike, story, hunt, life, rig, sky, {
    getItem() {
      throw Error()
    },
    setItem() {
      throw Error()
    },
  })
  assert.equal(blocked.read('manual'), undefined)
  assert.equal(blocked.write('auto'), false)
  assert.match(blocked.error, /storage/i)
  assert.equal(slots.size, 1)
  assert.equal(story.stage, 'move')
})

test('portable files round-trip and migrate bare v1 checkpoints without changing manual saves', async () => {
  const { saves, sky, hunt } = saveFixture()
  story.interact()
  tick(125)
  assert.ok(saves.write('manual'))
  const before = saves.read('manual')!
  const legacy = await importSave(new Blob([JSON.stringify(before)]))
  assert.deepEqual(legacy, before)
  story.restore('complete', true)
  hunt.start()
  hunt.pin = sites.lotus.clone()
  sky.restore(18, 92, 'Mist')
  const file = new Blob([exportSave(saves.snapshot())])
  const imported = await importSave(file)
  assert.equal(imported.weather, 'Mist')
  assert.deepEqual(imported.pin, sites.lotus.toArray())
  assert.deepEqual(imported.hunt.bag, ['letter', 'fragment'])
  saves.restore(before, updateSites)
  assert.ok(saves.replaceAuto(imported))
  assert.deepEqual(saves.read('auto'), imported)
  assert.equal(saves.read('backup')?.story.stage, 'move')
  assert.deepEqual(saves.read('manual'), before)
})

test('portable saves reject wrong games, future formats, excessive size and unsafe journal text', async () => {
  const { saves, slots } = saveFixture()
  story.interact()
  tick(125)
  saves.autosave()
  const before = new Map(slots)
  const data = JSON.parse(exportSave(saves.snapshot()))
  for (const bad of [{ ...data, version: 3 }, { ...data, format: 'other' }, { version: 1 }, null]) {
    await assert.rejects(importSave(new Blob([JSON.stringify(bad)])))
  }
  data.checkpoint.hunt.entries.push({ title: '<img>', note: 'unsafe' })
  await assert.rejects(importSave(new Blob([JSON.stringify(data)])))
  await assert.rejects(importSave(new Blob([' '.repeat(131073)])), /128 KiB/)
  await assert.rejects(importSave(new Blob(['{'])))
  assert.deepEqual(slots, before)
})
