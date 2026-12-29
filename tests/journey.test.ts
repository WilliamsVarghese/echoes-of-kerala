import test from 'node:test'
import assert from 'node:assert/strict'
import { Journey, storySteps } from '../src/story/Journey.ts'
import { chapters } from '../src/story/chapters.ts'

test('a new journey has an empty purse and no tools, sequence breaks or previews', () => {
  const q = new Journey()
  assert.equal(q.trade.money, 0)
  assert.equal(q.trade.buy('bicycle'), false)
  assert.equal(q.trade.light, false)
  assert.equal(q.finish('assemble'), false)
  q.play(5)
  assert.equal(q.scene, undefined)
  assert.equal(new Set(chapters.map((s) => s.id)).size, chapters.length)
})

import { jobs } from '../src/story/VillageTrade.ts'
test('village work requires acceptance, collection and the right recipient, then pays once', () => {
  const t = new Journey().trade
  for (const j of jobs) {
    assert.equal(t.collect(j), false)
    assert.ok(t.accept(j))
    assert.equal(t.accept(j), false)
    assert.equal(t.deliver(j, j.deliver), false)
    assert.ok(t.collect(j))
    assert.equal(t.deliver(j, 'stranger'), false)
    assert.ok(t.deliver(j, j.deliver))
    assert.equal(t.deliver(j, j.deliver), false)
    assert.equal(t.accept(j), false)
  }
  assert.equal(t.money, 800)
  assert.ok(t.buy('bicycle'))
  assert.ok(!t.buy('bicycle'))
  assert.ok(t.buy('torch'))
  assert.equal(t.money, 0)
  assert.ok(!t.buy('food'))
})
test('walking through the first morning never requires a ride', () => {
  const q = new Journey()
  for (const id of ['room', 'leela', 'bag', 'journal', 'leave', 'village']) assert.ok(q.finish(id))
  assert.equal(q.current.id, 'elder')
  assert.equal(q.trade.money, 0)
  assert.ok(!q.trade.owns('bicycle'))
})

function before(id: string) {
  const q = new Journey()
  for (const s of chapters) {
    if (s.id === id) return q
    assert.ok(q.finish(s.id, s.lock?.answer))
    q.endScene()
  }
  throw Error(id)
}
test('chest needs the photograph and note, memory survives skip and replay', () => {
  const q = before('photo')
  assert.ok(!q.finish('chest', [2, 3, 7]))
  for (const id of ['photo', 'note', 'panel']) assert.ok(q.finish(id))
  assert.ok(!q.finish('chest', [2, 7, 3]))
  assert.ok(q.finish('chest', [2, 3, 7]))
  assert.ok(q.finish('first'))
  assert.equal(q.scene, 1)
  q.endScene()
  q.play(1)
  q.endScene()
  assert.equal(q.fragments, 1)
  assert.ok(!q.finish('first'))
})

test('temple rubbings precede the archive and failed attempts offer hints', () => {
  const q = before('discs')
  assert.ok(!q.finish('second'))
  assert.ok(!q.finish('discs', [3, 3, 3]))
  assert.ok(!q.finish('discs', [0, 0, 0]))
  assert.equal(q.attempts, 2)
  assert.ok(q.finish('discs', [0, 1, 2]))
  assert.ok(q.finish('second'))
  assert.equal(q.fragments, 2)
})

test('only the photograph chest requires a number combination across the ten chapters', () => {
  const codes = storySteps.filter((s) => s.lock?.marks.every((mark) => /^\d+$/.test(mark)))
  assert.deepEqual(
    codes.map((s) => s.id),
    ['chest'],
  )
})

test('the fishing riddle requires the register and rewards the float only once', () => {
  const q = before('ravi')
  assert.ok(!q.finish('sail'))
  for (const id of ['ravi', 'coir', 'resin', 'repair', 'sail', 'hut']) assert.ok(q.finish(id))
  assert.ok(!q.finish('compartment', [1]))
  assert.ok(q.finish('log'))
  assert.ok(!q.finish('compartment', [0]))
  assert.ok(!q.finish('compartment', [2]))
  assert.equal(q.current.lock?.marks[1], 'Float')
  assert.ok(q.finish('compartment', [1]))
  assert.ok(q.finish('letter'))
  assert.ok(q.finish('third'))
  q.endScene()
  assert.ok(!q.finish('third'))
  assert.equal(q.fragments, 3)
})

test('the last diary page unlocks the safe without a code, even after reloading', () => {
  const q = before('pageA')
  for (const id of ['pageA', 'pageB', 'pageC']) {
    assert.ok(!q.finish('safe'))
    assert.ok(q.finish(id))
  }
  const loaded = Journey.from(q.checkpoint())!
  assert.ok(loaded.finish('safe'))
  assert.ok(loaded.finish('fourth'))
  assert.equal(loaded.fragments, 4)
})

test('all six chapters can be finished on foot for zero rupees with five skippable memories', () => {
  const q = new Journey()
  const recalls = []
  for (const step of chapters) {
    if (step.id === 'light') q.trade.borrowed = true
    if (step.id === 'plates') {
      assert.ok(!q.press(1))
      assert.ok(q.press(2))
      assert.ok(!q.press(1))
      assert.equal(q.plate, 0)
      for (const plate of [2, 0, 1]) assert.ok(q.press(plate))
    } else assert.ok(q.finish(step.id, step.lock?.answer), step.id)
    if (typeof q.scene === 'number') recalls.push(q.scene)
    q.endScene()
  }
  assert.deepEqual(recalls, [1, 2, 3, 4, 5])
  assert.equal(q.fragments, 5)
  assert.ok(q.assembled && !q.complete)
  assert.equal(q.trade.money, 0)
  assert.deepEqual(q.trade.bought, [])
  assert.equal(q.chapter, 7)
  for (const j of jobs) assert.ok(q.trade.accept(j))
})
