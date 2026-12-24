import type { Point } from '../plan.ts'
export const ridge: Point = [43, -121]
export const falls: Point = [71, -119]
export const teaLine = (z: number) => 4 + 8 * Math.sin(0.121 * z)
// Keep the near leaf clusters and the underlying hedge on the same contour.
export const teaRow = (row: number, x: number) =>
  -111 - row * 2.99 + 3.16 * Math.sin(x * 0.125 + row * 0.115)
// Start behind the temple and follow the gap in the planted rows. A contour
// path skirts the north side of the cave to reach the waterfall clearing.
export const teaApproach: Point[] = [
  [0, -93],
  [1, -99],
  [teaLine(-103), -103],
]
export const teaPath: Point[] = Array.from({ length: 31 }, (_, i) => {
  const z = -103 - 2 * i
  return [teaLine(z), z]
})
export const fallsPath: Point[] = [
  teaApproach[2],
  [17, -102],
  [31, -100],
  [43, -103],
  [55, -104],
  [64, -102],
  [falls[0], -103],
]
export function uplandReserve(x: number, z: number) {
  if (Math.abs(x - ridge[0]) < 10 && Math.abs(z - ridge[1]) < 6) return true
  return (x > -28 && x < 36 && z < -106 && z > -165) || Math.hypot(x - falls[0], z - falls[1]) < 14
}
