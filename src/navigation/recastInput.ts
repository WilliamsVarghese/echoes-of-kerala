import { crossings, deck, openWater, pond, waterLevel } from '../world/plan.ts'
import { vertices, triangles } from '../world/terrain.ts'

// On-demand floor input for the Recast bake. Keep separate copies so the
// buffers can be transferred to a worker without detaching the live terrain.
export function recastInput(allowed?: (x: number, y: number, z: number) => boolean) {
  const count = vertices.length / 3
  const positions = new Float32Array(vertices.length + crossings.length * 12)
  positions.set(vertices)
  const dry = new Uint8Array(count)
  for (let i = 0; i < count; i++) {
    const x = vertices[3 * i],
      y = vertices[3 * i + 1],
      z = vertices[3 * i + 2]
    dry[i] = Number(
      (y > waterLevel + 0.05 || !(openWater(x, z) || pond(x, z) < 1.1)) &&
        (!allowed || allowed(x, y, z)),
    )
  }
  const indices = new Uint32Array(triangles.length + crossings.length * 6)
  let end = 0
  for (let i = 0; i < triangles.length; i += 3) {
    const a = triangles[i],
      b = triangles[i + 1],
      c = triangles[i + 2]
    if (dry[a] && dry[b] && dry[c]) {
      indices[end++] = a
      indices[end++] = b
      indices[end++] = c
    }
  }
  // Bridge interiors stop at the inside rail faces. The renderer and Rapier
  // retain their full deck width. Counter-clockwise winding faces up (+Y).
  for (const [i, { x, z, w, l, across }] of crossings.entries()) {
    const side = w - 0.265,
      dx = across ? l : side,
      dz = across ? side : l
    const a = count + 4 * i
    positions.set(
      [x - dx, deck, z - dz, x + dx, deck, z - dz, x - dx, deck, z + dz, x + dx, deck, z + dz],
      3 * a,
    )
    indices.set([a, a + 2, a + 1, a + 1, a + 2, a + 3], end)
    end += 6
  }
  return { positions, indices: indices.slice(0, end) }
}
