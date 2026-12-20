import * as T from 'three'
import { coastRoad } from './regions/west.ts'
import type { Point } from './plan.ts'

// Centripetal splines smooth the paint through bends without moving any junction.
// The two channels store distance to the lane centre and dash phase.
const routes: Point[][] = [
  [
    [-49.8, 57.5],
    ...coastRoad.slice(2, 10),
    [-53, -15],
    [-44, -18],
    [-31, -19],
    [-20, -19],
    [-4, -19],
    [-1, -20],
    [0, -23],
    [0, -28],
  ],
  [
    [0, -48],
    [0, -59],
  ],
]
const unit = 8,
  w = 76 * unit,
  h = 130 * unit
// The painted spline bends away from the straight collision corridors at
// junctions. Reuse the rendered centreline distance when planting verges.
let atlas: T.DataTexture | undefined
export function paved(x: number, z: number) {
  const col = Math.floor((x + 70) * unit),
    row = Math.floor((z + 64) * unit)
  if (col < 0 || row < 0 || col >= w || row >= h || z > 58 || z < -59 || Math.abs(z + 38) < 9)
    return false
  return laneMask().image.data[2 * (col + row * w)] < 197
}
export function laneMask(): T.DataTexture {
  if (atlas) return atlas
  const data = new Uint8Array(w * h * 2).fill(255)
  for (const route of routes) {
    const line = new T.CatmullRomCurve3(route.map(([x, z]) => new T.Vector3(x, 0, z)))
    const length = line.getLength()
    const points = line.getSpacedPoints(Math.ceil(length * 2))
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i],
        dx = b.x - a.x,
        dz = b.z - a.z
      const x0 = Math.floor((a.x + 70) * unit),
        y0 = Math.floor((a.z + 64) * unit)
      for (let y = y0 - 24; y <= y0 + 24; y++)
        for (let x = x0 - 24; x <= x0 + 24; x++) {
          const u = (x + 0.5) / unit - 70 - a.x,
            v = (y + 0.5) / unit - 64 - a.z
          const t = T.MathUtils.clamp((u * dx + v * dz) / (dx * dx + dz * dz), 0, 1)
          const d = (u - t * dx) ** 2 + (v - t * dz) ** 2
          if (d >= 6.25) continue
          const index = (x + y * w) * 2
          const dist = Math.round(Math.sqrt(d) * 100)
          if (dist >= data[index]) continue
          const along = ((i - 1 + t) * length) / (points.length - 1)
          data[index] = dist
          data[index + 1] =
            Math.min(along, length - along) < 0.6 ? 0 : Math.round(127 + 126 * Math.cos(along * 1.76))
        }
    }
  }
  const tex = new T.DataTexture(data, w, h, T.RGFormat)
  tex.minFilter = tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  atlas = tex
  return tex
}
