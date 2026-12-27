// Overrides are device preferences. A zero value selects the preset except
// where -1 represents automatic choice for a switch or a disabled shadow map.
export type Overrides = {
  resolution: number
  shadows: number
  textures: number
  vegetation: number
  antialias: number
  occlusion: number
  fog: number
  bloom: number
}
export const defaults: Overrides = {
  resolution: 0,
  shadows: -1,
  textures: 0,
  vegetation: 0,
  antialias: -1,
  occlusion: -1,
  fog: -1,
  bloom: -1,
}
export const preferences = { ...defaults }
export function graphics(quality: number, p: Overrides = preferences) {
  const low = quality < 1,
    ultra = quality > 2,
    high = quality >= 2
  return {
    resolution: p.resolution || (low ? 0.75 : ultra ? 1.26 : high ? 1.16 : 1),
    shadows: p.shadows >= 0 ? p.shadows : low ? 0 : ultra ? 3072 : high ? 2048 : 1280,
    textureSize: p.textures || (low ? 256 : 512),
    vegetation: p.vegetation || quality,
    ao: p.occlusion < 0 ? high : !!p.occlusion,
    aa: p.antialias < 0 ? true : !!p.antialias,
    fog: p.fog < 0 ? high : !!p.fog,
    bloom: p.bloom < 0 ? ultra : !!p.bloom,
  }
}
