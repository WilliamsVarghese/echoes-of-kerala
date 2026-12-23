import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { installBake, readBake } from '../scripts/colab.ts'

const names = ['ground497.r8', 'kerala-water-305.rg']
const shipped = names.map((name) => readFileSync(join('public/assets/surfaces', name)))
function fixture(bytes = Buffer.concat(shipped)) {
  const hash = createHash('sha256').update(bytes).digest('hex')
  const text = ['KERALA_T4_V1:', '1'.repeat(32), ':Tesla T4:', hash, ':', bytes.toString('base64')]
  const output = { output_type: 'display_data', data: { 'text/plain': text } }
  return JSON.stringify({ cells: [{ cell_type: 'code', outputs: [output] }] })
}

test('a clean notebook has no result and a saved Jupyter output restores the exact tile bytes', () => {
  assert.equal(readBake(readFileSync('scripts/Kerala_T4.ipynb', 'utf8')), undefined)
  assert.deepEqual(readBake(fixture())?.tiles, shipped)
  const notebook = JSON.parse(fixture())
  const data = notebook.cells[0].outputs[0].data
  data['text/plain'] = data['text/plain'].join('')
  assert.deepEqual(readBake(JSON.stringify(notebook))?.tiles, shipped)
  notebook.cells[0].outputs.push({ output_type: 'error' })
  assert.throws(() => readBake(JSON.stringify(notebook)), /Colab reported/)
})

test('wrong GPU, corrupted, truncated or flat output is rejected before import', () => {
  assert.throws(() => readBake(fixture().replace('Tesla T4', 'CPU')), /T4 device/)
  assert.throws(() => readBake(fixture().replace(/[a-f0-9]{64}/, '0'.repeat(64))), /checksum/)
  assert.throws(() => readBake(fixture(Buffer.alloc(128))), /tile length/)
  assert.throws(() => readBake(fixture(Buffer.alloc(196608))), /ground/)
  assert.throws(() => readBake(fixture(Buffer.concat([shipped[0], Buffer.alloc(131072)]))), /water/)
})

test('a failed local check restores both files and a successful import keeps both new files', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'kerala-test-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const folder = join(root, 'public/assets/surfaces')
  mkdirSync(folder, { recursive: true })
  const originals = [Buffer.from('previous ground'), Buffer.from('previous water')]
  names.forEach((name, i) => writeFileSync(join(folder, name), originals[i]))
  const current = () => names.map((name) => readFileSync(join(folder, name)))
  const result = readBake(fixture())!
  assert.throws(
    () =>
      installBake(root, result, () => {
        assert.deepEqual(current(), shipped)
        throw new Error('build failed')
      }),
    /build failed/,
  )
  assert.deepEqual(current(), originals)
  installBake(root, result, () => assert.deepEqual(current(), shipped))
  assert.deepEqual(current(), shipped)
})
