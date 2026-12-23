import { Mesh, Texture } from 'three'
import { readFile } from 'node:fs/promises'
import { modelLoader } from '../src/assets/models.ts'

// Node has no browser image decoder. Leave the real glTF skin, animation,
// compression and material paths in place and stub just the bitmap upload.
// The embedded JPEG bytes are checked separately in assets.test.ts.
export function actorLoader() {
  return modelLoader().register(() => ({
    name: 'TestBitmap',
    loadTexture: async () => new Texture(),
  }))
}

export async function houseShell() {
  const bytes = await readFile('public/assets/props/arjun-home.glb')
  const glb = await actorLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
  const mesh = glb.scene.getObjectByName('ArjunHome')
  if (!(mesh instanceof Mesh)) throw Error('Missing ArjunHome')
  return mesh
}
