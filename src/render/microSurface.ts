import { DataTexture, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter } from 'three'
import { randomSource } from '../world/terrain.ts'

// Tileable height field. RG store tangent slopes, B roughness and A grain.
// Centred differences wrap so the normal is continuous across tile boundaries.
export function microSurface() {
  const n = 128,
    height = new Float32Array(n * n),
    rand = randomSource(8702)
  const pixels = new Uint8Array(n * n * 4)
  for (let i = 0; i < height.length; i++) height[i] = (rand() - 0.5) * 0.19
  for (let i = 0; i < 850; i++) {
    const x = Math.floor(rand() * n),
      y = Math.floor(rand() * n)
    const r = 1 + rand() ** 3 * 6,
      h = (rand() - 0.35) * 0.64
    const span = Math.ceil(r)
    for (let v = -span; v <= span; v++)
      for (let u = -span; u <= span; u++) {
        const weight = Math.max(0, 1 - (u * u + v * v) / (r * r))
        height[((y + v + n) % n) * n + ((x + u + n) % n)] += weight * weight * h
      }
  }
  const sample = (x: number, y: number) => height[((y + n) % n) * n + ((x + n) % n)]
  const byte = (x: number) => Math.round(Math.max(0, Math.min(1, x)) * 255)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const h = sample(x, y)
      pixels.set(
        [
          byte(0.5 + sample(x - 1, y) - sample(x + 1, y)),
          byte(0.5 + sample(x, y - 1) - sample(x, y + 1)),
          byte(0.78 - 0.38 * h + 0.17 * (rand() - 0.5)),
          byte(0.5 + h),
        ],
        4 * (y * n + x),
      )
    }
  const tex = new DataTexture(pixels, n, n)
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.magFilter = LinearFilter
  tex.minFilter = LinearMipmapLinearFilter
  tex.generateMipmaps = tex.needsUpdate = true
  return tex
}

// Approximate thin-sheet subsurface scattering in view space. Waxy blades
// transmit the most light looking toward the sun, never through their trunks.
export const leafTransmission = `
#if NUM_DIR_LIGHTS > 0
  vec3 towardSun=directionalLights[0].direction;
  float through=pow(max(0.,dot(-normalize(vViewPosition),towardSun)),4.);
  float backlight=smoothstep(-.15,.85,-dot(normal,towardSun));
  outgoingLight+=diffuseColor.rgb*vec3(1.06,.94,.43)*directionalLights[0].color
    *(.025+.21*through)*(.24+.76*backlight);
#endif
`
