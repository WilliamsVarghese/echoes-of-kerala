// npm exec -- tsx scripts/import-neighbours.ts path/to/downloads
import { NodeIO, type Document, type Primitive } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptSimplifier } from 'meshoptimizer'
import { Matrix4, Vector3, Matrix3 } from 'three'
import { execFileSync } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { compressModel } from './compress.ts'

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const dir = process.argv[2]
if (!dir) throw Error('Pass the directory containing the supplied GLBs')
async function read(file: string, id: string) {
  const doc = await io.read(join(dir, file + '.glb'))
  const extras = doc.getRoot().getAsset().extras as Record<string, unknown>
  if (!String(extras?.source).endsWith(id) || !String(extras?.license).startsWith('CC-BY-4.0'))
    throw Error('Unexpected source or licence for ' + file)
  return doc
}
async function save(doc: Document, file: string, changes: string) {
  const asset = doc.getRoot().getAsset()
  asset.extras = {
    ...(asset.extras as Record<string, unknown>),
    changes: changes + ' Meshopt compressed.',
  }
  const data = await compressModel(await io.writeBinary(doc))
  await writeFile(new URL('../public/assets/' + file + '.glb', import.meta.url), data)
  console.log(
    file,
    data.length,
    doc
      .getRoot()
      .listMeshes()
      .reduce((n, m) => n + m.listPrimitives()[0].getIndices()!.getCount() / 3, 0),
  )
}
// Reduce large garment and hair surfaces, keeping the original weighted
// vertices and all UV seams. Leave the faces and smaller details intact.
function reduce(p: Primitive) {
  const name = p.getMaterial()!.getName()
  if (!/^(Hair2?|Arms|Legs|Kurta)$/.test(name)) return
  const index = p.getIndices()!
  if (index.getCount() < 20000) return
  const [indices] = MeshoptSimplifier.simplify(
    Uint32Array.from(index.getArray()!),
    p.getAttribute('POSITION')!.getArray() as Float32Array,
    3,
    3 * Math.floor(index.getCount() * 0.13),
    0.005,
    ['LockBorder'],
  )
  const [remap, count] = MeshoptSimplifier.compactMesh(indices)
  for (const attr of p.listAttributes()) {
    const array = attr.getArray()!,
      stride = attr.getElementSize()
    const packed = array.slice(0, count * stride)
    for (let i = 0; i < remap.length; i++)
      if (remap[i] < count) packed.set(array.subarray(i * stride, (i + 1) * stride), remap[i] * stride)
    attr.setArray(packed)
  }
  index.setArray(Uint16Array.from(indices))
}
await MeshoptSimplifier.ready
const women = await read('south_indian_women', 'b41952593518455cb17a996d1428d760')
const wr = women.getRoot()
const sizes = [512, 512, 256, 512, 1024, 512, 512, 128, 1024, 256, 256, 512, 256, 512, 256]
for (const [i, t] of wr.listTextures().entries()) {
  const size = sizes[i]
  const jpg = [0, 1, 2, 3, 4, 8, 11].includes(i)
  if (!jpg && Math.max(...t.getSize()!) <= size) continue
  const bytes = execFileSync(
    'python',
    [
      '-c',
      `
import sys,io
from PIL import Image
im=Image.open(io.BytesIO(sys.stdin.buffer.read()))
im.thumbnail((${size},${size}),Image.Resampling.LANCZOS)
if ${jpg ? 'True' : 'False'}: im=im.convert("RGB")
im.save(sys.stdout.buffer,"${jpg ? 'JPEG' : 'PNG'}",optimize=True,quality=92,subsampling=0)`,
    ],
    { input: t.getImage()!, maxBuffer: 8000000 },
  )
  t.setImage(bytes).setMimeType(jpg ? 'image/jpeg' : 'image/png')
}
for (const m of wr.listMeshes()) reduce(m.listPrimitives()[0])
for (const m of wr.listMaterials()) {
  if (m.getAlphaMode() === 'BLEND') m.setAlphaMode('MASK').setAlphaCutoff(0.32).setDoubleSided(true)
  if (m.getMetallicFactor() > 0) m.setMetallicFactor(0.04)
}
for (const [name, role] of [
  ['Kannamma01', 'Fathima'],
  ['Armature.001', 'Leela'],
]) {
  const node = wr.listNodes().find((n) => n.getName() === name)!
  node.setName(role).setTranslation([0, 0, 0])
}
await save(
  women,
  'characters/Neighbours',
  'Two independent rigs centred for Leela and Fathima. Reduced garment and hair meshes, cutout hair, resized textures and dielectric cloth.',
)

// Sketchfab exported the body and wrap in different coordinate systems
// but assigned both the wrap's inverse bind matrices. Rebase both onto
// the rest skeleton in metres, preserving their original joint weights.
const man = await read('indian_man_in_dhoti', '54b9e050d0d6424b848a04bec02a85d0')
const mr = man.getRoot(),
  skin = mr.listSkins()[0]
const ibm = skin.getInverseBindMatrices()!
const wrap = new Matrix4()
  .fromArray(skin.listJoints()[1].getWorldMatrix())
  .multiply(new Matrix4().fromArray(ibm.getElement(1, [])))
const body = new Matrix4().makeRotationX(-Math.PI / 2).scale(new Vector3(0.62, 0.62, 0.62))
for (const m of mr.listMeshes()) {
  const p = m.listPrimitives()[0]
  const matrix = m.getName().startsWith('Cylinder_') ? wrap : body
  const normal = new Matrix3().getNormalMatrix(matrix)
  const pos = p.getAttribute('POSITION')!,
    norm = p.getAttribute('NORMAL')!
  const v = new Vector3()
  for (let i = 0; i < pos.getCount(); i++) {
    v.fromArray(pos.getElement(i, [])).applyMatrix4(matrix)
    if (matrix === wrap) {
      const hem = Math.max(0, Math.min(1, (1.05 - v.y) / 0.82))
      v.z *= 1.13 + 0.54 * hem
      v.x *= 0.69 + 0.32 * hem
      v.y -= 0.064 * hem
    }
    pos.setElement(i, v.toArray())
    norm.setElement(i, v.fromArray(norm.getElement(i, [])).applyMatrix3(normal).normalize().toArray())
  }
}
for (const [i, joint] of skin.listJoints().entries())
  ibm.setElement(i, new Matrix4().fromArray(joint.getWorldMatrix()).invert().toArray())
const parent = mr.listScenes()[0].listChildren()[0]
parent.setMatrix(
  new Matrix4()
    .makeRotationY(Math.PI / 2)
    .multiply(new Matrix4().fromArray(parent.getMatrix()))
    .toArray(),
)
await save(
  man,
  'characters/Dhoti',
  'Corrected body and dhoti bind spaces and aligned the figure for Nikhil.',
)
