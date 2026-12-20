import { portrait } from './portrait.ts'
import { residentRig } from '../src/life/VillagerView.ts'
import { residents } from '../src/life/residents.ts'
import { compressModel } from './compress.ts'
import { writeFile } from 'node:fs/promises'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { createArjun } from '../src/player/arjunRig.ts'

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
const { scene, animations } = createArjun(portrait)
const binary = await new GLTFExporter().parseAsync(scene, { binary: true, animations })
if (!(binary instanceof ArrayBuffer)) throw Error('Expected binary glTF')
await writeFile(
  new URL('../public/assets/characters/arjun.glb', import.meta.url),
  new Uint8Array(binary),
)
console.log(
  'Exported Arjun',
  binary.byteLength,
  'bytes',
  animations.map((a) => a.name),
)
for (const [index, person] of residents.entries()) {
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
