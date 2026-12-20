import FastNoiseLite from 'fastnoise-lite'
import { MathUtils } from 'three'
import {
  channel,
  riverRadius,
  pond,
  paddy,
  plots,
  shops,
  temple,
  ruin,
  cave,
  well,
  bikeStand,
} from './plan.ts'
import { coastalDistance, inletDistance, beacon } from './regions/west.ts'
import { falls } from './regions/uplandsPlan.ts'

export const terrainSeed = 761031
const { smoothstep: smooth } = MathUtils
function layer(seed: number, frequency: number, octaves: number, mode: 'FBm' | 'Ridged') {
  const noise = new FastNoiseLite(seed)
  noise.SetNoiseType(FastNoiseLite.NoiseType.OpenSimplex2S)
  noise.SetFractalType(FastNoiseLite.FractalType[mode])
  noise.SetFractalOctaves(octaves)
  noise.SetFractalGain(0.43)
  noise.SetFrequency(frequency)
  return noise
}

// Preserve authored grades on roads and around foundations. Distances are in
// metres and include an extra grid cell for interpolation at plot boundaries.
const pads: [number, number, number, number][] = [
  ...plots.map((p) => [p.x, p.z, 8, 8] as [number, number, number, number]),
  ...shops.map(([x, z]) => [x, z, 4, 4] as [number, number, number, number]),
  [temple[0], temple[1] + 7, 12, 17],
  [...ruin, 7, 6],
  [cave[0], cave[1] - 8, 9, 13],
  [...falls, 16, 12],
  [...beacon, 5, 5],
  [...bikeStand, 7, 8],
  [...well, 3, 3],
  [-74, -24, 7, 4],
  [-61, 57, 11, 13],
  [0, 0, 8, 7],
]
function allowance(x: number, z: number, margin: number) {
  if (margin <= 1.25) return 0
  let distance = Math.min(
    coastalDistance(x, z) - 7,
    inletDistance(x, z) - 9,
    Math.abs(z - channel(x)) - riverRadius(x),
    paddy(x, z) - 1.5,
    (pond(x, z) - 1.15) * 6,
  )
  if (distance <= 0) return 0
  for (const [cx, cz, rx, rz] of pads) {
    distance = Math.min(distance, Math.max(Math.abs(x - cx) - rx, Math.abs(z - cz) - rz))
    if (distance <= 0) return 0
  }
  return smooth(margin, 1.25, 4) * smooth(distance, 0, 5)
}

// Sample once in world coordinates at terrain build time. No noise evaluation
// in the physics, minimap or render loops.
export function createRelief(seed = terrainSeed) {
  const rolling = layer(seed, 0.032, 4, 'FBm')
  const ridges = layer(seed + 1, 0.019, 3, 'Ridged')
  const erosion = layer(seed + 3, 0.083, 4, 'Ridged')
  const detail = layer(seed + 2, 0.115, 2, 'FBm')
  return (x: number, z: number, margin: number) => {
    const blend = allowance(x, z, margin)
    if (!blend) return 0
    const north = smooth(-z, 99, 151)
    const east = smooth(x, 40, 91)
    const wild = Math.max(north, east, smooth(z, 49, 96))
    const low = rolling.GetNoise(x, z) * (0.54 + 1.44 * wild)
    const rock = (ridges.GetNoise(x, z) + 0.22) * (north * 2.65 + east * 1.46)
    const small = detail.GetNoise(x, z) * (0.09 + wild * 0.21)
    // Break up the northern skyline without cutting through the tea paths,
    // viewpoint, waterfall basin or existing foundations.
    const escarpment = smooth(-z, 132, 172) * smooth(Math.abs(x - 4), 15, 47)
    const peak = escarpment * (11 + 10 * ridges.GetNoise(x * 1.14, z * 0.74))
    const foothill =
      smooth(-z, 87, 134) * smooth(x, 16, 72) * (1.6 + 1.3 * Math.cos(x * 0.077 + z * 0.13))
    // Carve secondary gullies on the northern outcrops, outside protected routes.
    const gullies = escarpment * (erosion.GetNoise(x + small, z * 0.73) - 0.18) * 3.2
    return blend * (low + rock + small + peak + foothill + gullies)
  }
}
