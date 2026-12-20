// Offline derivation of the head and one hand from MakeHuman's CC0 base.obj.
// Source and authors are in public/assets/MANIFEST.md. The clipping planes
// below use that release's native coordinates, before the game's metre fit.
const fs = require('node:fs')

if (!process.argv[2]) throw Error('Usage: node scripts/extract-anatomy.cjs path/to/base.obj')
const mesh = fs.readFileSync(process.argv[2], 'utf8').replaceAll('\r', '')
if (
  !mesh.includes('explicitly released as CC0') ||
  !mesh.startsWith('# This is a mesh file for MakeHuman')
)
  throw Error('Expected a CC0 MakeHuman base mesh')
const body = mesh.split(/\r?\n/),
  verts = [null],
  groups = Object.create(null)
let faces = []
for (let l of body) {
  const [k, ...a] = l.trim().split(/\s+/)
  if (k === 'v') verts.push(a.map(Number))
  if (k === 'g') groups[a[0]] = faces = []
  if (k === 'f') faces.push(a.map((p) => parseInt(p)))
}
function bounds(points) {
  return [0, 1, 2].map((k) => {
    let l = points.map((p) => p[k])
    return [Math.min(...l).toFixed(2), Math.max(...l).toFixed(2)]
  })
}

const { MeshoptSimplifier } = require('meshoptimizer')
async function bake() {
  await MeshoptSimplifier.ready
  const output = {}
  for (let part of ['head', 'hand']) {
    const ids = new Map(),
      idx = [],
      xyz = []
    const keep = ([x, y, z]) => (part === 'head' ? y > 5.89 : x > 3.77 && z > 1.19 && y < 2.85)
    for (const face of groups.body) {
      if (!face.every((i) => keep(verts[i]))) continue
      let f = face.map((i) => {
        if (!ids.has(i)) {
          ids.set(i, ids.size)
          xyz.push(...verts[i])
        }
        return ids.get(i)
      })
      for (let j = 2; j < f.length; j++) idx.push(f[0], f[j - 1], f[j])
    }
    if (idx.length < (part === 'head' ? 3270 : 990) * 3) throw Error('Unexpected topology for ' + part)
    const [simple] = MeshoptSimplifier.simplify(
      new Uint32Array(idx),
      new Float32Array(xyz),
      3,
      (part === 'head' ? 3270 : 990) * 3,
      0.026,
    )
    let used = [...new Set(simple)],
      remap = new Map(used.map((k, i) => [k, i]))
    output[part] = {
      position: used.flatMap((i) => xyz.slice(3 * i, 3 * i + 3).map((v) => Math.round(v * 10000))),
      index: Array.from(simple, (i) => remap.get(i)),
    }
    console.log(
      part,
      simple.length / 3,
      used.length,
      bounds(used.map((i) => xyz.slice(3 * i, 3 * i + 3))),
    )
  }
  fs.writeFileSync('scripts/anatomy.json', JSON.stringify(output))
}
bake()
