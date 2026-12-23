import { MathUtils } from 'three'
import { PlanGrid } from '../spatial/PlanGrid.ts'
import { uplandReserve, teaApproach, teaPath, fallsPath } from './regions/uplandsPlan.ts'

import {
  home,
  westernPlots,
  westDrives,
  westRoads,
  westReserve,
  westCrossings,
  bikeStand,
  coastalDistance,
  inletDistance,
  beacon,
} from './regions/west.ts'
export { bikeStand, spawn, spawnYaw } from './regions/west.ts'
export type Point = [x: number, z: number]
// Keep this footprint separate from the public map and district registry.
export const studySite = { x: -75.5, z: 90, floor: 0.64 }
export const riverZ = -38
export const deck = 0.84
export const bridgeHalfWidth = 2.55
export const bridgeHalfLength = 9
export const waterLevel = -0.1
export function channel(x: number) {
  if (x < 0)
    return (
      riverZ +
      MathUtils.smoothstep(-x, 75, 98) * 2 * Math.sin(x * 0.2) +
      MathUtils.smoothstep(-x, 34, 46) *
        (1 - MathUtils.smoothstep(-x, 49, 59)) *
        1.65 *
        Math.sin(x * 0.32)
    )
  return (
    riverZ +
    MathUtils.smoothstep(Math.abs(x), 5, 70) * (3.8 * Math.sin(x * 0.116) + 2.7 * Math.sin(x * 0.058))
  )
}
export const crossings = [
  { name: 'Vellara Bridge', x: 0, z: riverZ, w: bridgeHalfWidth, l: bridgeHalfLength, across: false },
  ...westCrossings,
]
export function crossingAt(x: number, z: number) {
  return crossings.find(
    (b) => Math.abs(x - b.x) <= (b.across ? b.l : b.w) && Math.abs(z - b.z) <= (b.across ? b.w : b.l),
  )
}
export const onBridge = (x: number, z: number) => !!crossingAt(x, z)
export const riverRadius = (x: number) => 9 + MathUtils.smoothstep(-x, 32, 54) * 3
export const openWater = (x: number, z: number) =>
  Math.abs(z - channel(x)) < riverRadius(x) || coastalDistance(x, z) < 2 || inletDistance(x, z) < 9
export const pond = (x: number, z: number) => Math.hypot((x + 43) / 8, (z + 6) / 6)
export const fields: Point[] = [
  [43, -7],
  [-22, 40],
  [19, 40],
]
export function paddy(x: number, z: number) {
  let margin = Infinity
  for (const [u, v] of fields)
    margin = Math.min(margin, Math.max(Math.abs(x - u) - 13, Math.abs(z - v) - 9))
  return margin
}

export const plots = [
  home,
  {
    name: 'Copper House',
    x: -13.6,
    z: -13,
    yaw: 0.42,
    w: 8.6,
    d: 6.4,
    paint: 0xffe4aa,
    trim: 0x266b63,
  },
  { name: 'Jasmine House', x: 14, z: -12.6, yaw: -0.52, w: 7.7, d: 6, paint: 0xfff2ce, trim: 0x8b3621 },
  {
    name: 'The Courtyard',
    x: -38,
    z: 13,
    yaw: Math.PI - 0.28,
    w: 9.5,
    d: 6.2,
    paint: 0xe8b66f,
    trim: 0x553126,
  },
  { name: 'Weaver’s House', x: 66, z: -9, yaw: -1.42, w: 6.6, d: 6, paint: 0xb6d9cb, trim: 0x19514c },
  { name: 'Pond House', x: -53, z: -22, yaw: 0.26, w: 8, d: 5.6, paint: 0xe9d3ab, trim: 0x5c3821 },
  {
    name: 'The Granary',
    x: 42,
    z: 14,
    yaw: Math.PI + 0.26,
    w: 9,
    d: 5.4,
    paint: 0xd88850,
    trim: 0x533827,
  },
  {
    name: 'Hill House',
    x: -13,
    z: 14,
    yaw: Math.PI - 0.35,
    w: 7,
    d: 6.2,
    paint: 0xffedb6,
    trim: 0x395b58,
  },
  {
    name: 'River House',
    x: 16,
    z: 13,
    yaw: Math.PI + 0.4,
    w: 7.8,
    d: 6.5,
    paint: 0xebae83,
    trim: 0x483a27,
  },
  { name: 'The Lodge', x: 20, z: -65, yaw: -0.5, w: 8, d: 6.8, paint: 0xffdc91, trim: 0x244c4a },
  { name: 'Forest House', x: -21, z: -65, yaw: 0.32, w: 7.6, d: 5.6, paint: 0xe5dcb9, trim: 0x994522 },
  ...westernPlots,
]
export type Plot = (typeof plots)[number]
export function threshold(plot: Plot, extra = 0): Point {
  return [
    plot.x + Math.sin(plot.yaw) * (plot.d / 2 + extra),
    plot.z + Math.cos(plot.yaw) * (plot.d / 2 + extra),
  ]
}

