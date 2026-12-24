// Run with tsx scripts/import-temple.ts <directory containing the four Sketchfab downloads>.
import { NodeIO, type Document, type Primitive } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { Matrix4, Matrix3, Vector3 } from 'three'
import { MeshoptSimplifier } from 'meshoptimizer'
import { execFileSync } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { compressModel } from './compress.ts'

const dir = process.argv[2]
if (!dir) throw Error('Pass the folder containing the Sketchfab downloads')
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
await MeshoptSimplifier.ready
async function read(file: string, id: string, license: string) {
  const doc = await io.read(join(dir, file + '.glb'))
  const meta = doc.getRoot().getAsset().extras as Record<string, string>
  if (!meta.source.endsWith(id) || !meta.license.startsWith(license + ' '))
    throw Error('Unexpected source or licence for ' + file)
  for (const a of doc.getRoot().listAnimations()) a.dispose()
  return doc
}
async function save(doc: Document, path: string, changes: string) {
  const root = doc.getRoot()
  // Disposing a mesh or animation leaves disconnected primitives and samplers.
  const used = new Set(
    root
      .listMeshes()
      .flatMap((m) => m.listPrimitives().flatMap((p) => [...p.listAttributes(), p.getIndices()])),
  )
  for (const s of root.listSkins()) used.add(s.getInverseBindMatrices())
  for (const a of root.listAccessors()) if (!used.has(a)) a.dispose()
  const meta = root.getAsset().extras as Record<string, string>
  meta.changes = changes + ' Meshopt compressed for Echoes of Kerala.'
  const data = await compressModel(await io.writeBinary(doc))
  if (path === 'Suma') {
    // Keep the Standard-licensed adaptation out of public/ and source control.
    // Compile it into the private game with its own pose and material setup.
    const code = `import {modelLoader} from '../assets/models.ts'
import {importedView} from './MeeraView.ts'
export default async function teaSeller(walker){
 const raw=atob('${Buffer.from(data).toString('base64')}')
 const bytes=new Uint8Array(raw.length)
 for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i)
 const {scene}=await modelLoader().parseAsync(bytes.buffer,'')
 return importedView(walker,scene,1.63/3.221)
}`
    await writeFile(new URL('../src/life/suma.local.js', import.meta.url), code)
  } else await writeFile(new URL('../public/assets/' + path + '.glb', import.meta.url), data)
  console.log(
    path,
    data.length,
    root.listMeshes().reduce((sum, m) => sum + m.listPrimitives()[0].getIndices()!.getCount() / 3, 0),
  )
}
function textures(doc: Document, sizes: number[], preserveAlpha: number[] = []) {
  for (const [i, t] of doc.getRoot().listTextures().entries()) {
    const limit = sizes[i],
      alpha = preserveAlpha.includes(i)
    if (!limit) throw Error('Unexpected texture index ' + i)
    const bytes = execFileSync(
      'python',
      [
        '-c',
        `
from PIL import Image
import sys,io
im=Image.open(io.BytesIO(sys.stdin.buffer.read()))
im.thumbnail((${limit},${limit}),Image.Resampling.LANCZOS)
im.convert('${alpha ? 'RGBA' : 'RGB'}').save(sys.stdout.buffer,'${alpha ? 'PNG' : 'JPEG'}',quality=92,subsampling=0,optimize=True)
`,
      ],
      { input: t.getImage()!, maxBuffer: 12000000 },
    )
    t.setImage(bytes).setMimeType(alpha ? 'image/png' : 'image/jpeg')
  }
}
function reduce(p: Primitive, ratio: number) {
  const index = p.getIndices()!
  const [triangles] = MeshoptSimplifier.simplify(
    Uint32Array.from(index.getArray()!),
    p.getAttribute('POSITION')!.getArray() as Float32Array,
    3,
    3 * Math.floor((index.getCount() * ratio) / 3),
    0.003,
    ['LockBorder'],
  )
  const [remap, n] = MeshoptSimplifier.compactMesh(triangles)
  for (const a of p.listAttributes()) {
    const arr = a.getArray()!,
      size = a.getElementSize(),
      packed = arr.slice(0, n * size)
    for (let i = 0; i < remap.length; i++)
      if (remap[i] < n) packed.set(arr.subarray(i * size, (i + 1) * size), remap[i] * size)
    a.setArray(packed)
  }
  index.setArray(n < 65536 ? Uint16Array.from(triangles) : triangles)
}

// The source has 28 copies. Keep the first shaft and its matching carved bracket.
const pillar = await read('hindu_temple_pillar', '3603511f971e4379aa5ef9ec5b3b1052', 'CC-BY-4.0')
const pr = pillar.getRoot()
for (const n of pr
  .listNodes()
  .filter((n) => n.getMesh())
  .slice(2)) {
  n.getMesh()!.dispose()
  n.dispose()
}
pr.listMaterials()[0]
  .setBaseColorFactor([0.31, 0.234, 0.155, 1])
  .setMetallicFactor(0)
  .setRoughnessFactor(0.87)
