import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import RAPIER from '@dimforge/rapier3d-compat'
import { Scene, Vector3 } from 'three'
import { Simulation, step } from '../src/physics/Simulation.ts'
import { Bicycle } from '../src/vehicles/Bicycle.ts'
import { village } from '../src/world/village.ts'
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
const box = village(scene, sim)
waterside(scene, sim, clock)
landmarks(scene, sim, clock)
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
