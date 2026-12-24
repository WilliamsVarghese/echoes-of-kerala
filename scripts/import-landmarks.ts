// Run with tsx scripts/import-landmarks.ts <Sketchfab download folder> [boat|cave|ridge]
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, type PBRSpecularGlossiness } from '@gltf-transform/extensions'
import { Matrix4, Vector3, BufferGeometry, BufferAttribute, MathUtils } from 'three'
import { execFileSync } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { compressModel } from './compress.ts'
import { height } from '../src/world/terrain.ts'
import { cave } from '../src/world/plan.ts'

const assets = {
  boat: ['boat', '5cdc4fc134e84a8d97fb2d3ffaf5c5fb', 1024, 'Hull and paddle fitted to the backwaters.'],
  cave: [
    'rock_mountain_with_cave_realistic_85k_by_jj_fbx',
    '184293c4ef6f49daa06ea2654a40b6ed',
    1536,
    'Tunnel graded and widened for Stone Hollow. Converted specular-glossiness to metallic-roughness.',
  ],
  ridge: [
    'angkor_temple_in_kampong_cham_cambodia',
    '88eb6f8836544b53976a5cd696f77b5a',
    2048,
    'Surrounding scan trimmed and masonry fitted to the mountain.',
  ],
} as const
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const [folder, only] = process.argv.slice(2)
if (!folder || (only && !(only in assets)))
  throw Error('Pass the download folder and optionally boat, cave or ridge')

// The scan bends to the west and ends above the puzzle floor. Straighten
// its centreline, keeping the recesses at the sides of the original rock.
function hollow(v: Vector3) {
  const { x, y, z } = v
  const dz =
    z < -0.12
      ? -17 + (z + 0.12) * 10
      : z < 0.06
        ? -6 + (z - 0.06) * 61
        : z < 0.23
          ? -6 + (z - 0.06) * 50
          : 2.5 + (z - 0.23) * 18
  const centre =
    -0.012 - 0.078 * MathUtils.smoothstep(z, 0, 0.245) - 0.012 * MathUtils.smoothstep(-z, 0.02, 0.1)
  const chamber = MathUtils.smoothstep(-dz, 6, 10)
  const offset = x - centre
  const lateral =
    Math.sign(offset) *
    (Math.min(0.085, Math.abs(offset)) * (34 + 24 * chamber) +
      Math.max(0, Math.abs(offset) - 0.085) * 10)
  // Expand around the puzzle route, with more room on the west. Compress
  // only the east buttress to keep the Chapter VII footpath six metres away.
  const west = lateral * (1.72 - 0.31 * chamber)
  const east = lateral * (1.31 + 0.09 * chamber) - Math.max(0, lateral - 3) * (0.93 - 0.66 * chamber)
  const dx = lateral < 0 ? west : east
  const floor = height(cave[0], cave[1] + dz) - height(cave[0], cave[1] + 1)
  const datum = 0.061 + 0.023 * MathUtils.smoothstep(z, 0.12, 0.27)
  // Lift the vault above the local grade without moving the puzzle floor.
  const rise = y - datum
  return v.set(dx, floor + rise * 30 + MathUtils.clamp(rise, 0, 0.22) * 11, dz)
}

