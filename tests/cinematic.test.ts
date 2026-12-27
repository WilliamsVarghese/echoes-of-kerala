import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3, RepeatWrapping, RGFormat, NoColorSpace } from 'three'
import { graphics, defaults } from '../src/render/graphics.ts'
import { bakedRipples, waveNormals } from '../src/render/ripples.ts'
import { readFileSync } from 'node:fs'
import { Avatar } from '../src/player/Avatar.ts'
import { microSurface } from '../src/render/microSurface.ts'

test('ground and plaster share repeatable linear normal, roughness and grain data', () => {
  const a = microSurface()
  const b = microSurface()
  assert.equal(a.colorSpace, NoColorSpace)
  assert.equal(a.wrapS, RepeatWrapping)
  assert.equal(a.wrapT, RepeatWrapping)
  assert.ok(a.generateMipmaps)
  const bytes = a.image.data as Uint8Array
  assert.deepEqual(bytes, b.image.data)
  assert.equal(bytes.length, 128 * 128 * 4)
  for (let channel = 0; channel < 4; channel++) {
    const values = bytes.filter((_, i) => i % 4 === channel)
    const mean = values.reduce((sum, v) => sum + v, 0) / values.length
    assert.ok(Math.max(...values) - Math.min(...values) > 48)
    if (channel < 2) assert.ok(Math.abs(mean - 127.5) < 1)
    if (channel === 2) assert.ok(mean > 150 && mean < 225)
  }
  a.dispose()
  b.dispose()
})

test('presets scale shadows and reserve screen space occlusion for high and ultra', () => {
  const tiers = [0.75, 1.4, 2, 2.5].map((q) => graphics(q))
  assert.deepEqual(
    tiers.map((t) => t.shadows),
    [0, 1280, 2048, 3072],
  )
  assert.deepEqual(
    tiers.map((t) => t.ao),
    [false, false, true, true],
  )
  assert.deepEqual(
    tiers.map((t) => t.fog),
    [false, false, true, true],
  )
  assert.deepEqual(
    tiers.map((t) => t.bloom),
    [false, false, false, true],
  )
  assert.deepEqual(
    tiers.map((t) => t.textureSize),
    [256, 512, 512, 512],
  )
})
test('custom graphics switches accept explicit zero and do not alter presets', () => {
  const controls = {
    ...defaults,
    antialias: 0,
    shadows: 0,
    occlusion: 0,
    vegetation: 0.75,
    textures: 256,
    resolution: 0.65,
  }
  assert.deepEqual(graphics(2, controls), {
    aa: false,
    ao: false,
    bloom: false,
    fog: true,
    resolution: 0.65,
    shadows: 0,
    textureSize: 256,
    vegetation: 0.75,
  })
  assert.ok(graphics(2).aa && graphics(2).ao)
  assert.equal(graphics(2.5, { ...defaults, fog: 0 }).fog, false)
  assert.equal(graphics(1.4, { ...defaults, bloom: 1 }).bloom, true)
  assert.ok(graphics(0.75, { ...defaults, occlusion: 1 }).ao)
})
test('Colab water tile has balanced linear slopes and rejects truncated data', () => {
  const bytes = readFileSync('public/assets/surfaces/kerala-water-305.rg')
  const tile = bakedRipples(Uint8Array.from(bytes).buffer)
  assert.equal(tile.image.width, 256)
  assert.equal(tile.format, RGFormat)
  for (const channel of [0, 1]) {
    const values = bytes.filter((_, i) => i % 2 === channel)
    assert.ok(Math.abs(values.reduce((a, b) => a + b, 0) / values.length - 127.5) < 2)
    assert.ok(new Set(values).size > 180)
  }
  assert.throws(() => bakedRipples(new ArrayBuffer(12)))
})
test('reproducible wave slopes use two linear mipmapped channels', () => {
  const texture = waveNormals()
  assert.equal(texture.format, RGFormat)
  assert.equal(texture.colorSpace, NoColorSpace)
  assert.equal(texture.wrapS, RepeatWrapping)
  assert.equal(texture.wrapT, RepeatWrapping)
  assert.ok(texture.generateMipmaps)
  const samples = texture.image.data as Uint8Array
  assert.equal(samples.length, texture.image.width * texture.image.height * 2)
  assert.deepEqual(samples, waveNormals().image.data)
  assert.ok(new Set(samples).size > 128)
})
test('inspection reach blends back to the idle pose without moving Arjun', () => {
  const actor = new Avatar(),
    idle = new Avatar(),
    pos = new Vector3(1, 2, 3)
  actor.inspect()
  const arm = (a: Avatar) => a.root.getObjectByName('armR')!.rotation.x
  for (let i = 0; i < 60; i++) {
    for (const a of [actor, idle]) a.update(pos, 0, 0, true, 1 / 60, 1)
    if (i === 20) assert.ok(arm(actor) - arm(idle) > 0.8)
  }
  assert.ok(Math.abs(arm(actor) - arm(idle)) < 0.001)
  assert.deepEqual(actor.root.position, idle.root.position)
})
