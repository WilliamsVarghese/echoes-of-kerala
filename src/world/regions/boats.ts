import type { Scene } from 'three'
import type { Simulation } from '../../physics/Simulation.ts'
import { Build, wood, teak, type XYZ } from '../build.ts'
import { waterLevel } from '../plan.ts'
import { height } from '../terrain.ts'

// Keel, paired strakes and a painted gunwale follow the same raised prow.
export function hull(b: Build, length: number, width: number, paint: number, solid = true) {
  const at = (u: number, s: number, t: number): XYZ => [
    s * width * 0.5 * (0.18 + 0.82 * t) * (1 - Math.pow(Math.abs(u), 2)),
    0.65 * (t - 0.47) + Math.pow(u, 4) * 0.43,
    (u * length) / 2,
  ]
  for (let i = 0; i < 20; i++) {
    const a = i / 10 - 1,
      c = (i + 1) / 10 - 1
    for (const s of [-1, 1]) {
      for (const [lo, hi, color] of [
        [0, 0.42, 0x321e17],
        [0.42, 0.75, paint],
        [0.75, 0.89, 0xf6b03e],
        [0.89, 1, paint],
      ]) {
        b.face(color, at(a, s, lo), at(a, s, hi), at(c, s, hi), at(c, s, lo))
      }
      b.beam(teak, at(a, s, 1), at(c, s, 1), 0.056)
    }
    const t = 0.36
    b.face(wood, at(a, -1, t), at(a, 1, t), at(c, 1, t), at(c, -1, t))
  }

  for (const j of [-1, 0, 1]) b.box(wood, 0, 0.218, j * 1.35, 1.02, 0.084, 0.29)
  b.beam(0xe0ad63, [-0.45, 0.3, -1.6], [0.55, 0.4, 1.93], 0.053)
  b.box(paint, 0.55, 0.4, 1.92, 0.19, 0.048, 0.62, false, 0.28)
  if (solid) for (const s of [-1, 1]) b.collider(0, 0.08, s * 1.17, 1.09, 0.69, 2.34)
}

export function canoe(scene: Scene, sim: Simulation, x: number, z: number, yaw: number, paint: number) {
  const b = new Build(scene, sim, 'Fishing canoe', x, z, yaw, Math.max(waterLevel, height(x, z) + 0.21))
  hull(b, 6, 1.35, paint)
  b.finish()
}
