import { readFile, writeFile } from 'node:fs/promises'
import { compressModel } from './compress.ts'

const [source, destination] = process.argv.slice(2)
if (!source?.toLowerCase().endsWith('.glb') || !destination?.toLowerCase().endsWith('.glb')) {
  throw Error('Usage: npm run optimize -- source.glb new-output.glb')
}
const input = await readFile(source)
const output = await compressModel(input)
// Never replace an artist's source file or an existing export.
await writeFile(destination, output, { flag: 'wx' })
console.log(source, input.byteLength, 'bytes →', destination, output.byteLength, 'bytes')
