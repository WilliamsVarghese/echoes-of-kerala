import assert from 'node:assert/strict'
import test from 'node:test'
import { Color, InstancedMesh, Matrix4, Scene, Vector3 } from 'three'
import { fineGrass, meadowBlades } from '../src/world/meadow.ts'

test('meadow ribbons have anchored roots, tapered tips and a fixed triangle budget', () => {
  const patch = meadowBlades()
  const { position, color, normal } = patch.attributes
  assert.deepEqual(position.array, meadowBlades().attributes.position.array)
  assert.equal(patch.index!.count, 36 * 3 * 3)
  for (const a of [position, color, normal]) assert.ok(a.array.every(Number.isFinite))
  for (let i = 0; i < position.count; i += 5) {
    assert.ok(position.getY(i) < 0)
    assert.ok(position.getY(i + 4) > position.getY(i + 2))
    assert.ok(color.getY(i + 4) > color.getY(i))
  }
})

test('near grass follows visible anchors and switches off on Low', () => {
  const scene = new Scene()
  const update = fineGrass(scene, { value: 0 }, new Vector3())
  const patch = scene.children[0] as InstancedMesh
  const tile = new InstancedMesh(patch.geometry, patch.material, 4)
  for (const [i, x] of [1, 7, 9, 16].entries()) {
    tile.setMatrixAt(i, new Matrix4().makeTranslation(x, 0, 0))
    tile.setColorAt(i, new Color(0x809922))
  }
  tile.computeBoundingSphere()
  for (const [quality, count] of [
    [1.4, 1],
    [2, 2],
    [2.5, 3],
    [0.75, 0],
  ]) {
    update([tile], new Vector3(), quality)
    assert.equal(patch.count, count)
    if (count) {
      for (const attr of [patch.instanceColor!, patch.instanceMatrix]) {
        assert.deepEqual(attr.updateRanges, [{ start: 0, count: count * attr.itemSize }])
      }
    }
  }
  tile.count = 1
  update([tile], new Vector3(16, 0, 0), 2)
  assert.equal(patch.count, 0)
  tile.visible = false
  update([tile], new Vector3(), 2)
  assert.equal(patch.count, 0)
})
