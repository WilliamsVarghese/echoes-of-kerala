import * as T from 'three'
import { randomSource } from '../world/terrain.ts'

// Periodic capillary waves. Accumulate analytic slopes directly into two
// linear channels. Integral wave numbers give an exact seam in both axes.
export function waveNormals() {
  const n = 128,
    pixels = new Uint8Array(n * n * 2),
    rng = randomSource(305)
  const layers = Array.from({ length: 15 }, (_, i) => [
    Math.round(1 + rng() * 9),
    Math.round(3 + rng() * 17),
    rng() * Math.PI * 2,
    0.83 / (1 + i * 0.38),
  ])
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let u = 0,
        v = 0
      for (const [a, b, phase, weight] of layers) {
        const s = Math.cos(((x * a + y * b) * 2 * Math.PI) / n + phase) * weight
        u += a * s
        v += b * s
      }
      const k = 2 * (x + y * n)
      pixels[k] = Math.round(127.5 + 127.5 * Math.tanh(u * 0.071))
      pixels[k + 1] = Math.round(127.5 + 127.5 * Math.tanh(v * 0.044))
    }
  return slopeTexture(pixels, n)
}

export function bakedRipples(bytes: ArrayBuffer) {
  if (bytes.byteLength !== 256 * 256 * 2) throw new Error('Invalid RG8 water tile')
  return slopeTexture(new Uint8Array(bytes), 256)
}

function slopeTexture(pixels: Uint8Array, n: number) {
  const texture = new T.DataTexture(pixels, n, n, T.RGFormat)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

export const slopes = { value: waveNormals() }
if (typeof window !== 'undefined') {
  fetch('/assets/surfaces/kerala-water-305.rg')
    .then(async (response) => {
      if (!response.ok) throw new Error(response.statusText)
      const tile = bakedRipples(await response.arrayBuffer())
      const previous = slopes.value
      slopes.value = tile
      previous.dispose()
    })
    .catch((error) => console.warn('Using procedural water ripples', error))
}