for (const key of Object.keys(assets) as (keyof typeof assets)[]) {
  if (only && only !== key) continue
  const [file, id, size, changes] = assets[key]
  const doc = await io.read(join(folder, file + '.glb')),
    root = doc.getRoot()
  const meta = root.getAsset().extras as Record<string, string>
  if (!meta.source.endsWith(id) || root.listMaterials().length !== 1)
    throw Error('Unexpected model ' + file)
  if (key === 'cave') {
    // Same Sketchfab UID. The download carries an older title and copyright
    // notice. Retain those in addition to the current listing and licence.
    meta.originalTitle = meta.title
    meta.copyright = meta.license
    meta.originalSource = meta.source
    meta.title = 'Rock Mountain with cave (realistic version)'
    meta.source = 'https://sketchfab.com/3d-models/rock-mountain-with-cave-realistic-version-' + id
    meta.license = 'CC-BY-4.0 (https://creativecommons.org/licenses/by/4.0/)'
    // This material has zero specular colour. Keep its diffuse map, convert
    // gloss alpha to linear roughness and share the red channel with AO.
    const mat = root.listMaterials()[0]
    const name = 'KHR_materials_pbrSpecularGlossiness'
    const legacy = mat.getExtension<PBRSpecularGlossiness>(name)!
    const gloss = legacy.getSpecularGlossinessTexture()!
    const ao = mat.getOcclusionTexture()!
    const packed = execFileSync(
      'python',
      [
        '-c',
        `
from PIL import Image,ImageOps
import sys,io
data=sys.stdin.buffer.read()
cut=${gloss.getImage()!.length}
rough=ImageOps.invert(Image.open(io.BytesIO(data[:cut])).getchannel('A'))
occlusion=Image.open(io.BytesIO(data[cut:])).convert('RGB').getchannel('R')
Image.merge('RGB',(occlusion,rough,Image.new('L',rough.size))).save(sys.stdout.buffer,'PNG')
`,
      ],
      { input: Buffer.concat([gloss.getImage()!, ao.getImage()!]), maxBuffer: 48000000 },
    )
    ao.setImage(packed)
    mat
      .setBaseColorTexture(legacy.getDiffuseTexture())
      .setMetallicFactor(0)
      .setMetallicRoughnessTexture(ao)
    root
      .listExtensionsUsed()
      .find((e) => e.extensionName === name)!
      .dispose()
    gloss.dispose()
  }
  if (!meta.license.startsWith(key === 'ridge' ? 'CC-BY-NC-4.0 ' : 'CC-BY-4.0 '))
    throw Error('Check licence ' + file)
  meta.changes = changes + ' Textures resized, geometry combined and Meshopt compressed.'
  const positions: number[] = [],
    uv: number[] = [],
    indices: number[] = [],
    pt = new Vector3()
  for (const n of root.listNodes()) {
    const m = n.getMesh()
    if (!m) continue
    const matrix = new Matrix4().fromArray(n.getWorldMatrix())
    for (const p of m.listPrimitives()) {
      const vertices = p.getAttribute('POSITION')!,
        tex = p.getAttribute('TEXCOORD_0')!,
        tri = p.getIndices()!
      const remap = new Map<number, number>()
      for (let j = 0; j < tri.getCount(); j += 3) {
        const ids = [tri.getScalar(j), tri.getScalar(j + 1), tri.getScalar(j + 2)]
        if (
          key === 'ridge' &&
          ids.every((i) => {
            pt.fromArray(vertices.getElement(i, [0, 0, 0])).applyMatrix4(matrix)
            return pt.y < -2.1 || pt.z > -15 || Math.abs(pt.x) > 10
          })
        )
          continue
        for (const i of ids) {
          if (!remap.has(i)) {
            pt.fromArray(vertices.getElement(i, [0, 0, 0])).applyMatrix4(matrix)
            if (key === 'cave') hollow(pt)
            if (key === 'boat') pt.sub(new Vector3(0, 0, 4.12)).multiplyScalar(0.014)
            if (key === 'ridge') pt.sub(new Vector3(0, -1.8, -19.5)).multiplyScalar(0.84)
            remap.set(i, positions.length / 3)
            positions.push(...pt.toArray())
            uv.push(...tex.getElement(i, [0, 0]))
          }
          indices.push(remap.get(i)!)
        }
      }
    }
  }
  for (const item of [...root.listNodes(), ...root.listMeshes(), ...root.listAccessors()]) item.dispose()
  const g = new BufferGeometry()
    .setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
    .setIndex(indices)
  g.computeVertexNormals()
  const buffer = root.listBuffers()[0]
  const prim = doc
    .createPrimitive()
    .setMaterial(root.listMaterials()[0])
    .setIndices(
      doc
        .createAccessor()
        .setType('SCALAR')
        .setBuffer(buffer)
        .setArray(g.index!.array as Uint32Array),
    )
  for (const [semantic, a] of [
    ['POSITION', g.attributes.position.array],
    ['NORMAL', g.attributes.normal.array],
    ['TEXCOORD_0', new Float32Array(uv)],
  ] as const) {
    prim.setAttribute(
      semantic,
      doc
        .createAccessor()
        .setBuffer(buffer)
        .setType(semantic === 'TEXCOORD_0' ? 'VEC2' : 'VEC3')
        .setArray(a as Float32Array),
    )
  }
  root.listScenes()[0].addChild(doc.createNode(key).setMesh(doc.createMesh(key).addPrimitive(prim)))
  for (const t of root.listTextures()) {
    const limit =
      t === root.listMaterials()[0].getBaseColorTexture() ||
      t === root.listMaterials()[0].getNormalTexture()
        ? size
        : Math.min(size, 1024)
    const bytes = execFileSync(
      'python',
      [
        '-c',
        `
from PIL import Image
import sys,io
im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert('RGB')
im.thumbnail((${limit},${limit}),Image.Resampling.LANCZOS)
im.save(sys.stdout.buffer,'JPEG',quality=91,subsampling=0,optimize=True)
`,
      ],
      { input: t.getImage()!, maxBuffer: 12000000 },
    )
    t.setImage(bytes).setMimeType('image/jpeg')
  }
  const data = await compressModel(await io.writeBinary(doc))
  await writeFile(new URL('../public/assets/props/' + key + '.glb', import.meta.url), data)
  console.log(key, indices.length / 3, 'triangles', data.length, 'bytes')
}
