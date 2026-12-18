import type { Scene } from 'three'
import type { Simulation } from '../../physics/Simulation.ts'
import { Build, wood, teak, stone, gold, type XYZ } from '../build.ts'
import { beacon, shore } from './west.ts'
import { canoe } from './boats.ts'
import { waterLevel } from '../plan.ts'
import { randomSource } from '../terrain.ts'

function lighthouse(scene: Scene, sim: Simulation) {
  const b = new Build(scene, sim, 'Vellara Lighthouse', ...beacon)
  b.post(stone, 0, 0.43, 0, 6, 0.86, true)
  for (let i = 0; i < 6; i++) {
    const y = 0.86 + i * 2.63
    b.post(i % 2 ? 0xc83e27 : 0xffefd3, 0, y + 1.315, 0, 5.1 - 0.41 * i, 2.64, true)
    for (const s of [-1, 1]) {
      b.box(teak, 0, y + 1.3, s * (2.52 - 0.205 * i), 0.64, 1.25, 0.14)
      b.box(0x27616a, 0, y + 1.3, s * (2.59 - 0.205 * i), 0.49, 1, 0.05)
    }
  }
  b.post(0x402f26, 0, 16.79, 0, 4.61, 0.41)
  b.post(0x2c5961, 0, 18.01, 0, 2.64, 2.05)
  b.post(0xffda70, 0, 18.16, 0, 2.71, 0.97)
  for (let j = 0; j < 16; j++) {
    const a = (j * Math.PI) / 8,
      c = a + Math.PI / 8
    const point = (t: number): XYZ => [2.17 * Math.sin(t), 18.01, 2.17 * Math.cos(t)]
    b.post(teak, 2.17 * Math.sin(a), 17.48, 2.17 * Math.cos(a), 0.076, 1.13)
    b.beam(teak, point(a), point(c), 0.084)
    if (j % 2 === 0) b.post(teak, 1.34 * Math.sin(a), 18.05, 1.34 * Math.cos(a), 0.11, 2.21)
  }
  b.cone(0xbd3e2b, 0, 19.91, 0, 3.86, 1.97)
  b.post(gold, 0, 21, 0, 0.14, 1.5)
  b.finish()
}

// A cantilevered shore net, suspended between bamboo spars and a counterweight.
function fishingNet(scene: Scene, sim: Simulation, z: number) {
  const b = new Build(scene, sim, 'Shore lift net', shore(z) + 2, z, 0, waterLevel)
  for (const s of [-1, 1]) {
    b.post(teak, 0, 0.62, s * 1.22, 0.27, 5.13, true)
    b.beam(wood, [0, 0.15, s * 1.22], [1.5, 2.74, 0], 0.16)
    b.beam(wood, [0, 2.85, s * 1.22], [-4, 5.35, 0], 0.18)
    b.beam(wood, [-4, 5.35, 0], [-8, 2.12, s * 3.54], 0.132)
    b.beam(wood, [-4, 5.35, 0], [-1.79, 2.12, s * 3.54], 0.132)
  }
  b.beam(teak, [-4, 5.35, 0], [3.64, 1.42, 0], 0.23)
  b.beam(teak, [3.64, 1.42, 0], [3.64, 0.88, 0], 0.053)
  b.dome(stone, 3.64, 0.79, 0, 0.79, 0.94)
  b.collider(2, 1.53, 0, 3.7, 0.71, 0.46)
  const net = (u: number, v: number): XYZ => [-4.9 + 3.1 * u, 0.17 + 0.96 * (u * u + v * v), 3.54 * v]
  for (let j = -6; j <= 6; j++)
    for (let k = -4; k < 4; k++) {
      const t = j / 6,
        u = k / 4
      b.beam(0x806744, net(t, u), net(t, u + 0.25), 0.026)
      b.beam(0x806744, net(u, t), net(u + 0.25, t), 0.026)
    }
  b.finish()
}
export function coast(scene: Scene, sim: Simulation) {
  lighthouse(scene, sim)
  for (const z of [35, -10, -22]) fishingNet(scene, sim, z)
  for (const [z, offset, yaw, paint] of [
    [10, 3, 0.21, 0x087975],
    [16, -4, 0.13, 0xe15127],
    [26, 3, -0.35, 0x943923],
    [-14, -6, 0.31, 0x178399],
    [-2, -4, 1.21, 0xd59624],
  ]) {
    canoe(scene, sim, shore(z) + offset, z, yaw, paint)
  }
  const rand = randomSource(736)
  for (let j = 0; j < 32; j++) {
    const z = -60 + rand() * 119
    if (Math.abs(z - 18) < 15 || Math.abs(z) < 7) continue
    const b = new Build(scene, sim, 'Shore rocks', shore(z) - rand() * 6, z, 0, waterLevel)
    for (let k = 0; k < 5; k++)
      b.dome(
        k % 2 ? 0x5a594d : 0x716a5d,
        rand() * 2,
        0.02,
        rand() * 3,
        1 + rand() * 2,
        0.64 + rand() * 1.64,
        2.34,
      )
    b.collider(1, 0.14, 1.5, 2.68, 1.55, 3.4)
    b.finish()
  }
}
