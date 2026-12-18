import { MathUtils } from 'three'
import type { Point } from '../plan.ts'

export const home = {
  name: 'Arjun’s House',
  x: -61,
  z: 54,
  yaw: 0.76,
  w: 8.6,
  d: 6.4,
  paint: 0xffe4aa,
  trim: 0x266b63,
}
export const spawn: Point = [-53, 62.4]
export const spawnYaw = -0.46
export const bikeStand: Point = [-54, 56.9]
export const beacon: Point = [-87, -63]
export const westernPlots = [
  {
    name: 'Fisherman’s Cottage',
    x: -75,
    z: 28,
    yaw: 1.12,
    w: 7.6,
    d: 5.8,
    paint: 0xffdda2,
    trim: 0x1f7268,
  },
  { name: 'Sea Breeze', x: -73, z: 0, yaw: 1.89, w: 8.3, d: 6.2, paint: 0xe2f0cc, trim: 0x23577a },
  { name: 'Coir House', x: -65, z: -78, yaw: 0.16, w: 7.9, d: 5.6, paint: 0xf2d295, trim: 0x87472a },
  { name: 'Canal House', x: -36, z: -88, yaw: -0.16, w: 7.7, d: 5.7, paint: 0xf9e3b5, trim: 0x286154 },
]
export const westDrives: Point[] = [
  [-64, 32],
  [-62, -4],
  [-63, -68],
  [-37, -80],
]
// The village spine, seafront lane and a loop over the backwaters.
export const coastRoad: Point[] = [
  spawn,
  [-50, 57],
  [-50, 47],
  [-53, 39],
  [-61, 34],
  [-64, 27],
  [-62, 18],
  [-60, 10],
  [-62, -4],
  [-63, -15],
  [-63, -26],
  [-63, -50],
  [-63, -68],
]
export const westRoads: { r: number; points: Point[] }[] = [
  { r: 2.1, points: coastRoad },
  {
    r: 1.65,
    points: [
      [-61, 34],
      [-69, 39],
      [-80, 38],
      [-82, 28],
      [-83, 16],
      [-81, 5],
      [-81, -9],
      [-75, -16],
      [-63, -15],
      [-53, -15],
    ],
  },
  {
    r: 1.65,
    points: [
      [-60, 10],
      [-54, 6],
      [-49, 2],
    ],
  },
  {
    r: 1.5,
    points: [
      [-50, 47],
      [-43, 42],
      [-39, 32],
      [-29, 26],
      [-19, 24],
      [0, 25],
      [25, 24],
      [40, 22],
      [50, 18],
      [51, 11],
      [49, 3],
    ],
  },
  {
    r: 1.62,
    points: [
      [-63, -53],
      [-72, -56],
      [-78, -61],
      [-83, -63],
    ],
  },
  {
    r: 1.7,
    points: [
      [-63, -68],
      [-58, -68],
      [-40, -68],
      [-36, -65],
      [-32, -61],
    ],
  },
  {
    r: 1.22,
    points: [
      [-37, -66],
      [-37, -80],
      [-31, -78],
    ],
  },
  {
    r: 1.75,
    points: [
      [-31, -19],
      [-30, -27],
      [-30, -49],
      [-25, -55],
    ],
  },
  {
    r: 1.25,
    points: [
      [-82, 28],
      [-87, 24],
      [-90, 18],
    ],
  },
  {
    r: 1.25,
    points: [
      [-81, 5],
      [-87, 4],
      [-90, 1],
    ],
  },
  {
    r: 1.35,
    points: [
      [-63, -15],
      [-73.9, -20],
      [-73.9, -28],
    ],
  },
]
export const shore = (z: number) =>
  -94 + 2.2 * Math.sin(z * 0.104) + 1.6 * Math.cos(z * 0.19) - 5 * Math.exp(-(((z + 63) / 10) ** 2))
export const coastalDistance = (x: number, z: number) => x - shore(z)
export const inletX = (z: number) =>
  -49 + MathUtils.smoothstep(Math.abs(z + 68), 3, 17) * 2.3 * Math.sin(0.2 * z)
export function inletDistance(x: number, z: number) {
  return Math.hypot(x - inletX(z), Math.max(0, -z - 88, z + 38))
}
export function westReserve(x: number, z: number, pad: number) {
  return (
    coastalDistance(x, z) < 7 + pad ||
    inletDistance(x, z) < 9 + pad ||
    Math.hypot(x - beacon[0], z - beacon[1]) < 5 + pad ||
    (x > -69 - pad && x < -45 + pad && z > 46 - pad && z < 70 + pad) ||
    (x > -79 - pad && x < -67 + pad && z > -27 - pad && z < -18 + pad)
  )
}
export const westCrossings = [
  { name: 'Coir Bridge', x: -63, z: -38, w: 2.1, l: 12, across: false },
  { name: 'Canal Bridge', x: -49, z: -68, w: 1.8, l: 9, across: true },
  { name: 'Paddy Bridge', x: -30, z: -38, w: 1.95, l: 9, across: false },
]
