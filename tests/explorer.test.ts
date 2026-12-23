import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import {
  type BufferAttribute,
  type InterleavedBufferAttribute,
  MeshStandardMaterial,
  SkinnedMesh,
  Vector3,
} from 'three'
import { Avatar } from '../src/player/Avatar.ts'
import { compressModel } from '../scripts/compress.ts'
import { actorLoader } from './actorLoader.ts'

const source = await readFile(new URL('../public/assets/characters/arjun.glb', import.meta.url))

// Some GLB attributes share interleaved storage. Compare just the selected channels.
function values(a: BufferAttribute | InterleavedBufferAttribute) {
  return Float32Array.from({ length: a.count * a.itemSize }, (_, i) =>
    a.getComponent(Math.floor(i / a.itemSize), i % a.itemSize),
  )
}

for (const packed of [false, true]) {
  test(
    (packed ? 'Meshopt' : 'Source') +
      ' explorer preserves face data and keeps the upper neck on the head',
    async () => {
      const bytes = packed ? await compressModel(source) : source
      const asset = await actorLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
      const mesh = asset.scene.getObjectByName('ArjunHead')
      assert.ok(mesh instanceof SkinnedMesh && mesh.material instanceof MeshStandardMaterial)
      const { position, normal, uv, skinIndex, skinWeight } = mesh.geometry.attributes
      const positions = values(position),
        coords = values(uv),
        shading = values(normal),
        map = mesh.material.map
      const head = mesh.skeleton.bones.findIndex((b) => b.name === 'head')
      const spine = mesh.skeleton.bones.findIndex((b) => b.name === 'spine')
      assert.equal(asset.parser.json.asset.extras.title, 'Indian Teenager')
      assert.match(asset.parser.json.asset.extras.author, /Pixel_Monster/)
      assert.match(asset.parser.json.asset.extras.license, /CC-BY-4.0/)
      const actor = new Avatar(asset)
      assert.equal(mesh.material.map, map)
      assert.deepEqual(values(position), positions)
      assert.deepEqual(values(uv), coords)
      assert.deepEqual(values(normal), shading)
      assert.ok(mesh.material.normalMap && !mesh.geometry.hasAttribute('color'))
      const hair = asset.scene.getObjectByName('ArjunHair')
      assert.ok(hair instanceof SkinnedMesh && hair.material instanceof MeshStandardMaterial)
      assert.ok(hair.material.map && hair.material.alphaTest > 0 && !hair.material.transparent)
      assert.equal(hair.skeleton.bones[head], mesh.skeleton.bones[head])
      const groom = hair.geometry.attributes
      assert.ok(groom.position.count < 65536)
      let crown = false,
        beard = false
      for (let i = 0; i < groom.position.count; i++) {
        assert.equal(groom.skinIndex.getX(i), head)
        assert.equal(groom.skinWeight.getX(i), 1)
        const x = Math.abs(groom.position.getX(i))
        const y = groom.position.getY(i)
        const z = groom.position.getZ(i)
        if (y > 1.75) crown = true
        if (y < 1.53 && z < -0.1) beard = true
        assert.ok(x > 0.054 || z > -0.09 || y < 1.58 || y > 1.64, 'keep the eyes and nose clear')
      }
      assert.ok(crown && beard)
      const arms = asset.scene.getObjectByName('ArjunArms')
      assert.ok(arms instanceof SkinnedMesh)
      assert.equal(arms.morphTargetDictionary?.Grip, 0)
      const grip = arms.geometry.morphAttributes.position[0]
      const hand = arms.geometry.attributes.position
      const changed = [0, 0]
      for (let i = 0; i < hand.count; i++) {
        const d = new Vector3().fromBufferAttribute(grip, i).length()
        assert.ok(Number.isFinite(d))
        if (hand.getY(i) > 0.91) assert.equal(d, 0)
        if (d > 0.01) changed[Number(hand.getX(i) > 0)]++
      }
      assert.ok(
        changed.every((count) => count > 100),
        'both hands close on the bars',
      )
      for (const name of ['ArjunEyeL', 'ArjunEyeR', 'ArjunLashes', 'ArjunArms', 'Costume']) {
        const part = asset.scene.getObjectByName(name)
        assert.ok(part instanceof SkinnedMesh)
        assert.equal(part.skeleton.bones[head], mesh.skeleton.bones[head])
      }
      const top: number[] = []
      let blended = 0,
        base = 0
      assert.equal(position.count, 7197)
      for (let i = 0; i < position.count; i++) {
        const n = new Vector3().fromBufferAttribute(normal, i)
        assert.ok(Math.abs(n.length() - 1) < 0.001)
        assert.equal(skinIndex.getX(i), spine)
        assert.equal(skinIndex.getY(i), head)
        const follow = skinWeight.getY(i)
        assert.ok(Math.abs(follow + skinWeight.getX(i) - 1) < 0.00001)
        if (follow === 1) top.push(i)
        else if (follow === 0) base++
        else blended++
      }
      assert.ok(top.length > 6000 && base && blended)
      const origin = new Vector3()
      for (const [speed, grounded, cycle] of [
        [0, true, false],
        [2.85, true, false],
        [6, true, false],
        [0, false, false],
        [0, true, true],
        [0, true, false],
      ] as const) {
        for (let k = 0; k < 24; k++) {
          actor.update(
            origin,
            0,
            speed,
            grounded,
            1 / 60,
            1,
            cycle
              ? { blend: 1, pitch: 0, steer: 0.49, lean: 0.14, speed: 8, crank: k / 4, side: 1 }
              : undefined,
          )
        }
        assert.equal(arms.morphTargetInfluences?.[0], cycle ? 1 : 0)
        actor.root.updateMatrixWorld(true)
        mesh.skeleton.update()
        const joint = mesh.skeleton.bones[head]
        for (const i of top) {
          const rest = new Vector3().fromBufferAttribute(position, i)
          const expected = rest
            .clone()
            .applyMatrix4(mesh.skeleton.boneInverses[head])
            .applyMatrix4(joint.matrixWorld)
          const actual = mesh.applyBoneTransform(i, rest).applyMatrix4(mesh.matrixWorld)
          assert.ok(actual.distanceTo(expected) < 1e-5)
        }
      }
    },
  )
}
test('a different model keeps its own shading and opacity through camera fades', async () => {
  const asset = await actorLoader().parseAsync(Uint8Array.from(source).buffer, '')
  const mesh = asset.scene.getObjectByName('Costume')
  assert.ok(mesh instanceof SkinnedMesh)
  delete mesh.userData.design
  const weights = values(mesh.geometry.attributes.skinWeight)
  const hair = new MeshStandardMaterial({ transparent: true, opacity: 0.7 })
  mesh.material = [mesh.material, hair]
  const actor = new Avatar(asset)
  assert.equal(mesh.geometry.hasAttribute('color'), false)
  assert.deepEqual(values(mesh.geometry.attributes.skinWeight), weights)
  for (const visibility of [0.5, 1]) {
    actor.update(new Vector3(), 0, 0, true, 1 / 60, visibility)
    assert.equal(hair.transparent, true)
    assert.equal(hair.opacity, 0.7 * visibility)
  }
})
