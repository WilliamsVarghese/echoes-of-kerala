// Offline only. The landmarks are specific to the supplied static guest and
// 1080 x 1080 Tripo frame. No photo or additional shader is loaded by the game.
import { crc32, deflateSync } from 'node:zlib'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression } from '@gltf-transform/extensions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import { BufferAttribute, BufferGeometry, MathUtils, Vector3, TorusGeometry } from 'three'

const [source, reference, anatomy, output] = process.argv.slice(2)
if (!output)
  throw Error('Expected original guest.glb, turntable-frame.jpg, MakeHuman base.obj and output GLB path')
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready])
const io = new NodeIO().registerExtensions([EXTMeshoptCompression]).registerDependencies({
  'meshopt.decoder': MeshoptDecoder,
  'meshopt.encoder': MeshoptEncoder,
})
const doc = await io.read(source)
const part = doc
  .getRoot()
  .listMeshes()
  .find((m) => m.getName() === 'Portrait')!
  .listPrimitives()[0]
const atlas = part.getMaterial()!.getBaseColorTexture()!
const pos = part.getAttribute('POSITION')!
const uv = part.getAttribute('TEXCOORD_0')!
const index = part.getIndices()!
if (pos.getCount() !== 26625 || index.getCount() !== 121440)
  throw Error('Expected the original, optimized guest from import-guest.ts')

