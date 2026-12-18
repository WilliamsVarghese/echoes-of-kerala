import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Mesh, Texture, NoColorSpace, SRGBColorSpace } from 'three'
import { compressModel } from '../scripts/compress.ts'
import { modelLoader } from '../src/assets/models.ts'
import { surfaceMaterial } from '../src/assets/materials.ts'
import { Avatar } from '../src/player/Avatar.ts'

test('offline Meshopt output loads in the game with the character hierarchy and clips intact', async () => {
  const source = await readFile(new URL('../public/assets/characters/arjun.glb', import.meta.url))
  const packed = await compressModel(source)
  const loader = modelLoader()
  const original = await loader.parseAsync(Uint8Array.from(source).buffer, '')
  const asset = await loader.parseAsync(Uint8Array.from(packed).buffer, '')
  assert.ok(asset.parser.json.extensionsRequired.includes('EXT_meshopt_compression'))
  assert.deepEqual(
    asset.animations.map((a) => [a.name, a.duration, a.tracks.length]),
    original.animations.map((a) => [a.name, a.duration, a.tracks.length]),
  )
  function meshCounts(root: typeof asset.scene) {
    const counts: number[] = []
    root.traverse((obj) => {
      if (obj instanceof Mesh) counts.push(obj.geometry.attributes.position.count)
    })
    return counts
  }
  assert.deepEqual(meshCounts(asset.scene), meshCounts(original.scene))
  assert.ok(new Avatar(asset).root.getObjectByName('footR'))
  await assert.rejects(compressModel(packed), /original uncompressed/)
})
test('base colour uses sRGB and packed material maps stay linear', () => {
  const baseColor = new Texture(),
    normal = new Texture(),
    orm = new Texture()
  const material = surfaceMaterial({ baseColor, normal, roughness: orm, metalness: orm, occlusion: orm })
  assert.equal(material.map?.colorSpace, SRGBColorSpace)
  assert.equal(material.normalMap?.colorSpace, NoColorSpace)
  assert.equal(material.aoMap?.colorSpace, NoColorSpace)
  assert.equal(material.metalnessMap, orm)
  assert.equal(material.roughnessMap, orm)
  assert.equal(material.metalness, 1)
})