export const shops: Point[] = [
  [-20, -24],
  [-13, -24],
  [-6, -24],
  [6, -24],
  [13, -24],
  [20, -24],
]
export const well: Point = [-25, -13]
export const temple: Point = [0, -82]
export const ruin: Point = [64, -65]
export const cave: Point = [52, -80]

export function trail(z: number) {
  const old = 5.3 * Math.sin(z * 0.147) - 9 * Math.sin(z * 0.071)
  if (z >= 0) return old * (1 - MathUtils.smoothstep(z, 16, 29))
  if (z > -28) return 0.75 * Math.sin(z * 0.22) * MathUtils.smoothstep(z, -28, -21)
  return 0
}
export const width = (z: number) => 1.86 + 0.25 * Math.cos(z * 0.38) + 0.2 * Math.sin(z * 0.91)
export const roads: { points: Point[]; r: number }[] = []
function road(r: number, ...points: Point[]) {
  roads.push({ points, r })
}
road(2.25, [-53, -15], [-44, -18], [-31, -19], [-20, -19], [23, -19], [43, -20], [59, -16])
road(
  1.35,
  [-34, -16],
  [-34, -4],
  [-20, -3],
  [-8, -5],
  [0, -5],
  [8, -4],
  [18, -3],
  [28, -3],
  [29, 3],
  [45, 3],
  [58, 2],
  [59, -16],
)
road(1.45, [-20, -3], [-21.5, -9], [-21.5, -19])
road(1.55, [20, -3], [22, -12], [21, -19])
road(1.1, [-34, -5], [-39, 2], [-49, 2], [-54, -6], [-45, -18])
road(
  1.45,
  [-39, 2],
  [-26, 5],
  [-17, 5],
  [-9, 6],
  [-6, 10],
  [trail(16), 16],
  [7, 9],
  [12, 5],
  [20, 4],
  [29, 3],
)
road(1.35, [-20, -3], [-17, 5])
road(1.4, [16, -3], [17, 4])
road(1.4, [-11, -6], [-6, -5], [0, -5])
road(
  1.6,
  [-40, -57],
  [-25, -55],
  [0, -54],
  [19, -55],
  [31, -58],
  [36, -69],
  [24, -81],
  [14, -91],
  [0, -93],
  [-14, -91],
  [-31, -78],
  [-32, -61],
  [-40, -57],
)
road(1.15, [57, -57], [64, -57], [64, -62])
road(1.1, [57, -57], [51, -64], [52, -73], [52, -82])
road(0.84, [31, -58], [41, -53], [57, -57])
road(1, [41, -53], [40, -58], [40, -71], [24, -81])
road(1.2, [-47, -18], [-33, -27], [-20, -28], [0, -28], [24, -28], [37, -20])
roads.push(...westRoads)
road(1.5, ...teaApproach)
road(1.25, ...teaPath)
road(1.45, ...fallsPath)
const driveways: Point[] = [
  [-53, 62.4],
  [-11, -5],
  [10, -4],
  [-36, 3],
  [58.5, -8],
  [-52, -15],
  [40, 3],
  [-10, 6],
  [14, 5],
  [17, -55],
  [-19, -55],
  ...westDrives,
]
for (const [i, p] of plots.entries()) road(1.12, threshold(p), threshold(p, 2.5), driveways[i])
for (const [x, z] of shops) road(1.9, [x, z + 3.1], [x, -19])

// A return trail between the falls road and temple loop. Keep it separate
// from legacy scattering to preserve saved positions throughout the village.
export const ridgeLink: Point[] = [
  [31, -100],
  [30, -96],
  [27, -92],
  [26, -86],
  [24, -81],
]
roads.push({ r: 1.42, points: ridgeLink })
const segments = roads.flatMap(({ points, r }) =>
  points.slice(1).map(([x, z], i) => {
    const [a, b] = points[i],
      dx = x - a,
      dz = z - b
    return {
      a,
      b,
      dx,
      dz,
      shortcut: points === ridgeLink,
      inv: 1 / (dx * dx + dz * dz),
      r,
      minX: Math.min(x, a) - r - 4,
      maxX: Math.max(x, a) + r + 4,
      minZ: Math.min(z, b) - r - 4,
      maxZ: Math.max(z, b) + r + 4,
    }
  }),
)

