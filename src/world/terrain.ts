import { BufferGeometry, BufferAttribute, MathUtils } from 'three'
import {
  channel,
  deck,
  onBridge,
  pond,
  roadMargin,
  trail,
  riverRadius,
  cave,
  paddy,
  plots,
} from './plan.ts'
export { trail, width } from './plan.ts'

import { coastalDistance, inletDistance } from './regions/west.ts'
import { falls, ridge } from './regions/uplandsPlan.ts'
import { createRelief } from './relief.ts'

export const northEdge = 176
export const edge = 112

function baseElevation(x: number, z: number) {
  const bank = MathUtils.smoothstep(Math.abs(x - trail(z)), 1.5, 21)
  const border = MathUtils.smoothstep(Math.max(Math.abs(x), Math.abs(z)), edge - 26, edge)
  const hills =
    2.8 * Math.sin(z * 0.067) +
    2.1 * Math.cos(x * 0.082 + z * 0.05) +
    1.75 * Math.sin(x * 0.111 - z * 0.039) * Math.sin(z * 0.083) +
    bank * (1.7 + 1.28 * Math.cos(z * 0.14 + x * 0.19) + 0.55 * Math.cos(x * 0.44)) +
    0.11 * Math.sin(x * 0.53 + z * 0.47) +
    0.075 * Math.sin(x * 0.8 - z * 0.68) +
    border * 10
  // A continuous alluvial plain, then a gentle climb to the temple precinct.
  const smooth = MathUtils.smoothstep
  const river = Math.abs(z - channel(x))
  const coastal = coastalDistance(x, z)
  // Level the canal cottage plot without interrupting the rise towards the temple.
  const inland = MathUtils.lerp(smooth(x, -42, -27), smooth(x, -30, -18), smooth(-z, 72, 81))
  const plateau = deck + 4 * smooth(-z, 48, 59) * inland
  const radius = riverRadius(x)
  const shore = deck - 3.25 * (1 - smooth(coastal, -9, 7))
  const bed = deck - 2.75 * (1 - smooth(river, radius * 0.34, radius))
  const inlet = deck - 2.75 * (1 - smooth(inletDistance(x, z), 3, 9))
  if (river < radius || coastal < 7 || inletDistance(x, z) < 9) return Math.min(shore, bed, inlet)
  if (z < -101) {
    const rise = smooth(-z, 101, 165)
    const fallsBasin = smooth(Math.hypot(x - falls[0], z - falls[1] - 2), 9, 21)
    return (
      plateau +
      rise *
        fallsBasin *
        smooth(coastal, 7, 42) *
        (23 + 6 * Math.sin(0.078 * x + 0.046 * z) + 3 * Math.sin(0.135 * x - 0.068 * z) + hills * 0.3)
    )
  }
  if (paddy(x, z) < 2) return deck
  const clearing = Math.max(
    (1 - smooth(Math.abs(x), 73, 90)) * (1 - smooth(z, 21, 38)),
    smooth(-z, 92, 101),
  )
  const south = (1 - smooth(z, 58, 73)) * smooth(z, 15, 23) * (1 - smooth(x, 35, 55))
  const base = MathUtils.lerp(
    hills,
    plateau,
    Math.max(
      clearing,
      south,
      1 - smooth(x, -42, -34),
      1 - smooth(paddy(x, z), 2, 8),
      1 - smooth(river, 10, 25),
    ),
  )

  const pool = pond(x, z)
  if (pool < 1.12) return deck - 1.45 * (1 - smooth(pool, 0.55, 1.12))
  // Keep the seafront low. The lane rises gently inland between level homesteads.
  if (x < -41 && z > -19 && z < 80) {
    let free = 1
    for (const p of plots) free = Math.min(free, smooth(Math.hypot(x - p.x, z - p.z), 8, 14))
    const height = 0.83 + 0.41 * Math.cos(x * 0.23 + z * 0.32) + 0.19 * Math.sin(x * 0.54 - z * 0.27)
    return (
      base +
      height *
        free *
        smooth(coastal, 7, 21) *
        smooth(-x, 41, 55) *
        smooth(z, -19, 1) *
        (1 - smooth(z, 41, 49))
    )
  }
  if (Math.abs(x - cave[0]) < 8 && z < -79 && z > -101) {
    return (
      base -
      3.4 * smooth(-z, 79, 89) * (1 - smooth(-z, 96, 101)) * (1 - smooth(Math.abs(x - cave[0]), 4, 8))
    )
  }
  // Keep the original elevated starting look-out. Blend to level house plots.
  return base + 1.26 * (1 - smooth(Math.abs(x), 1, 4)) * (1 - smooth(Math.abs(z), 0.3, 7))
}

