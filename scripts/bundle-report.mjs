// Analyse the files actually shipped by Vite. Compression sizes are estimates,
// never a claim about Content-Encoding on a particular deployment.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { gzipSync, brotliCompressSync, constants } from 'node:zlib'
import { join, extname } from 'node:path'
const base = 'dist/assets'
const html = readFileSync('dist/index.html', 'utf8')
const sizes = (data) => ({
  bytes: data.length,
  gzip: gzipSync(data).length,
  brotli: brotliCompressSync(data, { params: { [constants.BROTLI_PARAM_QUALITY]: 6 } }).length,
})
const rows = []
const assets = {}
for (const name of readdirSync(base, { recursive: true })) {
  const path = join(base, name)
  const info = statSync(path)
  if (!info.isFile()) continue
  const ext = extname(name)
  if (ext !== '.js') {
    if (!['.glb', '.hdr', '.webp'].includes(ext)) continue
    assets[ext] ??= { count: 0, bytes: 0 }
    assets[ext].count++
    assets[ext].bytes += info.size
    continue
  }
  const code = readFileSync(path)
  const wasm = []
  // Inspect the compatibility builds' base64 literals. Do not execute the code.
  for (const [literal] of code.toString().matchAll(/AGFzbQE[A-Za-z0-9+/=]+/g)) {
    const bytes = Buffer.from(literal, 'base64')
    if (WebAssembly.validate(bytes)) wasm.push({ encoded: literal.length, ...sizes(bytes) })
  }
  rows.push({ name, initial: html.includes('/assets/' + name + '"'), ...sizes(code), wasm })
}
if (!rows.length) throw Error('Missing JavaScript bundles. Run npm run build first.')
const initial = rows.filter((r) => r.initial)
const total = Object.fromEntries(
  ['bytes', 'gzip', 'brotli'].map((k) => [k, initial.reduce((s, r) => s + r[k], 0)]),
)
console.log(JSON.stringify({ rows, total, assets }, null, 2))
