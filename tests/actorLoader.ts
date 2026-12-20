import { Texture } from 'three'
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
