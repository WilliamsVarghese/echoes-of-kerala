import * as T from 'three'
import { randomSource } from '../world/terrain.ts'

// Periodic value noise shared by sky, soil, grass and atmospheric layers.
function makeNoise() {
  const rng = randomSource(497)
  const pixels = new Uint8Array(256 * 256)
  for (let i = 0; i < pixels.length; i++) pixels[i] = rng() * 256
  return repeatingMask(pixels)
}
function repeatingMask(pixels: Uint8Array) {
  const tex = new T.DataTexture(pixels, 256, 256, T.RedFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}
export const landscapeNoise = makeNoise()
export const groundMask = { value: landscapeNoise }
export const maskReady = { value: false }
if (typeof window !== 'undefined') {
  fetch('/assets/surfaces/ground497.r8')
    .then(async (response) => {
      if (!response.ok) throw new Error(response.statusText)
      const bytes = new Uint8Array(await response.arrayBuffer())
      if (bytes.length !== 256 * 256) throw new Error('Invalid terrain mask')
      groundMask.value = repeatingMask(bytes)
      maskReady.value = true
    })
    .catch((error) => console.warn('Using procedural ground variation', error))
}
export const growthUV = 'mat2(.016,.021,-.021,.016)'
