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
      b.post(teak, s * offset, 1.46, 9.25, 0.36, 0.14)
      b.cone(0x86311e, s * offset, 1.62, 9.25, 0.62, 0.24)
      b.post(gold, s * offset, 1.76, 9.25, 0.062, 0.13)
      for (let j = 0; j < 3; j++) b.box(wood, s * offset, 0.31 + j * 0.35, 9.502, 0.24, 0.025, 0.025)
    }
    // A recessed stone planter beneath the instanced, wind-driven flower beds.
    b.box(0x63523a, x, 0.051, 9.81, length, 0.103, 0.78)
    for (let j = 0; j < length / 0.39; j++)
      b.box(
        j % 2 ? 0x945232 : 0x993d22,
        s * (gate + 0.13 + j * 0.39),
        0.096,
        10.18,
        0.37,
        0.17,
        0.12,
        false,
        rand() * 0.073,
      )
    lamp(b, 2.46 * s, 0, 5.39, 1.29)
    b.collider(2.46 * s, 0.52, 5.39, 0.34, 1.1, 0.34)
    b.post(wood, s * 4.05, 2.59, 4.87, 0.04, 0.59)
    b.post(0xffd88b, s * 4.05, 2.29, 4.87, 0.31, 0.37)
    for (const y of [2.095, 2.465]) b.post(teak, s * 4.05, y, 4.87, 0.4, 0.048)
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4
      b.post(wood, s * 4.05 + 0.16 * Math.cos(a), 2.29, 4.87 + 0.16 * Math.sin(a), 0.018, 0.41)
    }
    b.post(gold, s * 4.05, 2.04, 4.87, 0.095, 0.083)
    b.cone(teak, s * 4.05, 2.56, 4.87, 0.57, 0.18)
  }
  // Worn laterite pavers set into dark joints with an uneven edge.
  b.tiles(10)
  b.box(0x553c2a, 0, 0.001, 7.72, 2.22, 0.014, 5.03)
  for (let i = 0; i < 10; i++) {
    const split = (rand() - 0.5) * 0.53
    for (const side of [-1, 1]) {
      const width = 1.15 + rand() * 0.057 - split * side
      b.box(
        i % 3 === 0 ? 0xb17551 : 0xa86e49,
        split + side * (0.015 + width * 0.5),
        0.008,
        5.43 + i * 0.51,
        width,
        0.029 + rand() * 0.008,
        0.485,
        false,
        (rand() - 0.5) * 0.012,
      )
    }
  }
  b.tiles(0)
  // The side wall borders the palm garden.
  b.box(0xf3ddae, -6.5, 0.39, 2.5, 0.29, 0.78, 13.5, true)
  b.box(0x994629, -6.5, 0.81, 2.5, 0.39, 0.12, 13.5)
  b.finish()
}
