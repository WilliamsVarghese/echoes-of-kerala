import { readFile, writeFile } from 'node:fs/promises'
import { compressModel } from './compress.ts'
import { checkRelease } from './release.ts'

await checkRelease('dist')

// Vite copied the uncompressed source into dist. Only replace that copy when
// encoding reduces the transfer size. The source and developer preview stay editable.
const path = new URL('../dist/assets/characters/arjun.glb', import.meta.url)
const input = await readFile(path)
const output = await compressModel(input)
if (output.byteLength < input.byteLength) {
  await writeFile(path, output)
  console.log('Production Arjun GLB', input.length, '→', output.byteLength, 'bytes')
}
