import { execFileSync, execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'

const notebook = 'scripts/Kerala_T4.local.ipynb'
const files = ['ground497.r8', 'kerala-water-305.rg']
const pixels = 256 * 256

type Output = { output_type: string; data?: { 'text/plain'?: string | string[] } }
type Cell = { cell_type: string; outputs?: Output[] }

// Accept only the fixed, two-tile format. No paths or commands come from the notebook.
export function readBake(json: string) {
  const cells: Cell[] = JSON.parse(json).cells
  const outputs = cells.filter((c) => c.cell_type === 'code').flatMap((c) => c.outputs ?? [])
  if (outputs.some((o) => o.output_type === 'error'))
    throw new Error('Colab reported an error. Check the cell output.')
  const results = outputs
    .filter((o) => o.output_type === 'display_data')
    .map((o) => {
      const value = o.data?.['text/plain'] ?? ''
      return (Array.isArray(value) ? value.join('') : value).trim()
    })
    .filter((s) => s.startsWith('KERALA_T4_V1:'))
  if (!results.length) return
  if (results.length !== 1) throw new Error('Expected a single Colab result')
  const [, run, gpu, hash, encoded, extra] = results[0].split(':')
  if (
    extra !== undefined ||
    !/^[a-f0-9]{32}$/.test(run) ||
    !['Tesla T4', 'NVIDIA T4', 'T4'].includes(gpu)
  ) {
    throw new Error('Invalid run ID or T4 device')
  }
  if (encoded?.length !== pixels * 4 || !/^[a-zA-Z0-9+/]+$/.test(encoded))
    throw new Error('Invalid tile length or encoding')
  const bytes = Buffer.from(encoded, 'base64')
  if (createHash('sha256').update(bytes).digest('hex') !== hash)
    throw new Error('Tile checksum mismatch')
  const ground = bytes.subarray(0, pixels)
  const water = bytes.subarray(pixels)
  if (new Set(ground).size < 64) throw new Error('Insufficient ground variation')
  for (const offset of [0, 1]) {
    const channel = water.filter((_, i) => i % 2 === offset)
    const mean = channel.reduce((sum, v) => sum + v, 0) / pixels
    if (new Set(channel).size <= 180 || Math.abs(mean - 127.5) >= 2)
      throw new Error('Invalid water slopes')
  }
  return { run, gpu, hash, tiles: [ground, water] }
}

export function installBake(
  root: string,
  bake: NonNullable<ReturnType<typeof readBake>>,
  verify: () => void,
) {
  const targets = files.map((file) => join(root, 'public/assets/surfaces', file))
  const original = targets.map((file) => readFileSync(file))
  if (original.every((bytes, i) => bytes.equals(bake.tiles[i]))) {
    console.log('Both assets already match.')
    verify()
    return
  }
  const backups = join(root, '.colab-backups')
  mkdirSync(backups, { recursive: true })
  const backup = mkdtempSync(join(backups, 'surfaces-'))
  original.forEach((bytes, i) => writeFileSync(join(backup, files[i]), bytes))
  console.log('Original tiles saved in', backup)
  try {
    targets.forEach((file, i) => writeFileSync(file, bake.tiles[i]))
    verify()
  } catch (error) {
    targets.forEach((file, i) => writeFileSync(file, original[i]))
    console.error('Restored both original tiles.')
    throw error
  }
}

function savedOutput() {
  if (statSync(notebook).size > 2_000_000) throw new Error('Unexpected notebook size')
  return readBake(readFileSync(notebook, 'utf8'))
}

async function waitForRun() {
  if (!existsSync(notebook)) copyFileSync('scripts/Kerala_T4.ipynb', notebook)
  // The last saved run must never be applied just because the editor opened.
  let previous: string | undefined
  let lastSave = statSync(notebook).mtimeMs
  try {
    previous = savedOutput()?.run
  } catch {
    console.log('Waiting for a clean run.')
  }
  if (!process.argv.includes('--watch-only')) {
    execSync('code --reuse-window scripts/Kerala_T4.local.ipynb', { stdio: 'inherit' })
  }
  console.log('Select Colab T4 in VS Code, Run All and save. Waiting up to 15 minutes…')
  const until = Date.now() + 900_000
  while (Date.now() < until) {
    await sleep(1500)
    if (!existsSync(notebook)) continue
    const saved = statSync(notebook).mtimeMs
    if (saved === lastSave) continue
    try {
      const result = savedOutput()
      lastSave = saved
      if (result && result.run !== previous) return result
    } catch (error) {
      if (error instanceof SyntaxError) continue // save in progress
      throw error
    }
  }
  throw new Error('No new bake saved. Use npm run colab:import after saving.')
}

async function main() {
  const npm = process.env.npm_execpath
  if (!npm) throw new Error('Start with npm run colab or npm run colab:import')
  const result = process.argv.includes('--import') ? savedOutput() : await waitForRun()
  if (!result) throw new Error('Run the T4 cell and save the notebook with outputs first.')
  console.log('Validated', result.gpu, result.hash)
  installBake(process.cwd(), result, () => {
    for (const command of [['test'], ['run', 'build']]) {
      execFileSync(process.execPath, [npm, ...command], { stdio: 'inherit' })
    }
  })
  console.log('Local asset checks, game tests and build passed.')
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
}
