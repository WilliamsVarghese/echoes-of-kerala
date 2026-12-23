import { fileURLToPath } from 'node:url'
import { type Document, type Accessor, type Primitive, NodeIO } from '@gltf-transform/core'
import { MathUtils, Vector3 } from 'three'
import { addHair } from './arjun-hair.ts'

// The Sketchfab file stores the character in a metre-scale T pose facing +Z.
// Use the bind geometry, never the first sample of the embedded Mixamo clip.
const model = 'b2804b40f671431ca7b5cc53b239175e'
const parts = {
  ArjunHead: 'AvatarHead',
  ArjunEyeL: 'AvatarLeftCornea',
  ArjunEyeR: 'AvatarRightCornea',
  ArjunLashes: 'AvatarEyelashes',
  ArjunArms: 'AvatarBody',
}
type Part = keyof typeof parts
const { smoothstep, clamp } = MathUtils

// Rotate each outstretched arm into the hanging bind pose. Remove the
// source forearm's sweep before aligning the watch, palms and thumb side.
function fitArm(p: Vector3, n: Vector3) {
  const side = -Math.sign(p.x)
  const u = Math.abs(p.x)
  const reach = clamp((u - 0.452) / 0.24, 0, 1)
  const centerY = 1.43 + 0.006 * reach
  const centerZ = -0.026 + 0.063 * reach
  const curl = smoothstep(u, 0.754, 0.884) * 0.036
  const width = 1.1 - 0.1 * smoothstep(u, 0.615, 0.7)
  p.set(
    side * (0.24 + (p.y - centerY) * width - curl),
    1.045 - (u - 0.452) * 0.991 + curl * 0.4,
    -(p.z - centerZ) * 0.95,
  )
  n.set(side * n.y, side * n.x, -n.z).normalize()
}

// A relative grip shape keeps the same elbow IK and 13-bone animation
// tracks. Only the wrists and fingers turn as Arjun reaches the bars.
function grip(player: Document, arms: Primitive) {
  const pos = arms.getAttribute('POSITION')!
  const normals = arms.getAttribute('NORMAL')!
  const delta = new Float32Array(pos.getCount() * 3),
    shading = new Float32Array(delta.length)
  for (let i = 0; i < pos.getCount(); i++) {
    const p = new Vector3().fromArray(pos.getElement(i, []))
    const weight = 1 - smoothstep(p.y, 0.788, 0.903)
    if (!weight) continue
    const side = Math.sign(p.x)
    // The handlebar's outward, up and rear directions in the neutral
    // steering pose, expressed in the elbow's bind coordinate system.
    const out = new Vector3(0.77 * side, 0.4, -0.51).normalize()
    const up = new Vector3(-0.6 * side, 0.17, -0.78).normalize()
    const back = new Vector3().crossVectors(out, up).multiplyScalar(side).normalize()
    const thumb = smoothstep(-p.z, 0.047, 0.062)
    const bend = clamp((0.766 - p.y) / 0.038, 0, 3.5) * (1 - thumb)
    const angle = bend - thumb * 1.44
    const radial = up.clone().multiplyScalar(Math.cos(angle)).addScaledVector(back, -Math.sin(angle))
    const tangent = back.clone().multiplyScalar(Math.cos(angle)).addScaledVector(up, Math.sin(angle))
    const relaxed = 0.036 * smoothstep(0.746 - p.y, 0, 0.11)
    const radius = 0.036 + Math.abs(p.x) - 0.24 + relaxed
    const q = new Vector3(0.229 * side, 0.749, 0)
      .addScaledVector(out, p.z + 0.006 + thumb * 0.024)
      .addScaledVector(radial, radius)
      .addScaledVector(back, Math.max(0, p.y - 0.766) * (1 - thumb))
    q.sub(p)
      .multiplyScalar(weight)
      .toArray(delta, i * 3)
    const n = new Vector3().fromArray(normals.getElement(i, []))
    radial
      .multiplyScalar(n.x * side)
      .addScaledVector(tangent, n.y)
      .addScaledVector(out, n.z)
      .normalize()
      .sub(n)
      .multiplyScalar(weight)
      .toArray(shading, i * 3)
  }
  const attr = (array: Float32Array) =>
    player.createAccessor().setBuffer(player.getRoot().listBuffers()[0]).setType('VEC3').setArray(array)
  arms.addTarget(
    player
      .createPrimitiveTarget('Grip')
      .setAttribute('POSITION', attr(delta))
      .setAttribute('NORMAL', attr(shading)),
  )
}

