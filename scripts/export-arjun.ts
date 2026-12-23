import { portrait } from './portrait.ts'
import { residentRig } from '../src/life/VillagerView.ts'
import { villageResidents } from '../src/life/residents.ts'
import { compressModel } from './compress.ts'
import { NodeIO } from '@gltf-transform/core'
import { readFile, writeFile } from 'node:fs/promises'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { explorer } from './explorer.ts'
import { dressArjun } from './indian-teenager.ts'

// Three's binary exporter reads Blob results through FileReader in browsers.
class BinaryReader {
  result?: ArrayBuffer
  onloadend?: () => void
  async readAsArrayBuffer(blob: Blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend?.()
  }
}
if (typeof FileReader === 'undefined') Object.assign(globalThis, { FileReader: BinaryReader })
const { scene, animations } = explorer()
const binary = await new GLTFExporter().parseAsync(scene, { binary: true, animations })
if (!(binary instanceof ArrayBuffer)) throw Error('Expected binary glTF')
const io = new NodeIO()
const player = await io.readBinary(new Uint8Array(binary))
const atlas = player
  .createTexture('Olive explorer')
  .setMimeType('image/jpeg')
  .setImage(await readFile(new URL('./explorer.jpg', import.meta.url)))
player.getRoot().listMaterials()[0].setBaseColorTexture(atlas)
const target = new URL('../public/assets/characters/arjun.glb', import.meta.url)
await dressArjun(player, process.argv[2], target)
const glb = await io.writeBinary(player)
await writeFile(target, glb)
console.log(
  'Exported Arjun',
  glb.byteLength,
  'bytes',
  animations.map((a) => a.name),
)
for (const [index, person] of villageResidents.entries()) {
  const model = residentRig({ person, index }, portrait)
  const bytes = await new GLTFExporter().parseAsync(model, { binary: true })
  if (!(bytes instanceof ArrayBuffer)) throw Error('Resident export failed')
  const optimized = await compressModel(new Uint8Array(bytes))
  await writeFile(
    new URL('../public/assets/characters/' + person.name + '.glb', import.meta.url),
    optimized,
  )
  console.log(person.name, optimized.byteLength)
}
