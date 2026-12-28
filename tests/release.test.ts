import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { checkRelease } from '../scripts/release.ts'

test('public files have static hosting protections and no private release files', async () => {
  await checkRelease('public')
  const headers = await readFile('public/_headers', 'utf8')
  assert.match(headers, /script-src 'self' 'wasm-unsafe-eval'/)
  assert.doesNotMatch(headers, /'unsafe-eval'/)
  assert.match(headers, /X-Content-Type-Options: nosniff/)
})

test('release check rejects private files nested under assets and missing policies', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'kerala-release-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  await mkdir(join(root, 'assets'))
  await writeFile(join(root, '_headers'), '/*\n')
  await assert.rejects(checkRelease(root), /framing protection/)
  await writeFile(join(root, '_headers'), await readFile('public/_headers'))
  await writeFile(join(root, '.assetsignore'), 'private/')
  await checkRelease(root)
  for (const name of [
    '.assetsignore',
    '.env.production',
    '.dev.vars',
    'suma.local-abc.js',
    'data.key',
    'app.js.map',
    'old.bundle',
  ]) {
    const path = join(root, 'assets', name)
    await writeFile(path, '')
    await assert.rejects(checkRelease(root), /Private or development/)
    await rm(path)
  }
  await checkRelease(root)
})
