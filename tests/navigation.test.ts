import assert from 'node:assert/strict'
import test from 'node:test'
import { recastInput } from '../src/navigation/recastInput.ts'
import { vertices, triangles } from '../src/world/terrain.ts'
import { crossings, deck, pond, waterLevel, openWater } from '../src/world/plan.ts'
test('navigation inputs can be transferred independently and omit submerged terrain', () => {
  const { positions, indices } = recastInput()
  assert.notEqual(positions.buffer, vertices.buffer)
  assert.notEqual(indices.buffer, triangles.buffer)
  assert.ok(indices.length < triangles.length && indices.length % 3 === 0)
  for (let k = 0; k < indices.length; k += 3) {
    const a = indices[k] * 3,
      b = indices[k + 1] * 3,
      c = indices[k + 2] * 3
    const y =
      (positions[b + 2] - positions[a + 2]) * (positions[c] - positions[a]) -
      (positions[b] - positions[a]) * (positions[c + 2] - positions[a + 2])
    assert.ok(y > 0)
    for (const i of [a, b, c]) {
      if (positions[i + 1] > waterLevel + 0.05) continue
      const x = positions[i],
        z = positions[i + 2]
      assert.ok(!openWater(x, z) && pond(x, z) >= 1.1)
    }
  }
  for (const [j, bridge] of crossings.entries()) {
    const start = vertices.length + 12 * j
    assert.ok(Math.abs(positions[start + 1] - deck) < 0.001)
    assert.equal((positions[start] + positions[start + 9]) / 2, bridge.x)
    assert.equal((positions[start + 2] + positions[start + 11]) / 2, bridge.z)
    assert.ok(indices.includes(start / 3))
  }
})