// Windows system codecs for JPEG/PNG byte I/O. All coordinates below refer
// to the original UV charts, with glTF's origin at the upper left.
function codec(bytes: Uint8Array, width: number, height: number) {
  return execFileSync(
    'pwsh',
    [
      '-NoProfile',
      '-NonInteractive',
      '-Command',
      `
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$stream=[IO.MemoryStream]::new()
[Console]::OpenStandardInput().CopyTo($stream)
$stream.Position=0
$out=[Console]::OpenStandardOutput()
$rect=[Drawing.Rectangle]::new(0,0,${width},${height})
$src=[Drawing.Bitmap]::new($stream)
 if($src.Width -ne ${width} -or $src.Height -ne ${height}){throw 'Unexpected input resolution'}
 $data=$src.LockBits($rect,'ReadOnly','Format32bppArgb')
 $buffer=[byte[]]::new(${width * height * 4})
 [Runtime.InteropServices.Marshal]::Copy($data.Scan0,$buffer,0,$buffer.Length)
 $src.UnlockBits($data)
 $out.Write($buffer,0,$buffer.Length)`,
    ],
    { input: bytes, maxBuffer: 24 * 1024 ** 2 },
  )
}
const size = 2048
const original = atlas.getImage()!
const base = codec(original, size, size)
const pixels = Buffer.from(base)
const plate = codec(readFileSync(reference), 1080, 1080)
const { lerp, smoothstep: step, clamp } = MathUtils
const points = Array.from({ length: pos.getCount() }, (_, i) =>
  new Vector3().fromArray(pos.getElement(i, [])),
)
const texcoords = Array.from(uv.getArray()!)
const indices = Array.from(index.getArray()!)
// Orthographic measurements in the model's bind pose. The roll of the
// original head is baked into the mesh.
const sx = (p: Vector3) => 330 + p.x * 1200
const sy = (p: Vector3) => 1200 * (1.77 - p.y)
function sample(u: number, v: number, channel: number) {
  const x = Math.floor(u),
    y = Math.floor(v)
  const i = (y * 1080 + x) * 4 + channel
  return lerp(lerp(plate[i], plate[i + 4], u - x), lerp(plate[i + 4320], plate[i + 4324], u - x), v - y)
}
const bell = (x: number, y: number) => Math.exp(-x * x - y * y)
function repair(i: number, x: number, y: number, z: number) {
  const a = (x - 326) * 0.96 + (y - 247) * 0.28,
    b = (y - 247) * 0.96 - (x - 326) * 0.28
  // Preserve the hairline, temples, ears, side planes and jaw boundary.
  const coverage = step(z, 0.054, 0.105) * (1 - step(Math.hypot(a / 107, (b - 9) / 136), 0.57, 1))
  if (!coverage) return
  const u = 535 + (x - 321.5) * 0.69
  const v = 367 + (y - 247) * 0.69
  const eye = bell((Math.abs(a) - 45) / 29, b / 21)
  // Both pupils in the source frame contain a broad, baked-in reflection.
  // Align the finer iris detail to the rolled eyelid axes on the mesh.
  const uEye = a - (a < 0 ? -51 : 41)
  const vEye = b - (a < 0 ? 1.4 : 1.2)
  const lid = Math.max(0, 1 - (uEye / 18.6) ** 2)
  const opening = step(lid, 0.03, 0.38) * (1 - step(Math.abs(vEye + 0.8), 4.7 * lid, 4.7 * lid + 1.9))
  const iris = Math.hypot(uEye + 0.4, vEye + 1.4)
  const glint = bell((uEye + 3.2) / 1.5, (vEye + 2.8) / 1.25)
  for (let c = 0; c < 3; c++) {
    // Retain local detail while softening the lighting baked into the two
    // cheeks, so the room light doesn't blow out the brighter eye.
    const value = sample(u, v, c)
    const low =
      (sample(u - 1.4, v, c) + sample(u + 1.4, v, c) + sample(u, v - 1.4, c) + sample(u, v + 1.4, c)) *
      0.25
    const neutral = value * 0.88 + [-9, -1, 2][c] + (value - low) * (0.52 + 0.65 * eye) + a * 0.085
    const shade = bell((a - 77) / 48, (b - 36) / 56) * step(coverage, 0, 0.25)
    const old = lerp(base[4 * i + c], [105, 137, 202][c], shade * 0.75)
    const white = [136, 151, 169][c] * (0.69 + vEye * 0.023)
    const brown = [25, 34, 55][c] * step(iris, 2.5, 5) * (1 - step(iris, 6, 8))
    const detail = lerp(12 + brown, white, step(iris, 7.4, 9.5)) + glint * 136
    const lash = bell((vEye + 5.2 * lid + 1.25) / 1.35, uEye / 20) * step(lid, 0, 0.18)
    const restored = lerp(lerp(neutral, detail, opening * 0.85), [22, 21, 30][c], 0.64 * lash)
    pixels[4 * i + c] = clamp(
      Math.round(lerp(old, restored, coverage * (0.98 - 0.43 * step(b, 34, 82)))),
      0,
      255,
    )
  }
}
// Rasterize in UV space, including a small gutter to prevent dark seams
// at chart boundaries when mipmapped.
const covered = new Float32Array(size * size).fill(-10)
for (let t = 0; t < indices.length; t += 3) {
  const i = indices[t],
    j = indices[t + 1],
    k = indices[t + 2]
  const a = points[i],
    b = points[j],
    c = points[k]
  if (a.y < 1.4 || a.z < 0.009 || Math.abs(a.x) > 0.16) continue
  const u = texcoords[i * 2] * size - 0.5,
    v = texcoords[i * 2 + 1] * size - 0.5
  const dx = texcoords[j * 2] * size - 0.5 - u,
    dy = texcoords[j * 2 + 1] * size - 0.5 - v
  const ex = texcoords[k * 2] * size - 0.5 - u,
    ey = texcoords[k * 2 + 1] * size - 0.5 - v
  const det = dx * ey - dy * ex
  if (Math.abs(det) < 0.001) continue
  for (
    let y = Math.max(0, Math.floor(v + Math.min(0, dy, ey)) - 1);
    y <= Math.min(size - 1, v + Math.max(0, dy, ey) + 2);
    y++
  )
    for (
      let x = Math.max(0, Math.floor(u + Math.min(0, dx, ex)) - 1);
      x <= Math.min(size - 1, u + Math.max(0, dx, ex) + 2);
      x++
    ) {
      const s = ((x - u) * ey - (y - v) * ex) / det,
        r = ((y - v) * dx - (x - u) * dy) / det,
        q = 1 - s - r
      const margin = Math.min(s, r, q)
      const id = y * size + x
      if (margin < -0.6 || margin <= covered[id]) continue
      covered[id] = margin
      pixels.writeUInt32LE(base.readUInt32LE(4 * id), 4 * id)
      const p = new Vector3().addScaledVector(a, q).addScaledVector(b, s).addScaledVector(c, r)
      repair(id, sx(p), sy(p), p.z)
    }
}
// Keep the RGB8 PNG format. A row predictor before DEFLATE keeps the
// lossless 2K atlas in the original transfer budget.
const stride = size * 3 + 1
const scanlines = Buffer.alloc(stride * size)
for (let row = 0; row < size; row++) {
  const start = row * stride
  scanlines[start] = 1
  for (let x = 0; x < size; x++)
    for (let c = 0; c < 3; c++) {
      const offset = (row * size + x) * 4 + 2 - c
      scanlines[start + 1 + 3 * x + c] = pixels[offset] - (x ? pixels[offset - 4] : 0)
    }
}
const data = deflateSync(scanlines, { level: 9 })
const chunk = Buffer.alloc(data.length + 12)
chunk.writeUInt32BE(data.length)
chunk.write('IDAT', 4)
data.copy(chunk, 8)
chunk.writeUInt32BE(crc32(chunk.subarray(4, -4)), chunk.length - 4)
if (original[25] !== 2 || original[24] !== 8) throw Error('Expected RGB8 atlas')
atlas.setImage(Buffer.concat([original.subarray(0, 33), chunk, original.subarray(-12)]))

