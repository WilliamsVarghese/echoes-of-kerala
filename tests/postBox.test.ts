import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Box3, MeshStandardMaterial } from 'three'
import { fitPostBox } from '../src/world/regions/postBox.ts'
import { groundHeight } from '../src/world/terrain.ts'
import { actorLoader } from './actorLoader.ts'

test('market post box keeps all eight parts as a single grounded PBR prop', async () => {
  const file = await readFile('public/assets/props/indian-post-box.glb')
  const glb = await actorLoader().parseAsync(Uint8Array.from(file).buffer, '')
  const box = fitPostBox(glb.scene)
  const bounds = new Box3().setFromObject(box, true)
  assert.ok(Math.abs(bounds.max.y - bounds.min.y - 1.32) < 0.001)
  assert.ok(Math.abs(bounds.min.y - groundHeight(box.position.x, box.position.z)) < 0.012)
  assert.ok(box.castShadow && box.receiveShadow)
  assert.ok(box.material instanceof MeshStandardMaterial)
  assert.ok(box.material.map && box.material.normalMap && box.material.roughnessMap)
  assert.equal(box.geometry.index!.count / 3, 1190)
  assert.match(glb.asset.extras.license, /CC-BY-4.0/)
  assert.ok(file.length < 1024 ** 2)
})
