import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { Box3, BoxGeometry, Group, Mesh, MeshStandardMaterial, SkinnedMesh, Vector3 } from 'three'
import { modelLoader, propParts } from '../src/assets/models.ts'
import { residents } from '../src/life/residents.ts'
import { Avatar } from '../src/player/Avatar.ts'
import { contact, contactMap } from '../src/render/occlusion.ts'
import { palm } from '../src/world/foliage.ts'

test('all 13 locally shipped actors contain weighted skins and the expected controls', async () => {
  for (const name of ['arjun', ...residents.map((p) => p.name)]) {
    const bytes = await readFile(
      new URL('../public/assets/characters/' + name + '.glb', import.meta.url),
    )
    const asset = await modelLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
    const mesh = asset.scene.getObjectByName('Costume')
    assert.ok(mesh instanceof SkinnedMesh, name)
    assert.equal(mesh.skeleton.bones.length, name === 'arjun' ? 13 : 11)
    for (const part of ['head', 'pelvis', 'kneeL', 'kneeR', 'elbowL', 'elbowR'])
      assert.ok(mesh.skeleton.getBoneByName(part), name + ' ' + part)
    const weights = mesh.geometry.attributes.skinWeight
    let blends = 0
    for (let i = 0; i < weights.count; i++) {
      const second = weights.getY(i)
      assert.ok(Math.abs(weights.getX(i) + second - 1) < 0.005)
      if (second > 0.01) blends++
    }
    assert.ok(blends > 10, name)
    if (name !== 'arjun')
      assert.ok(asset.parser.json.extensionsRequired.includes('EXT_meshopt_compression'))
  }
})
test('static GLB parts retain their materials and relative transforms after fitting', () => {
  const root = new Group(),
    holder = new Group()
  root.position.set(8, 3, 7)
  holder.scale.setScalar(2)
  root.add(holder)
  const a = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial())
  const b = a.clone()
  b.position.set(0, 1, 0)
  holder.add(a, b)
  const parts = propParts(root, 1)
  assert.equal(parts.length, 2)
  assert.equal(parts[1].material, b.material)
  const bounds = parts.map((p) => new Box3().setFromObject(p))
  assert.equal(bounds[0].min.y, 0)
  assert.equal(bounds[0].max.y, bounds[1].min.y)
  assert.equal(bounds[1].max.y, 1)
  assert.equal(b.position.y, 1)
})
test('stance foot stays planted during steady straight walking and running', () => {
  for (const speed of [3, 6]) {
    // Start each trial on the same heel strike.
    const actor = new Avatar(),
      pos = new Vector3(),
      foot = actor.root.getObjectByName('footL')!
    const cycle = speed === 3 ? 1.81 : 2.75
    const dt = cycle / speed / 100
    const samples: Vector3[] = []
    for (let i = 0; i < (speed === 3 ? 237 : 225); i++) {
      pos.z -= speed * dt
      actor.update(pos, 0, speed, true, dt, 1)
      if (i >= 202) samples.push(foot.getWorldPosition(new Vector3()))
    }
    const travel = samples.map((p) => p.distanceTo(samples[0]))
    assert.ok(Math.max(...travel) < 0.012, 'stance drift ' + Math.max(...travel))
    for (const p of samples) assert.ok(Math.abs(p.y - 0.077) < 0.01)
  }
})
test('contact falloff and the three palm detail levels are bounded', () => {
  const index = 768 * 1024 + 512
  contact(0, 0, 1, 1, 0.7)
  assert.ok(contactMap.image.data[index] < contactMap.image.data[index + 3])
  assert.ok(palm(true, true).attributes.position.count < palm(true).attributes.position.count)
  assert.ok(palm(true).attributes.position.count < palm().attributes.position.count)
})
