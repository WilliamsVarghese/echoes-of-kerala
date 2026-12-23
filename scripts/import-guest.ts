import { writeFile } from 'node:fs/promises'
import { NodeIO } from '@gltf-transform/core'
import { MeshoptSimplifier } from 'meshoptimizer'
import { compressModel } from './compress.ts'

// Offline conversion for the eight separate surfaces of Full_Character.glb.
// Keep more of the portrait than the densely tessellated skirt and trim.
const source = process.argv[2]
if (!source) throw Error('Expected path to Full_Character.glb')
const io = new NodeIO()
const doc = await io.read(source)
const root = doc.getRoot()
if (root.listSkins().length || root.listAnimations().length || root.listMeshes().length !== 8)
  throw Error('Expected the static full-body guest model')
await MeshoptSimplifier.ready
let triangles = 0
for (const mesh of root.listMeshes()) {
  for (const part of mesh.listPrimitives()) {
    const index = part.getIndices()!
    const positions = part.getAttribute('POSITION')!.getArray()
    if (!(positions instanceof Float32Array) || part.listTargets().length)
      throw Error('Expected static float positions')
    const portrait = part.getMaterial()?.getName() === 'Portrait'
    const [indices] = MeshoptSimplifier.simplify(
      new Uint32Array(index.getArray()!),
      positions,
      3,
      3 * Math.ceil((index.getCount() / 3) * (portrait ? 0.23 : 0.105)),
      portrait ? 0.0015 : 0.003,
    )
    // compactMesh updates indices in place. Apply the same vertex order to
    // positions, normals and UVs, keeping the embedded texture bytes intact.
    const [remap, count] = MeshoptSimplifier.compactMesh(indices)
    for (const attribute of part.listAttributes()) {
      const data = attribute.getArray()!
      const size = attribute.getElementSize()
      const packed = data.slice(0, count * size)
      for (let i = 0; i < remap.length; i++) {
        if (remap[i] < count) packed.set(data.subarray(i * size, (i + 1) * size), remap[i] * size)
      }
      attribute.setArray(packed)
    }
    index.setArray(count < 65535 ? new Uint16Array(indices) : indices)
    triangles += indices.length / 3
  }
}
const result = await compressModel(await io.writeBinary(doc))
await writeFile(new URL('../public/assets/characters/guest.glb', import.meta.url), result)
console.log('Guest:', triangles, 'triangles,', result.byteLength, 'bytes')