export async function dressArjun(player: Document, path: string | undefined, current: URL) {
  const io = new NodeIO()
  // Rebuilding the wardrobe and clips does not require the original 13 MB download.
  const input = await io.read(path ?? fileURLToPath(current))
  const source = input.getRoot()
  const credits = source.getAsset().extras as Record<string, unknown> | undefined
  if (!String(credits?.source).endsWith(model) || !String(credits?.license).startsWith('CC-BY-4.0')) {
    throw Error(
      'Expected Indian Teenager by Pixel_Monster. Pass indian_teenager.glb to npm run model --',
    )
  }
  const root = player.getRoot()
  const skin = root.listSkins()[0]
  const rig = root.listNodes().find((n) => n.getName() === 'Arjun')!
  const bones = skin.listJoints().map((j) => j.getName())
  const joint = (name: string) => {
    const i = bones.indexOf(name)
    if (i < 0) throw Error('Missing player bone ' + name)
    return i
  }
  const buffer = root.listBuffers()[0]
  const primitives = source.listMeshes().flatMap((m) => m.listPrimitives())
  const lookup = (name: string) => {
    const part = primitives.find((p) => p.getMaterial()?.getName() === name)
    if (!part) throw Error('Missing character surface ' + name)
    return part
  }
  for (const name of Object.keys(parts) as Part[]) {
    const part = lookup(path ? parts[name] : name)
    const src = part.getMaterial()!
    const mat = player
      .createMaterial(name)
      .setBaseColorFactor(src.getBaseColorFactor())
      .setDoubleSided(src.getDoubleSided())
      .setMetallicFactor(0)
      .setRoughnessFactor(name.startsWith('ArjunEye') ? 0.41 : name === 'ArjunHead' ? 0.68 : 0.79)
    for (const slot of ['color', 'normal'] as const) {
      const texture = slot === 'color' ? src.getBaseColorTexture() : src.getNormalTexture()
      if (!texture) continue
      const map = player
        .createTexture(name + ' ' + slot)
        .setMimeType(texture.getMimeType())
        .setImage(texture.getImage()!)
      if (slot === 'color') mat.setBaseColorTexture(map)
      else mat.setNormalTexture(map).setNormalScale(src.getNormalScale())
    }
    const out = player.createPrimitive().setMaterial(mat)
    const mesh = player.createMesh(name).addPrimitive(out)
    rig.addChild(player.createNode(name).setMesh(mesh).setSkin(skin))
    if (!path) {
      // Already fitted source. Preserve the complete set of exported vertex attributes.
      const copy = (a: Accessor) =>
        player
          .createAccessor()
          .setBuffer(buffer)
          .setType(a.getType())
          .setArray(a.getArray()!)
          .setNormalized(a.getNormalized())
      for (const key of part.listSemantics()) out.setAttribute(key, copy(part.getAttribute(key)!))
      out.setIndices(copy(part.getIndices()!))
      continue
    }
    const positions: number[] = [],
      normals: number[] = [],
      coords: number[] = [],
      joints: number[] = [],
      weights: number[] = [],
      indices: number[] = []
    const p = new Vector3(),
      n = new Vector3()
    const xyz = part.getAttribute('POSITION')!,
      normal = part.getAttribute('NORMAL')!,
      uv = part.getAttribute('TEXCOORD_0')!
    const srcIndices = part.getIndices()!.getArray()!
    // Keep the facial mesh intact. Compact the body to the visible arms,
    // leaving a small overlap underneath each rolled cuff.
    const remap = new Map<number, number>()
    function vertex(i: number) {
      const existing = remap.get(i)
      if (existing !== undefined) return existing
      const id = positions.length / 3
      remap.set(i, id)
      p.fromArray(xyz.getElement(i, []))
      n.fromArray(normal.getElement(i, []))
      if (name === 'ArjunArms') {
        fitArm(p, n)
        const side = p.x < 0 ? 'R' : 'L'
        const follow = 1 - smoothstep(p.y, 0.99, 1.11)
        joints.push(joint('arm' + side), joint('elbow' + side), 0, 0)
        weights.push(1 - follow, follow, 0, 0)
      } else {
        // Tuck the flared base of the original neck inside the shirt collar.
        const taper = 0.78 + 0.22 * smoothstep(p.y, 1.515, 1.565)
        p.set(-p.x * taper, p.y - 0.065, -p.z * taper - 0.012)
        n.set(-n.x, n.y, -n.z)
        const follow = smoothstep(p.y, 1.454, 1.514)
        joints.push(joint('spine'), joint('head'), 0, 0)
        weights.push(1 - follow, follow, 0, 0)
      }
      positions.push(...p.toArray())
      normals.push(...n.toArray())
      coords.push(...uv.getElement(i, []))
      return id
    }
    for (let k = 0; k < srcIndices.length; k += 3) {
      const a = srcIndices[k],
        b = srcIndices[k + 1],
        c = srcIndices[k + 2]
      if (name === 'ArjunArms' && [a, b, c].some((i) => Math.abs(xyz.getElement(i, [])[0]) < 0.372))
        continue
      indices.push(vertex(a), vertex(b), vertex(c))
    }
    const attr = (type: 'VEC2' | 'VEC3' | 'VEC4' | 'SCALAR', values: Float32Array | Uint16Array) =>
      player.createAccessor().setBuffer(buffer).setType(type).setArray(values)
    out
      .setAttribute('POSITION', attr('VEC3', new Float32Array(positions)))
      .setAttribute('NORMAL', attr('VEC3', new Float32Array(normals)))
      .setAttribute('TEXCOORD_0', attr('VEC2', new Float32Array(coords)))
      .setAttribute('JOINTS_0', attr('VEC4', new Uint16Array(joints)))
      .setAttribute('WEIGHTS_0', attr('VEC4', new Float32Array(weights)))
      .setIndices(attr('SCALAR', new Uint16Array(indices)))
  }
  const face = root.listMeshes().find((m) => m.getName() === 'ArjunHead')!
  const hair = addHair(player, face.listPrimitives()[0], joint('head'))
  rig.addChild(player.createNode('ArjunHair').setMesh(hair).setSkin(skin))
  const arms = root.listMeshes().find((m) => m.getName() === 'ArjunArms')!
  grip(player, arms.listPrimitives()[0])
  arms.setWeights([0])
  root.getAsset().extras = {
    ...credits,
    changes:
      'Head, neck, eye surfaces, lashes, forearms and hands fitted to the Echoes of Kerala skeleton and explorer outfit. Added swept hair and a short beard. Original Mixamo animation replaced with game clips.',
  }
}
