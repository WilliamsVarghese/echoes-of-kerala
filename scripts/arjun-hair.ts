import type { Document, Primitive } from '@gltf-transform/core'
import { crc32, deflateSync } from 'node:zlib'
import { MathUtils, Vector3 } from 'three'

const { smoothstep } = MathUtils

// A small strand cutout shared by the entire groom. Build the embedded RGBA
// PNG offline so hair needs neither a runtime shader nor a separate download.
function strands(random: () => number) {
  const width = 256,
    height = 256,
    stride = width * 4 + 1
  const pixels = Buffer.alloc(stride * height)
  for (let i = 0; i < 64; i++) {
    const short = i >= 50
    const root = short ? (i - 56.5) * 7.2 : (random() - 0.5) * 106
    const length = (0.56 + random() * 0.43) * height
    const curl = random() * 11 - 5
    const shade = (short ? 38 : 24) + random() ** 2 * 50
    for (let y = 0; y < length; y++) {
      const t = y / length
      const center = (short ? 192 : 64) + root * (1 - t * 0.28) + Math.sin(t * 5) * curl
      const radius = short ? 2.9 * (1 - t ** 2) * (0.32 + 0.68 * smoothstep(t, 0, 0.22)) : 2.6 - 2.1 * t
      for (let x = Math.ceil(center - radius); x <= center + radius; x++) {
        const at = y * stride + 1 + 4 * x
        const base = short ? 1 - smoothstep(t, 0.0, 0.61) : 0
        const value = shade * (0.48 + 0.52 * Math.sin(t * 2.6)) + base * 98
        pixels[at] = value
        pixels[at + 1] = value * (0.87 - base * 0.21)
        pixels[at + 2] = value * (0.8 - base * 0.32)
        pixels[at + 3] = 255
      }
    }
  }
  const chunk = (name: string, data: Buffer) => {
    const bytes = Buffer.alloc(data.length + 12)
    bytes.writeUInt32BE(data.length)
    bytes.write(name, 4)
    data.copy(bytes, 8)
    bytes.writeUInt32BE(crc32(bytes.subarray(4, -4)), bytes.length - 4)
    return bytes
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = 6
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(pixels)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// Work in millimetres in the fitted bind pose. Sample the actual surface
// triangles by area so the dense mouth topology doesn't bias the distribution.
export function addHair(doc: Document, face: Primitive, head: number) {
  let seed = 794
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const pos: number[] = [],
    norm: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  const root = doc.getRoot()
  const texture = doc.createTexture('Dark strands').setMimeType('image/png').setImage(strands(random))
  const material = doc
    .createMaterial('ArjunHair')
    .setBaseColorTexture(texture)
    .setAlphaMode('MASK')
    .setAlphaCutoff(0.31)
    .setDoubleSided(true)
    .setMetallicFactor(0)
    .setRoughnessFactor(0.69)

  function tuft(
    p: Vector3,
    n: Vector3,
    flow: Vector3,
    length: number,
    width: number,
    lift: number,
    steps: number,
  ) {
    flow.projectOnPlane(n).normalize()
    const across = flow.clone().cross(n).normalize()
    const bend = (random() - 0.5) * width
    const start = pos.length / 3
    for (let s = 0; s <= steps; s++) {
      const t = s / steps
      const h = lift * Math.sin(t * 2.05) - (steps === 1 ? 0.12 : 0.45) - (length * t) ** 2 / 210
      const center = p
        .clone()
        .addScaledVector(flow, length * t)
        .addScaledVector(n, h)
        .addScaledVector(across, bend * Math.sin(t * 4))
      const normal = n
        .clone()
        .addScaledVector(flow, (t * length) / 100)
        .normalize()
      for (const side of [-1, 1]) {
        const v = center
          .clone()
          .addScaledVector(across, side * width * (steps === 1 ? 0.36 + 0.14 * t : 0.5 - 0.17 * t))
        pos.push(v.x / 1000, v.y / 1000, v.z / 1000)
        norm.push(normal.x, normal.y, normal.z)
        uv.push((side < 0 ? 0 : 0.5) + (steps === 1 ? 0.5 : 0), t)
      }
      const k = start + 2 * s
      if (s) idx.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
  }
  const indices = face.getIndices()!.getArray()!
  const vectors = (key: string, scale: number) => {
    const a = face.getAttribute(key)!
    return Array.from({ length: a.getCount() }, (_, i) =>
      new Vector3().fromArray(a.getElement(i, [])).multiplyScalar(scale),
    )
  }
  const vertices = vectors('POSITION', 1000),
    normals = vectors('NORMAL', 1)
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      c = indices[i + 2]
    const area =
      vertices[b].clone().sub(vertices[a]).cross(vertices[c].clone().sub(vertices[a])).length() / 2
    const count = Math.floor(area / (vertices[a].y < 1615 ? 3.3 : 6) + random())
    for (let j = 0; j < count; j++) {
      const r = Math.sqrt(random()),
        s = random()
      const interpolate = (v: Vector3[]) =>
        v[a]
          .clone()
          .multiplyScalar(1 - r)
          .addScaledVector(v[b], r * s)
          .addScaledVector(v[c], r * (1 - s))
      const p = interpolate(vertices)
      const x = Math.abs(p.x),
        y = p.y,
        z = p.z,
        side = Math.sign(p.x)
      const n = interpolate(normals).normalize()
      const jitter = random() - 0.5
      // Follow the source hairline from the nape around the ears to the quiff.
      const hairline = 1554 + 65 * smoothstep(-z, -68, -20) + 57 * smoothstep(-z, 15, 106)
      if (y > hairline + jitter * 5) {
        if (random() > (vertices[a].y < 1615 ? 0.021 : 0.085)) continue
        const top = smoothstep(y, 1650, 1710)
        const fringe = smoothstep(-z, 50, 110) * smoothstep(y, 1660, 1695)
        const flow = new Vector3(1.15 * top + jitter * 0.27, top - 1 + fringe * 1.05, 0.38 + top * 0.52)
        if (z < -76) flow.y = Math.max(0.55, flow.y)
        const length = (14 + 26 * top - 6 * fringe) * (0.85 + 0.35 * random())
        tuft(
          p,
          n,
          flow,
          length,
          13 + random() * 7,
          (6 + 10 * top + 4 * fringe) * (0.7 + 0.52 * random()),
          3,
        )
        continue
      }
      // Fade the short beard into the sideburns. Leave the lips, ears and
      // throat clear, and comb a narrow moustache outwards from the centre.
      if (y < 1499 || y > 1609 || z > -42 || x > 78) continue
      const jawline = 1534 + 29 * smoothstep(x, 18, 57) + 49 * smoothstep(z, -105, -45)
      const chin = 1 - smoothstep(x, 15, 37)
      const upperLip = 1558 - 0.012 * x * x
      const moustache = x < 30 && y > upperLip && y < upperLip + 9 && z < -119
      const beard = y < jawline + jitter * 13 && z < -86 + 44 * smoothstep(y, 1502, 1564)
      if (!moustache && !beard) continue
      if (random() > (moustache ? 1 : 0.92 - 0.35 * smoothstep(y - jawline, -17, 4))) continue
      const flow = new Vector3((moustache ? side * 0.82 : -0.26 * side) + jitter * 0.6, -1, -0.32)
      const size = (0.72 + random() * 0.48) * (moustache ? 0.77 : 1 + chin * 0.18)
      tuft(p, n, flow, 7.2 * size, 4.4 * size, 2.55 * size, 1)
    }
  }
  if (pos.length / 3 > 65535) throw Error('Arjun hair exceeded the 16-bit vertex budget')
  const joints = new Uint8Array((pos.length / 3) * 4),
    weights = new Uint8Array(joints.length)
  for (let i = 0; i < joints.length; i += 4) {
    joints[i] = head
    weights[i] = 255
  }
  const attr = (
    type: 'VEC2' | 'VEC3' | 'VEC4' | 'SCALAR',
    data: Float32Array | Uint16Array | Uint8Array,
  ) => doc.createAccessor().setBuffer(root.listBuffers()[0]).setType(type).setArray(data)
  const surface = doc
    .createPrimitive()
    .setMaterial(material)
    .setAttribute('POSITION', attr('VEC3', new Float32Array(pos)))
    .setAttribute('NORMAL', attr('VEC3', new Float32Array(norm)))
    .setAttribute('TEXCOORD_0', attr('VEC2', new Float32Array(uv)))
    .setAttribute('JOINTS_0', attr('VEC4', joints))
    .setAttribute('WEIGHTS_0', attr('VEC4', weights).setNormalized(true))
    .setIndices(attr('SCALAR', new Uint16Array(idx)))
  return doc.createMesh('ArjunHair').addPrimitive(surface)
}