// Rasterization and ground cover both query the lane network hundreds of
// thousands of times. Include the 4 m margin in every segment's cell range.
const roadGrid = new PlanGrid<(typeof segments)[number]>(16)
for (const s of segments) roadGrid.insert(s, s.minX, s.minZ, s.maxX, s.maxZ)

// Capped signed distance for the soil shader and prop clearance.
export function roadMargin(x: number, z: number, withLink = true) {
  let d = z < -81 ? 4 : Math.abs(x - trail(z)) - width(z)
  if (z < -27 && z > -54) d = Math.abs(x) - 2.28
  if (z < -61 && z > -89) d = Math.min(d, Math.max(Math.abs(x) - 9, Math.abs(z + 75) - 13))
  for (const s of roadGrid.at(x, z)) {
    if (!withLink && s.shortcut) continue
    if (x < s.minX || x > s.maxX || z < s.minZ || z > s.maxZ) continue
    const t = MathUtils.clamp(((x - s.a) * s.dx + (z - s.b) * s.dz) * s.inv, 0, 1)
    const u = x - s.a - s.dx * t,
      v = z - s.b - s.dz * t
    d = Math.min(d, Math.sqrt(u * u + v * v) - s.r)
  }
  return Math.min(4, d)
}

export function reserved(x: number, z: number, clearance = 0) {
  if (uplandReserve(x, z)) return true
  if (
    westReserve(x, z, clearance) ||
    Math.abs(z - channel(x)) < riverRadius(x) + clearance ||
    pond(x, z) < 1.12 + clearance / 6 ||
    paddy(x, z) < 0.4 + clearance
  )
    return true
  if (Math.abs(x) < 11 + clearance && z < -58 + clearance && z > -90 - clearance) return true
  if (Math.abs(x - cave[0]) < 7 + clearance && z < -76 + clearance && z > -100 - clearance) return true
  if (
    Math.abs(x - ruin[0]) < 6 + clearance &&
    z > ruin[1] - 9 - clearance &&
    z < ruin[1] + 5 + clearance
  )
    return true
  if (Math.abs(x - well[0]) < 1.8 + clearance && Math.abs(z - well[1]) < 1.8 + clearance) return true
  if (Math.hypot(x - bikeStand[0], z - bikeStand[1]) < 2.15 + clearance) return true
  if (clearance > 0 && x > -8 - clearance && x < 8 + clearance && z < -5 && z > -17) return true
  if (Math.abs(x) < 24 + clearance && Math.abs(z + 24) < 3.4 + clearance) return true
  return plots.some((p) => {
    const dx = x - p.x,
      dz = z - p.z
    if (Math.abs(dx) > 10 + clearance || Math.abs(dz) > 10 + clearance) return false
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw)
    return (
      Math.abs(dx * c - dz * s) < p.w / 2 + 1.05 + clearance &&
      Math.abs(dx * s + dz * c - 0.86) < p.d / 2 + 1.86 + clearance
    )
  })
}

export function district(x: number, z: number) {
  const bridge = crossingAt(x, z)
  if (bridge) return bridge.name
  if (z < -102) return x > 40 ? 'Upper Falls' : x < -40 ? 'Coastal Ridge' : 'Tea Hills'
  if (Math.hypot(x - beacon[0], z - beacon[1]) < 7) return 'Vellara Lighthouse'
  if (coastalDistance(x, z) < 10) return 'Malabar Beach'
  if (Math.abs(z - channel(x)) < riverRadius(x) + 0.3) return x < -23 ? 'Backwaters' : 'Vellara River'
  if (z < -76 && Math.abs(x - cave[0]) < 7) return 'The Stone Hollow'
  if (z < -58 && Math.abs(x) < 11) return 'Lotus Temple'
  if (Math.abs(x - ruin[0]) < 2 && z < ruin[1] - 3.7 && z > ruin[1] - 7.5) return 'Hidden Treasury'
  if (Math.abs(z + 65) < 6 && Math.abs(x - ruin[0]) < 7) return 'Old Courtyard'
  for (const p of plots) if (Math.hypot(x - p.x, z - p.z) < 5.9) return p.name
  if (x < -35 && z < -25) return 'Backwaters'
  if (x < -45 && z > 45) return 'Arjun’s Garden'
  if (x < -47) return 'Fishing Village'
  if (z < -48) return Math.abs(x) > 28 ? 'Canopy Trail' : 'Temple Road'
  if (z < -16 && z > -29 && Math.abs(x) < 25) return 'Spice Market'
  if (paddy(x, z) < 3) return 'Rice Terraces'
  if (pond(x, z) < 1.6) return 'Lotus Pond'
  return z > 14 || Math.abs(x) > 62 ? 'Vellara Hills' : 'Vellara Village'
}