// The scan welded the forearms to the temples. Bring the wrists back
// toward the hands and restore a cheek and jaw plane below each temple.
for (const p of points) {
  const x = sx(p),
    y = sy(p)
  const a = (x - 326) * 0.96 + (y - 247) * 0.28,
    b = (y - 247) * 0.96 - (x - 326) * 0.28
  const face =
    step(p.z, 0.07, 0.112) *
    (1 - step(Math.abs(a), 74, 103)) *
    step(y, 150, 184) *
    (1 - step(y, 361, 392))
  const arm =
    step(Math.abs(p.x - 0.009), 0.059, 0.104) *
    (1 - step(Math.abs(p.x), 0.13, 0.26)) *
    step(p.y, 1.525, 1.565) *
    (1 - step(p.y, 1.611, 1.653))
  p.z -= 0.109 * arm * clamp((p.z + 0.086) / 0.21, 0, 1)
  const eyes = bell((a - (a < 0 ? -51 : 41)) / 18, b / 8)
  const brow = bell((Math.abs(a) - 43) / 33, (b + 20) / 12)
  const cheek = bell((Math.abs(a) - 53) / 26, (b - 29) / 24)
  const lips = bell(a / 30, (b - 91) / 6) + 0.7 * bell(a / 26, (b - 81) / 5)
  p.z +=
    face *
    (0.0045 * eyes + 0.0025 * brow + 0.004 * cheek + 0.002 * lips - 0.002 * bell(a / 24, (b - 86) / 2))
  // Lift the downward tilt a little, anchoring the change at the neck.
  const head =
    step(p.y, 1.427, 1.536) * (1 - step(Math.abs(p.x - 0.006), 0.068, 0.11)) * step(p.z, -0.033, 0.088)
  const dy = p.y - 1.565,
    dz = p.z - 0.025
  p.y += head * 0.083 * dz
  p.z -= head * 0.083 * dy
}
// Tucked hair behind the ears closes the through-hole beneath the crown.
// Each row is height, centre X, half-width, front and back depth in mm.
const rows = [
  [1466, 0, 30, 0, -64],
  [1506, 5, 72, 30, -100],
  [1546, 10, 91, 43, -120],
  [1588, 17, 98, 58, -121],
  [1620, 23, 92, 55, -107],
  [1655, 29, 75, 36, -84],
  [1686, 37, 42, 15, -51],
  [1695, 38, 10, 6, -18],
]
const start = points.length
const strands = 72
for (const [j, [y, x, w, front, back]] of rows.entries()) {
  for (let i = 0; i < strands; i++) {
    const t = (i / strands) * 2 * Math.PI
    const width = w + Math.sin(19 * t + j * 0.7) * 1.1
    points.push(
      new Vector3(
        x + width * Math.sin(t),
        y - 9 * Math.sin(t),
        lerp(back, front, 0.5 + 0.5 * Math.cos(t)),
      ).multiplyScalar(0.001),
    )
    texcoords.push((1513 + 3 * Math.sin(t)) / size, (107 + (j - 4) * 0.63) / size)
    if (!j) continue
    const a = start + (j - 1) * strands + i,
      b = start + (j - 1) * strands + ((i + 1) % strands)
    indices.push(a, b, b + strands, a, b + strands, a + strands)
  }
}