await save(pillar, 'props/lotus-pillar', 'Selected one pillar with bracket and applied warm stone.')
const wall = await read('free_india_wall_temple', '42b9445ff1604799898dadeb0e8aacb6', 'CC-BY-NC-4.0')
textures(wall, [1024, 512, 1024])
await save(
  wall,
  'props/lotus-relief',
  'Reduced the three texture maps and fitted to the temple gateway.',
)

const woman = await read(
  'indian_woman_in_saree',
  'b5965a93b03440dea65160f7cbac1fc7',
  'SKETCHFAB Standard',
)
textures(woman, [512, 256, 1024, 512, 128, 256, 128, 128, 128, 128, 512, 256, 1024, 256], [10])
for (const mesh of woman.getRoot().listMeshes()) {
  const p = mesh.listPrimitives()[0],
    m = p.getMaterial()!
  if (m.getName() === 'outfit') m.setMetallicFactor(0.035)
  if (['haircut', 'outfit'].includes(m.getName())) reduce(p, 0.48)
}
await save(
  woman,
  'Suma',
  'Adapted the sari, hair and textures. Replaced the showcase clip with village movement.',
)

// The Blender rig has 497 control, muscle and deformation joints. Bind the
// original weighted surfaces to the village pose controls at the same pivots.
const man = await read('indian_male_character', 'a311adcb82a3457db16a548a8d261114', 'CC-BY-4.0')
textures(man, [1024, 128, 1024], [1])
const mr = man.getRoot(),
  scene = mr.listScenes()[0],
  buf = mr.listBuffers()[0]
const original = mr.listSkins()[0],
  joints = original.listJoints()
