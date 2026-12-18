import type { Scene } from 'three'
import type { Simulation } from '../../physics/Simulation.ts'
import { Build, wood, teak, gold, lamp } from '../build.ts'
import { home } from './west.ts'
import { randomSource } from '../terrain.ts'

export function garden(scene: Scene, sim: Simulation) {
  const b = new Build(scene, sim, 'Arjun’s garden', home.x, home.z, home.yaw)
  const rand = randomSource(81)
  // Leave an open eastern exit for the bike, and a broad front gate on the lane.
  for (const s of [-1, 1]) {
    const end = s < 0 ? 6.5 : 5.5
    const gate = s < 0 ? 2.15 : 3.83
    const length = end - gate
    const x = s * (end - length / 2)
    b.box(0xf3ddae, x, 0.39, 9.25, length, 0.78, 0.3, true)
    b.box(0x994629, x, 0.81, 9.25, length + 0.1, 0.12, 0.43)
    for (const offset of [gate, end]) {
      b.box(0xffe9bd, s * offset, 0.64, 9.25, 0.48, 1.29, 0.49, true)
      b.box(0xa63a1d, s * offset, 1.33, 9.25, 0.62, 0.135, 0.62)
      b.dome(gold, s * offset, 1.52, 9.25, 0.28, 0.32)
    }
    for (let j = 0; j < 15; j++) {
      const u = x + (rand() - 0.5) * length,
        v = 9.65 + rand() * 0.36,
        h = 0.32 + rand() * 0.33
      b.dome(j % 2 ? 0x44702b : 0x628b38, u, h, v, 0.47, 0.67, 0.44)
      for (let k = 0; k < 7; k++) {
        const a = rand() * 6.28
        b.dome(
          k % 3 ? 0x74a639 : 0x325d2a,
          u + 0.2 * Math.sin(a),
          h + 0.17 * rand(),
          v + 0.21 * Math.cos(a),
          0.19,
          0.28,
          0.23,
        )
        b.dome(
          j % 3 ? (k % 2 ? 0xe23b56 : 0xfd7468) : 0xffbe31,
          u + rand() * 0.31,
          h + 0.19 + rand() * 0.23,
          v + 0.17,
          0.103,
          0.09,
        )
      }
    }
    lamp(b, 2.46 * s, 0, 5.39, 1.29)
    b.collider(2.46 * s, 0.52, 5.39, 0.34, 1.1, 0.34)
    b.post(wood, s * 4.05, 2.59, 4.87, 0.04, 0.59)
    b.dome(0xffce5a, s * 4.05, 2.29, 4.87, 0.36, 0.43)
    b.cone(teak, s * 4.05, 2.56, 4.87, 0.57, 0.18)
  }
  for (let i = 0; i < 10; i++)
    b.box(i % 2 ? 0xc68c62 : 0xc88356, 0, 0.006, 5.43 + i * 0.51, 2.37, 0.02, 0.48)
  // The side wall borders the palm garden.
  b.box(0xf3ddae, -6.5, 0.39, 2.5, 0.29, 0.78, 13.5, true)
  b.box(0x994629, -6.5, 0.81, 2.5, 0.39, 0.12, 13.5)
  b.finish()
}