const side = 2 * edge + 1,
  rows = northEdge + edge + 1
export const vertices = new Float32Array(side * rows * 3)
export const triangles = new Uint32Array((side - 1) * (rows - 1) * 6)
const margins = new Float32Array(side * rows)
const relief = createRelief()
let index = 0
for (let z = -northEdge; z <= edge; z++) {
  for (let x = -edge; x <= edge; x++) {
    const a = (z + northEdge) * side + x + edge
    margins[a] = roadMargin(x, z)
    // A weathered shelf beneath the ruined facade. Blend back into the
    // mountainside before the tea paths or the waterfall approach.
    const dx = Math.abs(x - ridge[0]),
      dz = z - ridge[1]
    const shelf = (1 - MathUtils.smoothstep(dx, 8, 12)) * (1 - MathUtils.smoothstep(Math.abs(dz), 3, 9))
    const natural = baseElevation(x, z) + relief(x, z, margins[a])
    const ledge = 11.15 - 0.075 * dz + 0.18 * Math.sin(x) + 3.6 * MathUtils.smoothstep(-dz, 1, 5)
    vertices.set([x, MathUtils.lerp(natural, ledge, shelf), z], a * 3)
    if (z < edge && x < edge) {
      triangles.set([a, a + side, a + 1, a + 1, a + side, a + side + 1], index)
      index += 6
    }
  }
}

// Soften short wavelength ridges without moving roads, foundations, banks
// or authored paths. Physics and rendering share the filtered height field.
const before = vertices.slice()
for (let z = -northEdge + 1; z < edge; z++)
  for (let x = -edge + 1; x < edge; x++) {
    const k = (z + northEdge) * side + x + edge
    const weight = MathUtils.smoothstep(margins[k], 1.5, 3.9)
    if (!weight || !relief(x, z, margins[k])) continue
    const i = 3 * k + 1
    const average = (before[i - 3] + before[i + 3] + before[i - 3 * side] + before[i + 3 * side]) * 0.25
    vertices[i] = MathUtils.lerp(before[i], average, 0.76 * weight)
  }
export function groundGeometry() {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(vertices, 3))
  geometry.setAttribute('road', new BufferAttribute(margins, 1))
  geometry.setIndex(new BufferAttribute(triangles, 1))
  geometry.computeVertexNormals()
  return geometry
}

// Barycentric interpolation on the exact triangle used for rendering and physics.
export function height(x: number, z: number) {
  if (onBridge(x, z)) return deck
  return groundHeight(x, z)
}
export function groundHeight(x: number, z: number) {
  const ix = MathUtils.clamp(Math.floor(x), -edge, edge - 1)
  const iz = MathUtils.clamp(Math.floor(z), -northEdge, edge - 1)
  const a = ((iz + northEdge) * side + ix + edge) * 3 + 1
  const b = a + side * 3
  const u = x - ix,
    v = z - iz
  return u + v < 1
    ? vertices[a] * (1 - u - v) + vertices[a + 3] * u + vertices[b] * v
    : vertices[b + 3] * (u + v - 1) + vertices[b] * (1 - u) + vertices[a + 3] * (1 - v)
}

export function randomSource(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