const nodes = mr.listNodes()
const skin = man.createSkin('Madhavan')
const axes = new Map<string, Vector3>()
const inverses: number[] = []
function axis(name: string, source: string, parent?: string) {
  const world = new Vector3(
    ...joints.find((n) => n.getName().startsWith('DEF-' + source + '_'))!.getWorldTranslation(),
  )
  axes.set(name, world)
  const joint = man.createNode(name)
  if (parent) {
    skin
      .listJoints()
      .find((n) => n.getName() === parent)!
      .addChild(joint)
    joint.setTranslation(world.clone().sub(axes.get(parent)!).toArray())
  } else {
    scene.addChild(joint.setTranslation(world.toArray()))
    skin.setSkeleton(joint)
  }
  skin.addJoint(joint)
  inverses.push(...new Matrix4().makeTranslation(-world.x, -world.y, -world.z).elements)
}
axis('Hips', 'pelvis')
axis('Spine2', 'spine02', 'Hips')
axis('Head', 'neck', 'Spine2')
for (const [key, side] of [
  ['L', 'Left'],
  ['R', 'Right'],
]) {
  axis(side + 'Arm', 'upperarm_' + key, 'Spine2')
  axis(side + 'ForeArm', 'lowerarm_' + key, side + 'Arm')
  axis(side + 'Hand', 'hand_' + key, side + 'ForeArm')
  axis(side + 'UpLeg', 'thigh_' + key, 'Hips')
  axis(side + 'Leg', 'calf_' + key, side + 'UpLeg')
  axis(side + 'Foot', 'foot_' + key, side + 'Leg')
}
skin.setInverseBindMatrices(
  man.createAccessor().setType('MAT4').setArray(Float32Array.from(inverses)).setBuffer(buf),
)
const names = [...axes.keys()]
function remap(n: string) {
  const side = n.includes('_L_') ? 'Left' : 'Right'
  if (/head|neck/.test(n)) return 'Head'
  if (/upperarm|bcs_|tcs_/.test(n)) return side + 'Arm'
  if (/lowerarm|lwrm/.test(n)) return side + 'ForeArm'
  if (/hand|thumb|ring|middle|pinky|index/.test(n)) return side + 'Hand'
  if (/thigh|lgs_/.test(n)) return side + 'UpLeg'
  if (/calf|lwrl_/.test(n)) return side + 'Leg'
  if (/foot|toes/.test(n)) return side + 'Foot'
  if (/pelvis|glt_|abd_|spine01/.test(n)) return 'Hips'
  return 'Spine2'
}
const ids = joints.map((n) => names.indexOf(remap(n.getName())))
for (const n of nodes) {
  const mesh = n.getMesh()
  if (!mesh) continue
  const p = mesh.listPrimitives()[0],
    material = p.getMaterial()!,
    name = material.getName()
  const pos = p.getAttribute('POSITION')!
  const index = p.getAttribute('JOINTS_0')
  if (index) {
    const values = index.getArray()!
    for (let i = 0; i < values.length; i++) values[i] = ids[values[i]]
    // The Blender shoulder helper bones no longer constrain the sleeve.
    // Interpolate across the shoulder seam before lowering the arms.
    if (name === 'Kurta' || name === 'Border' || name.includes('human_skin')) {
      const weights = p.getAttribute('WEIGHTS_0')!
      const blend = (v: number) => {
        const w = Math.max(0, Math.min(1, v))
        return w * w * (3 - 2 * w)
      }
      for (let i = 0; i < pos.getCount(); i++) {
        const [x, y] = pos.getElement(i, [0, 0, 0])
        const u = Math.abs(x)
        if (y < 1.11 || u < 0.1 || (u < 0.24 && y < 1.32) || u > 0.64) continue
        const side = x > 0 ? 'Left' : 'Right'
        const shoulder = blend((u - 0.115) / 0.16)
        const elbow = blend((u - 0.35) / 0.11)
        index.setElement(i, [
          names.indexOf('Spine2'),
          names.indexOf(side + 'Arm'),
          names.indexOf(side + 'ForeArm'),
          0,
        ])
        weights.setElement(i, [1 - shoulder, shoulder - elbow, elbow, 0])
      }
      // Cull fully covered triangles under the opaque kurta so elbow
      // flexion cannot expose skin through the fabric during a gesture.
      if (name.includes('human_skin')) {
        const a = p.getIndices()!,
          indices = a.getArray()!,
          keep: number[] = []
        const covered = (i: number) => {
          const [x, y] = pos.getElement(i, [0, 0, 0])
          return y > 0.79 && y < 1.465 && Math.abs(x) < 0.573
        }
        for (let j = 0; j < indices.length; j += 3) {
          const x = indices[j],
            y = indices[j + 1],
            z = indices[j + 2]
          if (!covered(x) || !covered(y) || !covered(z)) keep.push(x, y, z)
        }
        a.setArray(Uint32Array.from(keep))
      }
    }
  } else {
    // The hair is parented to a control object in the source.
    const mat = new Matrix4().fromArray(n.getWorldMatrix()),
      normal = new Matrix3().getNormalMatrix(mat)
    const normals = p.getAttribute('NORMAL')!,
      v = new Vector3()
    const weights = new Float32Array(4 * pos.getCount()),
      indices = new Uint16Array(weights.length)
    for (let i = 0; i < pos.getCount(); i++) {
      pos.setElement(i, v.fromArray(pos.getElement(i, [])).applyMatrix4(mat).toArray())
      normals.setElement(
        i,
        v.fromArray(normals.getElement(i, [])).applyMatrix3(normal).normalize().toArray(),
      )
      weights[4 * i] = 1
      indices[4 * i] = names.indexOf('Head')
    }
    p.setAttribute('JOINTS_0', man.createAccessor().setBuffer(buf).setType('VEC4').setArray(indices))
    p.setAttribute('WEIGHTS_0', man.createAccessor().setBuffer(buf).setType('VEC4').setArray(weights))
  }
  // Bake the default expression before removing unused facial animation data.
  for (const [i, target] of p.listTargets().entries()) {
    const weight = mesh.getWeights()[i]
    if (weight)
      for (const semantic of target.listSemantics()) {
        const dst = p.getAttribute(semantic)?.getArray(),
          src = target.getAttribute(semantic)!.getArray()!
        if (dst) for (let j = 0; j < dst.length; j++) dst[j] += weight * src[j]
      }
    target.dispose()
  }
  mesh.setWeights([])
  if (/Kurta|Pant/.test(name)) reduce(p, 0.55)
  material.setMetallicFactor(0)
  if (name === 'Hairs') material.setBaseColorFactor([0.26, 0.23, 0.19, 1]).setRoughnessFactor(0.86)
  if (name.includes('pupil')) material.setBaseColorFactor([0.012, 0.006, 0.004, 1])
  // The exported eyeballs have plain white material and no iris texture.
  // Tint the original iris rings around the two native pupil centres.
  if (name.includes('human_eyes')) {
    const colors = new Float32Array(3 * pos.getCount())
    for (let i = 0; i < pos.getCount(); i++) {
      const [x, y, z] = pos.getElement(i, [0, 0, 0])
      const r = Math.hypot(Math.abs(x) - 0.03275, y - 1.71704)
      const iris = z > 0.133 && r < 0.0075
      colors.set(iris ? [0.036, 0.014, 0.006] : [0.55, 0.47, 0.38], 3 * i)
    }
    p.setAttribute('COLOR_0', man.createAccessor().setBuffer(buf).setType('VEC3').setArray(colors))
    material.setRoughnessFactor(0.39)
  }
  if (name.includes('cornea'))
    material.setAlphaMode('BLEND').setBaseColorFactor([1, 1, 1, 0.06]).setRoughnessFactor(0.18)
  if (name.includes('fur')) material.setAlphaMode('MASK').setAlphaCutoff(0.4)
  scene.addChild(man.createNode(name).setSkin(skin).setMesh(mesh))
}
original.dispose()
for (const n of nodes) n.dispose()
await save(
  man,
  'characters/Elder',
  'Retargeted the weighted surfaces, bound the hair, baked the expression, tinted the eye surfaces and reduced clothing and texture sizes.',
)
