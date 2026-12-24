import test from 'node:test'
import assert from 'node:assert/strict'
import { Journey, storySteps } from '../src/story/Journey.ts'
import { chapters } from '../src/story/chapters.ts'
import { devanAt, meeraAt, endings } from '../src/story/kingdom.ts'
function arrive(id: string) {
  const q = new Journey()
  q.trade.borrowed = true
  q.plate = 3
  for (const s of storySteps) {
    if (s.id === id) return q
    q.done.add(s.id)
    if (s.id === 'reflection') q.mirrors = 6
    if (s.id === 'pillars') q.pillars = 3
  }
  throw Error(id)
}
test('All ten chapters can resume on every objective without a job or purchase', () => {
  assert.equal(new Set(storySteps.map((s) => s.id)).size, storySteps.length)
  let q = new Journey()
  for (const step of storySteps) {
    assert.equal(q.current.id, step.id)
    if (step.id === 'light') q.trade.borrowed = true
    if (step.id === 'plates') for (const n of [2, 0, 1]) assert.ok(q.press(n))
    else if (step.id === 'reflection') for (const n of [1, 2]) assert.ok(q.activate(n))
    else if (step.id === 'pillars') for (const n of [1, 2, 0]) assert.ok(q.activate(n))
    else assert.ok(q.finish(step.id, step.id === 'legacy' ? [0] : step.lock?.answer), step.id)
    q.endScene()
    q = Journey.from(JSON.parse(JSON.stringify(q.checkpoint())))!
    assert.ok(q, step.id)
  }
  assert.ok(q.complete)
  assert.equal(q.memoryCount, 7)
  assert.equal(q.trade.money, 0)
  assert.ok(!q.trade.owns('bicycle'))
})
test('Every treasury discovery, family recording and reunion is required before a permanent choice', () => {
  let q = arrive('vaultDoor')
  assert.ok(!q.finish('reunion'))
  for (const id of ['vaultDoor', 'coins', 'ornaments', 'manuscripts', 'sculpture', 'evidence'])
    assert.ok(q.finish(id))
  assert.ok(!q.finish('secretDoor', [1, 1, 1, 1]))
  assert.ok(q.finish('secretDoor', [2, 3, 0, 1]))
  assert.ok(q.finish('hiddenRoom'))
  assert.ok(q.finish('lastTape'))
  assert.ok(devanAt(q))
  assert.ok(q.finish('confront'))
  assert.ok(!devanAt(q))
  assert.equal(meeraAt(q).z, -71)
  assert.ok(q.finish('refuge'))
  assert.ok(!q.finish('legacy', [0]))
  assert.ok(q.finish('reunion'))
  const save = q.checkpoint()
  assert.ok(!Journey.from({ ...save, choice: 1 }))
  assert.ok(!q.finish('legacy', [3]))
  assert.ok(!q.finish('legacy'))
  assert.equal(new Set(endings.map((e) => e.line[0])).size, 3)
  for (const choice of [0, 1, 2]) {
    q = Journey.from(save)!
    assert.ok(q.finish('legacy', [choice]))
    const loaded = Journey.from(q.checkpoint())!
    assert.ok(loaded.complete)
    assert.equal(loaded.choice, choice)
    assert.equal(loaded.current.id, 'end')
    assert.ok(!loaded.trade.owns('bicycle'))
    assert.ok(!loaded.finish('legacy', [1]))
    assert.ok(!Journey.from({ ...loaded.checkpoint(), choice: undefined }))
  }
})
test('Chapter 9 stages the pursuit, requires both clues and survives reload during the ambush', () => {
  const q = arrive('camp')
  assert.equal(q.chapter, 9)
  assert.equal(meeraAt(q).x, 56)
  for (const id of ['camp', 'diary', 'invoice', 'warning']) assert.ok(q.finish(id))
  assert.ok(devanAt(q))
  assert.ok(!q.finish('case', [1, 2, 0]))
  for (const id of ['trailOne', 'trailTwo', 'hideout']) assert.ok(q.finish(id))
  assert.ok(!q.finish('case', [0, 1, 2]))
  assert.ok(q.finish('case', [1, 2, 0]))
  assert.ok(q.finish('tape'))
  const r = Journey.from(q.checkpoint())!
  assert.ok(devanAt(r))
  assert.ok(!r.finish('escape'))
  assert.ok(r.finish('ambush'))
  assert.ok(r.finish('escape'))
  assert.ok(!devanAt(r))
  assert.ok(r.finish('entrance'))
  assert.equal(r.chapter, 10)
})
test('Chapter 7 accepts old joined maps, requires the research and keeps all five fragments', () => {
  const q = arrive('studyMap')
  assert.equal(q.done.size, chapters.length)
  assert.equal(Journey.from({ ...q.checkpoint(), chapter: 6 })?.current.id, 'studyMap')
  assert.equal(q.chapter, 7)
  assert.equal(q.finish('waterGate', [1, 2, 3]), false)
  for (const id of ['studyMap', 'forestFork', 'friend', 'settlement', 'well', 'canal', 'tide'])
    assert.ok(q.finish(id), id)
  assert.ok(!q.finish('waterGate', [1, 1, 1]))
  assert.ok(q.finish('waterGate', [1, 2, 3]))
  assert.ok(q.finish('emblem'))
  assert.equal(q.fragments, 5)
  assert.equal(q.scene, 6)
  q.endScene()
  q.play(6)
  assert.equal(q.scene, 6)
  assert.equal(q.trade.money, 0)
})
test('Chapter 8 persists mirror angles and pillar sequence, rejects skips and unlocks the register', () => {
  const q = arrive('gallery')
  assert.ok(q.finish('gallery'))
  assert.ok(!q.finish('reflection'))
  assert.ok(!q.activate(0))
  assert.ok(q.activate(0))
  assert.ok(q.activate(1))
  const loaded = Journey.from(q.checkpoint())!
  assert.ok(loaded.activate(2))
  assert.equal(loaded.current.id, 'pillars')
  assert.ok(loaded.activate(1))
  assert.ok(!loaded.activate(0))
  assert.equal(loaded.pillars, 0)
  for (const i of [1, 2, 0]) assert.ok(loaded.activate(i))
  assert.ok(!loaded.finish('royalKey', [0, 1, 2]))
  assert.ok(loaded.finish('royalKey', [1, 2, 0]))
  for (const id of ['royalDoor', 'charter', 'records']) assert.ok(loaded.finish(id))
  assert.equal(loaded.scene, 7)
  assert.ok(!Journey.from({ ...loaded.checkpoint(), pillars: 1 }))
})
