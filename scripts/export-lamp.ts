import * as T from 'three'
import { writeFile } from 'node:fs/promises'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { compressModel } from './compress.ts'

// A one-metre nilavilakku with turned brass stem, flared foot, five oil lips
// and a fluted finial. Its origin is the centre of the floor contact.
const scene = new T.Scene()
const brass = new T.MeshStandardMaterial({ color: 0xffc767, metalness: 0.56, roughness: 0.29 })
const flame = new T.MeshStandardMaterial({ color: 0xffc944, emissive: 0xff7c13, emissiveIntensity: 2 })
function turned(profile: number[][], steps = 20) {
  return new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    steps,
  )
}
const body: T.BufferGeometry[] = [
  turned([
    [0.001, 0],
    [0.154, 0],
    [0.16, 0.016],
    [0.158, 0.031],
    [0.126, 0.04],
    [0.126, 0.054],
    [0.096, 0.063],
    [0.064, 0.096],
    [0.046, 0.126],
    [0.076, 0.14],
    [0.08, 0.152],
    [0.045, 0.172],
    [0.026, 0.227],
    [0.021, 0.49],
    [0.034, 0.55],
    [0.046, 0.56],
    [0.04, 0.59],
    [0.032, 0.605],
    [0.057, 0.63],
    [0.049, 0.653],
    [0.04, 0.66],
    [0.068, 0.692],
    [0.137, 0.724],
    [0.154, 0.772],
    [0.152, 0.782],
    [0.139, 0.772],
    [0.128, 0.749],
    [0.051, 0.749],
    [0.04, 0.812],
    [0.061, 0.822],
    [0.044, 0.84],
    [0.039, 0.872],
    [0.016, 0.923],
    [0.001, 1],
  ]),
]
const flames: T.BufferGeometry[] = []
for (let i = 0; i < 5; i++) {
  const a = (i * Math.PI * 2) / 5
  body.push(
    new T.SphereGeometry(1, 8, 4).scale(0.034, 0.012, 0.057).translate(0, 0.772, 0.151).rotateY(a),
  )
  flames.push(
    turned(
      [
        [0, 0],
        [0.016, 0.014],
        [0.013, 0.04],
        [0.001, 0.083],
      ],
      7,
    )
      .translate(0, 0.78, 0.178)
      .rotateY(a),
  )
}
for (const [pieces, mat, name] of [
  [body, brass, 'TurnedBrass'],
  [flames, flame, 'Wicks'],
] as const) {
  const mesh = new T.Mesh(mergeGeometries(pieces), mat)
  mesh.name = name
  scene.add(mesh)
}
class Reader {
  result?: ArrayBuffer
  onloadend?: () => void
  async readAsArrayBuffer(blob: Blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend?.()
  }
}
if (typeof FileReader === 'undefined') Object.assign(globalThis, { FileReader: Reader })
const raw = await new GLTFExporter().parseAsync(scene, { binary: true })
if (!(raw instanceof ArrayBuffer)) throw Error('Lamp export failed')
const output = await compressModel(new Uint8Array(raw))
await writeFile(new URL('../public/assets/props/nilavilakku.glb', import.meta.url), output)
console.log('Nilavilakku', raw.byteLength, 'to', output.byteLength, 'bytes')
