// npm exec -- tsx scripts/import-home.ts path/to/indian_house_old.glb
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { writeFile } from 'node:fs/promises'
import { Matrix4, Vector3, Vector2, MathUtils } from 'three'
import { compressModel } from './compress.ts'

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const doc = await io.read(process.argv[2])
const root = doc.getRoot(),
  asset = root.getAsset()
const credits = asset.extras as Record<string, unknown>
if (
  !String(credits?.source).endsWith('3beb064c1ae841c5beb556b5aa267036') ||
  !String(credits.license).startsWith('CC-BY-4.0')
)
  throw Error('Expected Indian House Old by bhagathartworks')
type Vertex = { p: Vector3; n: Vector3; uv: Vector2 }
type Poly = Vertex[]
type Plane = ['x' | 'y' | 'z', number, number]
// Clip across triangles instead of deleting whole faces at the threshold.
// Interpolate the scan's own texture coordinates along each new edge.
function split(poly: Poly, [axis, value, sign]: Plane) {
  const inside: Poly = [],
    outside: Poly = []
  let a = poly[poly.length - 1],
    d = (a.p[axis] - value) * sign
  for (const b of poly) {
    const e = (b.p[axis] - value) * sign
    if (d < 0 !== e < 0) {
      const t = d / (d - e)
      const cut = {
        p: a.p.clone().lerp(b.p, t),
        n: a.n.clone().lerp(b.n, t).normalize(),
        uv: a.uv.clone().lerp(b.uv, t),
      }
      inside.push(cut)
      outside.push(cut)
    }
    ;(e >= 0 ? inside : outside).push(b)
    a = b
    d = e
  }
  return [inside, outside]
}
function clip(poly: Poly, planes: Plane[], subtract = false) {
  const keep: Poly[] = []
  for (const plane of planes) {
    const [inside, outside] = split(poly, plane)
    if (subtract && outside.length >= 3) keep.push(outside)
    if (inside.length < 3) return keep
    poly = inside
  }
  if (!subtract) keep.push(poly)
  return keep
}
const limits: Plane[] = [['y', 0.19, 1]]
const yard: Plane[] = [
  ['x', -3.1, 1],
  ['x', 3.1, -1],
  ['z', -2.82, 1],
  ['z', 2.26, -1],
]
const room: Plane[] = [
  ['x', -4.31, 1],
  ['x', 4.31, -1],
  ['z', -3.22, 1],
  ['z', 3.22, -1],
  ['y', 3.04, -1],
]
const entry: Plane[] = [
  ['x', -1.12, 1],
  ['x', 1.12, -1],
  ['z', 2.95, 1],
  ['y', 2.58, -1],
]
function fit({ p, n, uv }: Vertex) {
  const { x, y, z } = p
  // The off-centre door and steps align to the existing walkable centre
  // line. Blend back to an undistorted roof above the lintel.
  const u =
    x < -0.2
      ? -1.12 + (x + 0.2) * 1.33
      : x > 1.23
        ? 1.12 + (x - 1.23) * 2.09
        : -1.12 + ((x + 0.2) * 2.24) / 1.43
  const sx = x < -0.2 ? 1.33 : x > 1.23 ? 2.09 : 2.24 / 1.43
  const roof = MathUtils.smoothstep(y, 2.24, 2.65)
  const sz = z < 0.61 ? 2.29 : 1.05
  const q = new Vector3(MathUtils.lerp(u, 1.6 * x, roof), (y - 0.23) * 1.32, 3.63 + (z - 0.61) * sz)
  return {
    p: q,
    n: new Vector3(n.x / MathUtils.lerp(sx, 1.6, roof), n.y / 1.32, n.z / sz).normalize(),
    uv,
  }
}
const positions: number[] = [],
  normals: number[] = [],
  uvs: number[] = [],
  indices: number[] = []
const cache = new Map<Vertex, number>()
function emit(v: Vertex) {
  const seen = cache.get(v)
  if (seen !== undefined) return seen
  const index = positions.length / 3
  positions.push(...v.p.toArray())
  normals.push(...v.n.toArray())
  uvs.push(...v.uv.toArray())
  cache.set(v, index)
  return index
}
for (const node of root.listNodes()) {
  const mesh = node.getMesh()
  if (!mesh) continue
  const mat = new Matrix4().fromArray(node.getWorldMatrix())
  const p = mesh.listPrimitives()[0],
    xyz = p.getAttribute('POSITION')!,
    n = p.getAttribute('NORMAL')!,
    uv = p.getAttribute('TEXCOORD_0')!
  const points = Array.from({ length: xyz.getCount() }, (_, i) => ({
    p: new Vector3().fromArray(xyz.getElement(i, [])).applyMatrix4(mat),
    n: new Vector3().fromArray(n.getElement(i, [])).transformDirection(mat),
    uv: new Vector2().fromArray(uv.getElement(i, [])),
  }))
  const fitted = new Map<Vertex, Vertex>()
  const project = (v: Vertex) => {
    if (!fitted.has(v)) fitted.set(v, fit(v))
    return fitted.get(v)!
  }
  const ids = p.getIndices()!.getArray()!
  for (let i = 0; i < ids.length; i += 3) {
    const tri = [points[ids[i]], points[ids[i + 1]], points[ids[i + 2]]]
    // Keep the projecting eaves above the fence line.
    const pieces = clip(tri, limits)
      .flatMap((poly) => {
        const [roof, ground] = split(poly, ['y', 1.48, 1])
        return [...(roof.length >= 3 ? [roof] : []), ...(ground.length >= 3 ? clip(ground, yard) : [])]
      })
      .map((poly) => poly.map(project))
      .flatMap((poly) => clip(poly, room, true))
      .flatMap((poly) => clip(poly, entry, true))
    for (const poly of pieces)
      for (let j = 1; j < poly.length - 1; j++)
        indices.push(emit(poly[0]), emit(poly[j]), emit(poly[j + 1]))
  }
}
for (const property of [...root.listNodes(), ...root.listMeshes(), ...root.listAccessors()])
  property.dispose()
const material = root
  .listMaterials()[0]
  .setMetallicFactor(0)
  .setRoughnessFactor(0.9)
  .setDoubleSided(true)
const attr = (type: 'VEC3' | 'VEC2' | 'SCALAR', values: Float32Array | Uint32Array) =>
  doc.createAccessor().setBuffer(root.listBuffers()[0]).setType(type).setArray(values)
const shell = doc
  .createPrimitive()
  .setMaterial(material)
  .setAttribute('POSITION', attr('VEC3', new Float32Array(positions)))
  .setAttribute('NORMAL', attr('VEC3', new Float32Array(normals)))
  .setAttribute('TEXCOORD_0', attr('VEC2', new Float32Array(uvs)))
  .setIndices(attr('SCALAR', new Uint32Array(indices)))
root
  .listScenes()[0]
  .addChild(doc.createNode('ArjunHome').setMesh(doc.createMesh('Old House').addPrimitive(shell)))
asset.extras = {
  ...credits,
  changes:
    'Removed the yard, fence and closed door, fitted exterior to the walkable home, adjusted plaster response and compressed using Meshopt.',
}
const bytes = await compressModel(await io.writeBinary(doc))
await writeFile(new URL('../public/assets/props/arjun-home.glb', import.meta.url), bytes)
console.log('House', positions.length / 3, indices.length / 3, bytes.length)
