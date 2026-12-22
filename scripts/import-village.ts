// Offline only. npx tsx scripts/import-village.ts postbox|meera path/to/source.glb
// Uses the local Python Pillow codec for glTF channel packing and downsampling.
import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { NodeIO } from '@gltf-transform/core'
import { compressModel } from './compress.ts'

const [, , id, path] = process.argv
if (!path || !['postbox', 'meera'].includes(id)) throw Error('Expected postbox|meera and a source GLB')
const post = id === 'postbox'
const io = new NodeIO()
const raw = await io.binaryToJSON(await readFile(path))
const credits = raw.json.asset.extras
const expected = post ? 'c38f8da07f09440095dd5ddd059d5b72' : '395fb6a55e134a1badf62abb7daa5753'
if (!String(credits?.source).endsWith(expected) || !String(credits?.license).startsWith('CC-BY-4.0'))
  throw Error('Unexpected asset or license')
if (post) {
  const material = raw.json.materials![0]
  if (!material.extensions?.KHR_materials_pbrSpecularGlossiness)
    throw Error('Unexpected post box channels')
  delete material.extensions.KHR_materials_pbrSpecularGlossiness
  delete raw.json.extensionsUsed
  delete raw.json.extensionsRequired
  // Painted metal with a dielectric top coat. Gloss is in the specular map's alpha.
  material.pbrMetallicRoughness = {
    baseColorTexture: { index: 0 },
    metallicRoughnessTexture: { index: 1 },
    metallicFactor: 0,
  }
}
const doc = await io.readJSON(raw)
const sizes = post ? [1024, 512, 512] : [512, 512, 1024, 1024, 256, 256, 256, 256, 128, 128, 1024, 256]
const textures = doc.getRoot().listTextures()
if (textures.length !== sizes.length) throw Error('Unexpected texture layout')
const outfit = doc
  .getRoot()
  .listMaterials()
  .find((m) => m.getName() === 'outfit')
  ?.getBaseColorTexture()
if (!post && !outfit) throw Error('Missing Meera fabric atlas')
for (const [i, texture] of textures.entries()) {
  const size = sizes[i]
  if (texture !== outfit && texture.getSize()![0] <= size) continue
  const normal = texture.getMimeType() === 'image/png'
  const output = execFileSync(
    'python',
    [
      '-c',
      `
from PIL import Image, ImageOps
import io, sys
image=Image.open(io.BytesIO(sys.stdin.buffer.read()))
image.thumbnail((${size},${size}),Image.Resampling.LANCZOS)
if ${texture === outfit ? 'True' : 'False'}:
    # The flat teal and gold fabric swatches have red values of 10 and 190.
    # Pack their coverage as maroon and vermilion, preserving the UV edges.
    coverage=image.getchannel('R').point(lambda r: (r-10)*255/180)
    image=ImageOps.colorize(coverage, '#911327', '#d52a22')
if ${post && i === 1 ? 'True' : 'False'}:
    gloss=image.getchannel('A')
    white=Image.new('L',image.size,255)
    image=Image.merge('RGB',(white,ImageOps.invert(gloss),white))
image.save(sys.stdout.buffer,'${normal ? 'PNG' : 'JPEG'}',optimize=True,quality=93,subsampling=0)
`,
    ],
    { input: texture.getImage()!, maxBuffer: 8 * 1024 * 1024 },
  )
  texture.setImage(output)
}

// Preserve provenance in the GLB itself as well as in the shipped manifest.
doc.getRoot().getAsset().extras = {
  ...credits,
  changes:
    'Optimized textures and Meshopt encoding' +
    (post ? ', metallic-roughness conversion' : ', red sari and blouse'),
}
const bytes = await compressModel(await io.writeBinary(doc))
const target = post ? 'props/indian-post-box.glb' : 'characters/Meera.glb'
await writeFile(new URL('../public/assets/' + target, import.meta.url), bytes)
console.log(target, bytes.length)