// Fit both ear rims from the same CC0 MakeHuman body as the other NPCs.
// The input OBJ contains helpers after the 'body' group, which we exclude.
const baseMesh = readFileSync(anatomy, 'utf8')
if (!baseMesh.includes('explicitly released as CC0')) throw Error('Expected the CC0 MakeHuman mesh')
const ears = new Map<number, Vector3>()
const earFaces: number[][] = []
let vertex = 0,
  body = false
for (const line of baseMesh.split(/\r?\n/)) {
  if (line.startsWith('g ')) body = line.trim() === 'g body'
  if (line.startsWith('v ')) {
    const [, x, y, z] = line.split(/\s+/).map(Number)
    vertex++
    if (x > 0.655 && x < 0.899 && y > 6.834 && y < 7.415 && z > 0.27 && z < 0.645)
      ears.set(vertex, new Vector3(x, y, z))
  }
  if (body && line.startsWith('f ')) {
    const face = line
      .trim()
      .split(/\s+/)
      .slice(1)
      .map((n) => parseInt(n))
    if (face.every((i) => ears.has(i))) earFaces.push(face)
  }
}
if (earFaces.length < 100) throw Error('MakeHuman ear topology changed')
const gold = doc
  .getRoot()
  .listMeshes()
  .find((m) => m.getName() === 'Antique gold')!
  .listPrimitives()[0]
const goldP = Array.from(gold.getAttribute('POSITION')!.getArray()!)
const goldN = Array.from(gold.getAttribute('NORMAL')!.getArray()!)
const goldUV = Array.from(gold.getAttribute('TEXCOORD_0')!.getArray()!)
const goldI = Array.from(gold.getIndices()!.getArray()!)
for (const side of [-1, 1]) {
  const ids = new Map<number, number>()
  const cy = 1.563 - side * 0.021
  const cz = 0.07 + side * 0.015
  const cx = 0.002 + side * 0.082
  for (const face of earFaces) {
    const mapped = face.map((id) => {
      if (!ids.has(id)) {
        const { x, y, z } = ears.get(id)!
        const rim =
          (x - 0.746) * 0.116 -
          0.014 * step(Math.abs(y - 7.127), 0.17, 0.26) -
          0.023 * step(z, 0.525, 0.635)
        ids.set(id, points.length)
        points.push(
          new Vector3(
            cx + side * (rim - 0.048 * (z - 0.46)),
            cy + (y - 7.12) * 0.119,
            cz + (z - 0.46) * 0.1 + rim * 0.52,
          ),
        )
        texcoords.push((666 + 10 * (x - 0.74)) / size, (331 - 8 * (y - 7.12)) / size)
      }
      return ids.get(id)!
    })
    if (side < 0) mapped.reverse()
    for (let j = 2; j < mapped.length; j++) indices.push(mapped[0], mapped[j - 1], mapped[j])
  }
  // The small hoops share the existing jewellery material and draw call.
  const hoop = new TorusGeometry(0.0074, 0.00136, 8, 24)
  hoop.rotateY(side * 0.76)
  hoop.translate(cx + side * 0.0005, cy - 0.026, cz + 0.007)
  const offset = goldP.length / 3
  for (const i of hoop.index!.array) goldI.push(offset + i)
  goldP.push(...hoop.attributes.position.array)
  goldN.push(...hoop.attributes.normal.array)
  goldUV.push(...hoop.attributes.uv.array)
}
gold.getAttribute('POSITION')!.setArray(Float32Array.from(goldP))
gold.getAttribute('NORMAL')!.setArray(Float32Array.from(goldN))
gold.getAttribute('TEXCOORD_0')!.setArray(Float32Array.from(goldUV))
gold.getIndices()!.setArray(Uint16Array.from(goldI))

