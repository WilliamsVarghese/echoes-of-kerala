import { modelLoader } from '../src/assets/models.ts'
import { NodeIO } from '@gltf-transform/core'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Mesh, Texture, NoColorSpace, SRGBColorSpace } from 'three'
import { compressModel } from '../scripts/compress.ts'
import { faceAngle, faceU } from '../scripts/explorer.ts'
import { actorLoader } from './actorLoader.ts'
import { surfaceMaterial } from '../src/assets/materials.ts'
import { Avatar } from '../src/player/Avatar.ts'
import { modelCredits } from '../src/ui/credits.ts'
import { existsSync } from 'node:fs'

test('in-game Sketchfab credits match the embedded titles, authors, sources and licences', async () => {
  const io = new NodeIO()
  const files = [
    'characters/arjun',
    'characters/Meera',
    'characters/Neighbours',
    'characters/Dhoti',
    'props/arjun-home',
    'props/indian-post-box',
    'characters/Elder',
    'props/lotus-pillar',
    'props/lotus-relief',
    'props/boat',
    'props/cave',
    'props/ridge',
  ]
  const sources = new Set(modelCredits.map((c) => 'https://sketchfab.com/3d-models/' + c.model))
  assert.equal(sources.size, files.length + 1)
  for (const file of files) {
    const { json } = await io.binaryToJSON(await readFile('public/assets/' + file + '.glb'))
    const data = json.asset.extras as Record<string, string>
    assert.ok(sources.delete(data.source), file)
    const credit = modelCredits.find((c) => c.title === data.title)
    assert.ok(credit, file)
    assert.equal(data.source, 'https://sketchfab.com/3d-models/' + credit.model)
    assert.ok(data.license.startsWith((credit.license ?? 'CC-BY-4.0') + ' '))
    const author =
      file === 'characters/arjun'
        ? 'Pixel_Monster'
        : file === 'props/lotus-pillar'
          ? 'Rushat Saiyush J Narayan'
          : credit.creator
    assert.equal(
      data.author,
      author + ' (https://sketchfab.com/' + (credit.profile ?? credit.creator) + ')',
    )
    assert.ok(credit.changes.length > 0)
    if (file === 'characters/arjun') {
      assert.equal(credit.creator, 'Nodeaxis Interactive')
      assert.match(credit.changes, /Pixel_Monster/)
    }
  }
  const privateCredit = modelCredits.find((c) => c.license === 'SKETCHFAB Standard')!
  assert.deepEqual([...sources], ['https://sketchfab.com/3d-models/' + privateCredit.model])
  assert.match(privateCredit.changes, /Pixel_Monster/)
  assert.ok(!existsSync('public/assets/characters/indian_woman_in_saree.glb'))
})

test('face texture projection stays centered and invertible through both profiles', () => {
  assert.equal(faceU(0), 0.5)
  let last = -1
  for (let i = 0; i <= 192; i++) {
    const a = (i / 96 - 1) * Math.PI
    const u = faceU(a)
    assert.ok(u > last && u >= 0 && u <= 1)
    assert.ok(Math.abs(faceAngle(u) - a) < 1e-7)
    last = u
  }
})

test('offline Meshopt output loads in the game with the character hierarchy and clips intact', async () => {
  const source = await readFile(new URL('../public/assets/characters/arjun.glb', import.meta.url))
  const doc = await new NodeIO().readBinary(source)
  const primitive = doc.getRoot().listMeshes()[0].listPrimitives()[0]
  const atlas = primitive.getMaterial()?.getBaseColorTexture()
  assert.equal(atlas?.getMimeType(), 'image/jpeg')
  assert.deepEqual(atlas?.getSize(), [1024, 1024])
  assert.equal(
    primitive.getAttribute('TEXCOORD_0')?.getCount(),
    primitive.getAttribute('POSITION')?.getCount(),
  )
  const packed = await compressModel(source)
  const loader = actorLoader()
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
test('the shipped nilavilakku decodes into two instanced PBR parts', async () => {
  const source = await readFile(new URL('../public/assets/props/nilavilakku.glb', import.meta.url))
  const asset = await modelLoader().parseAsync(Uint8Array.from(source).buffer, '')
  assert.ok(asset.parser.json.extensionsRequired.includes('EXT_meshopt_compression'))
  const brass = asset.scene.getObjectByName('TurnedBrass')
  const lights = asset.scene.getObjectByName('Wicks')
  assert.ok(brass instanceof Mesh && brass.material.isMeshStandardMaterial)
  assert.ok(brass.material.metalness > 0.5 && brass.material.roughness < 0.4)
  assert.ok(lights instanceof Mesh && lights.material.emissive.r > 0)
})
