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
      const mesh = asset.scene.getObjectByName('Costume')
      assert.ok(mesh instanceof SkinnedMesh && mesh.material instanceof MeshStandardMaterial)
      const { position, normal, uv, skinIndex, skinWeight } = mesh.geometry.attributes
      const positions = values(position),
        coords = values(uv),
        map = mesh.material.map
      const head = mesh.skeleton.bones.findIndex((b) => b.name === 'head')
      const spine = mesh.skeleton.bones.findIndex((b) => b.name === 'spine')
      const actor = new Avatar(asset)
      assert.equal(mesh.material.map, map)
      assert.deepEqual(values(position), positions)
      assert.deepEqual(values(uv), coords)
      const color = mesh.geometry.attributes.color
      const top: number[] = []
      let blended = 0,
        base = 0
      const normals = new Map<string, Vector3>()
      for (let i = 0; i < position.count; i++) {
        if (skinIndex.getX(i) === head) {
          assert.deepEqual([color.getX(i), color.getY(i), color.getZ(i)], [1, 1, 1])
          const n = new Vector3().fromBufferAttribute(normal, i)
          assert.ok(Math.abs(n.length() - 1) < 0.00001)
          const key = new Vector3()
            .fromBufferAttribute(position, i)
            .toArray()
            .map((x) => Math.round(x * 1e5))
            .join(',')
          if (normals.has(key)) assert.ok(n.distanceTo(normals.get(key)!) < 1e-5)
          normals.set(key, n)
        }
        if (skinIndex.getX(i) !== spine || skinIndex.getY(i) !== head) continue
        const follow = skinWeight.getY(i)
        assert.ok(Math.abs(follow + skinWeight.getX(i) - 1) < 0.00001)
        if (follow === 1) top.push(i)
        else if (follow === 0) base++
        else blended++
      }
      assert.ok(top.length && base && blended && normals.size > 1000)
      const origin = new Vector3()
      for (const [speed, grounded, cycle] of [
        [0, true, false],
        [2.85, true, false],
        [6, true, false],
        [0, false, false],
        [0, true, true],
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
