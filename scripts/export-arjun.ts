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
const { scene, animations } = createArjun()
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
