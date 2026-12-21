import type { Scene } from 'three'
import type { Simulation } from '../../physics/Simulation.ts'
import { Build, wood, teak, gold, type XYZ } from '../build.ts'
import { waterLevel } from '../plan.ts'
import { height } from '../terrain.ts'

// Keel, paired strakes and a painted gunwale follow the same raised prow.
export function hull(
  b: Build,
  length: number,
  width: number,
  paint: number,
  large: boolean,
  solid = true,
) {
  const at = (u: number, s: number, t: number): XYZ => [
    s * width * 0.5 * (0.18 + 0.82 * t) * (1 - Math.pow(Math.abs(u), large ? 3 : 2)),
    (large ? 1.15 : 0.65) * (t - 0.47) + Math.pow(u, 4) * (large ? 0.77 : 0.43),
    (u * length) / 2,
  ]
  for (let i = 0; i < 20; i++) {
    const a = i / 10 - 1,
      c = (i + 1) / 10 - 1
    for (const s of [-1, 1]) {
      for (const [lo, hi, color] of [
        [0, 0.42, 0x321e17],
        [0.42, 0.75, paint],
        [0.75, 0.89, large ? 0x582718 : 0xf6b03e],
        [0.89, 1, paint],
      ]) {
        b.face(color, at(a, s, lo), at(a, s, hi), at(c, s, hi), at(c, s, lo))
      }
      b.beam(large ? gold : teak, at(a, s, 1), at(c, s, 1), 0.056)
    }
    const t = large ? 0.98 : 0.36
    b.face(wood, at(a, -1, t), at(a, 1, t), at(c, 1, t), at(c, -1, t))
  }
  if (!large) {
    for (const j of [-1, 0, 1]) b.box(wood, 0, 0.218, j * 1.35, 1.02, 0.084, 0.29)
    b.beam(0xe0ad63, [-0.45, 0.3, -1.6], [0.55, 0.4, 1.93], 0.053)
    b.box(paint, 0.55, 0.4, 1.92, 0.19, 0.048, 0.62, false, 0.28)
    if (solid) for (const s of [-1, 1]) b.collider(0, 0.08, s * 1.17, 1.09, 0.69, 2.34)
  }
}

export function canoe(scene: Scene, sim: Simulation, x: number, z: number, yaw: number, paint: number) {
  const b = new Build(scene, sim, 'Fishing canoe', x, z, yaw, Math.max(waterLevel, height(x, z) + 0.21))
  hull(b, 6, 1.35, paint, false)
  b.finish()
}
export function kettuvallam(scene: Scene, sim: Simulation, x: number, z: number, yaw: number) {
  const b = new Build(scene, sim, 'Kettuvallam', x, z, yaw, waterLevel)
  hull(b, 15, 3.86, 0x442217, true)
  b.collider(0, 0.31, 0, 3.47, 1.56, 11.9)
  b.box(0x9b542a, 0, 0.69, 0, 3.37, 0.19, 10.4)
  b.box(0xb56d2c, 0, 1.71, -0.62, 3.04, 1.99, 7.21, true)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const z = -3.5 + j * 1.44
      b.box(teak, s * 1.536, 1.83, z, 0.12, 1.23, 1.29)
      b.box(0x164144, s * 1.6, 1.83, z, 0.04, 1.02, 1.11)
      for (let k = -1; k <= 1; k++) b.box(gold, s * 1.63, 1.83, z + 0.38 * k, 0.05, 1.12, 0.035)
    }
    for (let j = 0; j < 12; j++) b.post(wood, s * 1.64, 1.14, -4.5 + j * 0.83, 0.07, 0.88)
    b.box(wood, s * 1.64, 1.57, 0.04, 0.082, 0.087, 9.34)
    b.post(teak, s * 1.39, 1.75, 4.2, 0.12, 2.03)
    b.box(0xd9873d, s * 0.98, 1.01, 3.72, 0.59, 0.5, 1.14)
    b.box(0xf9ebba, s * 0.98, 1.3, 3.72, 0.61, 0.12, 1.19)
  }
  for (const end of [-4.23, 2.99]) {
    const s = Math.sign(end)
    for (let j = -1; j <= 1; j++) {
      b.box(teak, j * 0.91, 1.76, end + s * 0.04, 0.78, 1.55, 0.09)
      b.box(0x124142, j * 0.91, 1.78, end + s * 0.11, 0.61, 1.21, 0.06)
      for (const y of [1.4, 1.78, 2.16]) b.box(gold, j * 0.91, y, end + s * 0.15, 0.62, 0.038, 0.05)
    }
  }
  // Curved coir roof with bamboo hoops, shaded seams and a separate forward awning.
  function arch(a: number, z: number): XYZ {
    return [1.91 * Math.cos(a), 2.46 + 1.23 * Math.sin(a), z]
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 16,
      c = a + Math.PI / 16
    b.face(
      i % 3 === 0 ? 0xd39a4d : 0xe0ae65,
      arch(a, -4.95),
      arch(c, -4.95),
      arch(c, 4.83),
      arch(a, 4.83),
    )
    for (let j = 0; j <= 14; j++)
      b.beam(j % 2 ? 0x9f5b27 : teak, arch(a, j * 0.697 - 4.95), arch(c, j * 0.697 - 4.95), 0.062)
    for (const z of [-4.23, 2.98]) b.face(0xb07738, [0, 2.46, z], arch(a, z), arch(c, z))
  }
  b.beam(teak, [0, 0.47, 6.4], [0, 1.89, 7.82], 0.17)
  b.dome(gold, 0, 1.94, 7.82, 0.28, 0.32)
  b.finish()
}
