import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Box3, MeshStandardMaterial, Raycaster, Vector3 } from 'three'
import { actorLoader } from './actorLoader.ts'
import { landmarkMesh, moorings } from '../src/world/regions/landmarkArt.ts'
import { ridge, fallsPath } from '../src/world/regions/uplandsPlan.ts'
import { height } from '../src/world/terrain.ts'
import { cave, waterLevel } from '../src/world/plan.ts'
import { plates } from '../src/story/chapters.ts'

async function asset(name: string) {
  const bytes = await readFile('public/assets/props/' + name + '.glb')
  const glb = await actorLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
  const part = landmarkMesh(glb.scene)
  assert.ok(glb.parser.json.extensionsRequired.includes('EXT_meshopt_compression'))
  assert.ok(part.material instanceof MeshStandardMaterial && part.material.map)
  return part
}

test('rowboat sits across the waterline at all three moorings and keeps the paddle', async () => {
  const boat = await asset('boat')
  const bounds = new Box3().setFromObject(boat)
  assert.ok(bounds.min.y < -0.2 && bounds.max.y > 0.7)
  assert.ok(bounds.max.x > 1.4 && bounds.min.x > -1)
  assert.ok(Math.abs(bounds.max.z - bounds.min.z - 6) < 0.05)
  assert.equal(moorings.length, 3)
  for (const [x, z, yaw] of moorings) {
    for (const t of [-2, 0, 2])
      assert.ok(height(x + t * Math.sin(yaw), z + t * Math.cos(yaw)) < waterLevel - 0.28)
  }
})

test('Stone Hollow mesh clears the walk, three plates, lantern and rear tablet', async () => {
  const shell = await asset('cave')
  assert.ok(shell.material.normalMap && shell.material.aoMap && shell.material.roughnessMap)
  shell.position.set(cave[0], height(cave[0], cave[1] + 1), cave[1])
  shell.updateMatrixWorld(true)
  const ray = new Raycaster()
  function clear(x: number, z: number, minimum = 2.1) {
    ray.set(new Vector3(x, height(x, z), z), new Vector3(0, 1, 0))
    assert.ok((ray.intersectObject(shell)[0]?.distance ?? 0) > minimum, 'headroom at ' + x + ',' + z)
  }
  clear(52, -80, 6.5)
  clear(48.9, -80)
  clear(54.8, -80)
  clear(47.2, -91)
  clear(55.3, -91)
  for (let z = -78; z >= -94.75; z -= 0.5) clear(52, z)
  for (const p of plates) for (const dx of [-0.48, 0.48]) clear(p.x + dx, p.z)
  ray.set(new Vector3(52, height(52, -93) + 1.45, -93), new Vector3(0, 0, -1))
  assert.ok(ray.intersectObject(shell)[0].distance > 2.1)
})

test('mountain masonry meets the ledge and stays clear of the waterfall trail', async () => {
  const ruin = await asset('ridge')
  ruin.position.set(ridge[0], height(ridge[0], ridge[1] + 2) - 0.5, ridge[1])
  const box = new Box3().setFromObject(ruin)
  assert.ok(box.min.y < height(...ridge) && box.max.y > height(...ridge) + 4)
  assert.ok(height(ridge[0], ridge[1] - 4) > box.max.y, 'mountain rises behind the roof')
  for (const side of [-1, 1]) {
    const x = ridge[0] + side * 8
    assert.ok(height(x, ridge[1] + side) > ruin.position.y + 4, 'hillside wraps the broken wing')
  }
  for (const [x, z] of fallsPath) assert.ok(box.distanceToPoint(new Vector3(x, height(x, z), z)) > 8)
})