const geometry = new BufferGeometry()
geometry.setAttribute(
  'position',
  new BufferAttribute(Float32Array.from(points.flatMap((p) => p.toArray())), 3),
)
geometry.setIndex(indices)
geometry.computeVertexNormals()
// Share shading normals across coincident UV edges.
const key = (p: Vector3) =>
  p
    .toArray()
    .map((v) => v.toFixed(6))
    .join('/')
const shared = new Map<string, Vector3>()
const normal = part.getAttribute('NORMAL')!

for (const [i, p] of points.entries()) {
  if (p.y < 1.41 || Math.abs(p.x) > 0.27) continue
  const k = key(p)
  if (!shared.has(k)) shared.set(k, new Vector3())
  shared.get(k)!.add(new Vector3().fromBufferAttribute(geometry.attributes.normal, i))
}
// Average over nearby skin as well as exact matches. The scan has slivers
// and nearly coincident points on opposite sides of several UV seams.
// Keep the new earrings, ear rims and folds out of the smoothing kernel.
const skin = points.slice(0, start).flatMap((p, i) => {
  if (p.y < 1.43 || p.y > 1.72 || p.z < 0.032 || Math.abs(p.x) > 0.135) return []
  const n = new Vector3().fromBufferAttribute(geometry.attributes.normal, i)
  return n.z < -0.15 ? [] : [{ p, n }]
})
function smooth(p: Vector3, n: Vector3) {
  const amount =
    step(p.z, 0.045, 0.091) *
    step(p.y, 1.435, 1.48) *
    (1 - step(p.y, 1.67, 1.71)) *
    (1 - step(Math.abs(p.x), 0.09, 0.118))
  if (amount === 0) return n
  const average = new Vector3()
  for (const v of skin) {
    const d = p.distanceToSquared(v.p)
    if (d < 0.028 ** 2) average.addScaledVector(v.n, Math.exp(-d / 0.01 ** 2))
  }
  if (average.lengthSq() < 0.00001) return n
  return n.lerp(average.normalize(), amount).normalize()
}
const normals = points.flatMap((p, i) => {
  const n = shared.get(key(p))
  if (!n || n.lengthSq() < 1e-9) return i < normal.getCount() ? normal.getElement(i, []) : [0, 0, 1]
  const blend = step(p.y, 1.425, 1.49) * (1 - step(Math.abs(p.x), 0.226, 0.26))
  return i >= normal.getCount()
    ? n.normalize().toArray()
    : new Vector3()
        .fromArray(normal.getElement(i, []))
        .lerp(smooth(p, n.clone().normalize()), blend)
        .normalize()
        .toArray()
})
pos.setArray(geometry.attributes.position.array as Float32Array)
normal.setArray(Float32Array.from(normals))
uv.setArray(Float32Array.from(texcoords))
index.setArray(Uint16Array.from(indices))
doc
  .createExtension(EXTMeshoptCompression)
  .setRequired(true)
  .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE })
const model = await io.writeBinary(doc)
writeFileSync(output, model)
console.log('Guest size', model.byteLength)
