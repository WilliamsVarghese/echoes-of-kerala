import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Climate } from '../src/world/Climate.ts'
import { roofMask, weather } from '../src/render/Weather.ts'
import { Scene, Vector3, LineSegments } from 'three'
import { ambience } from '../src/audio/Soundscape.ts'
import { edge, northEdge } from '../src/world/terrain.ts'
import { home } from '../src/world/regions/west.ts'

test('the 24-minute cycle gives 18 minutes to daylight and 6 to night', () => {
  const sky = new Climate()
  sky.restore(6)
  for (const hour of [12, 18, 0, 6]) {
    sky.tick(hour === 12 || hour === 18 ? 540 : 180, false)
    assert.equal(sky.hour, hour)
  }
  assert.equal(sky.elapsed, 1440)
  sky.restore(17.5)
  sky.tick(60, false)
  assert.equal(sky.hour, 18.5)
  sky.restore(5.5)
  sky.tick(60, false)
  assert.equal(sky.hour, 6.5)
  sky.tick(1440, false)
  assert.equal(sky.hour, 6.5)
})
test('clock wraps at midnight, holds the temple sunset and resumes after the lotus', () => {
  const sky = new Climate()
  sky.restore(23.5)
  sky.tick(30, false)
  assert.equal(sky.hour, 0.5)
  assert.equal(sky.daylight, 0)
  sky.tick(120, true)
  assert.ok(sky.twilight > 0.9 && sky.hour > 17 && sky.hour < 18)
  sky.tick(720, true)
  assert.ok(sky.hour < 18)
  sky.tick(130, false)
  assert.ok(sky.hour > 19 && sky.daylight === 0)
  sky.restore(12)
  assert.equal(sky.daylight, 1)
  assert.equal(sky.label, '12:00 · Clear')
})
test('automatic weather blends over time, overrides and restore preserve the chosen conditions', () => {
  const sky = new Climate()
  sky.tick(106, false)
  assert.equal(sky.current, 'Mist')
  sky.tick(210, false)
  assert.equal(sky.current, 'Rain')
  sky.mode = 'Clear'
  sky.tick(0.1, false)
  assert.ok(sky.rain > 0 && sky.rain < 1)
  sky.tick(12, false)
  assert.ok(sky.rain < 0.001)
  sky.restore(10, 39, 'Rain')
  assert.equal(sky.rain, 1)
  assert.equal(sky.label, '10:00 · Rain')
})
test('rain stays out of the house, cave and treasury, and scales with render quality', () => {
  const mask = roofMask()
  const value = (x: number, z: number) =>
    mask.image.data[(z + northEdge) * 2 * mask.image.width + (x + edge) * 2]
  for (const [x, z] of [
    [home.x, home.z],
    [52, -91],
    [64, -70],
  ])
    assert.equal(value(x, z), 255)
  assert.equal(value(0, -38), 0)
  const scene = new Scene(),
    sky = new Climate()
  const update = weather(scene, { value: 0 })
  const drops = scene.getObjectByName('Monsoon') as LineSegments
  sky.restore(12, 0, 'Rain')
  update(new Vector3(), sky, 2)
  const full = drops.geometry.drawRange.count
  assert.ok(drops.visible)
  update(new Vector3(), sky, 0.75)
  assert.ok(drops.geometry.drawRange.count < full)
  sky.restore(22, 0, 'Clear')
  update(new Vector3(), sky, 1.4)
  assert.equal(drops.visible, false)
  assert.equal(scene.getObjectByName('Fireflies')!.visible, true)
})
test('ambient water and village mixes follow geography', () => {
  assert.ok(ambience(0, -38).water > ambience(0, 60).water)
  assert.ok(ambience(71, -108).water > 0)
  assert.ok(ambience(0, -19).village > ambience(57, -80).village)
})
