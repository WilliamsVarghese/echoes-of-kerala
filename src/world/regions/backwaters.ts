import type { Scene } from 'three'
import type { Simulation } from '../../physics/Simulation.ts'
import { Build, wood, teak, roof, column } from '../build.ts'
import { canoe, kettuvallam } from './boats.ts'

export function backwaters(scene: Scene, sim: Simulation) {
  kettuvallam(scene, sim, -76, -38, 1.47)
  kettuvallam(scene, sim, -46, -38, 1.28)
  kettuvallam(scene, sim, -49, -79, 0.03)
  canoe(scene, sim, -56, -44, 1.1, 0xb4482c)
  canoe(scene, sim, -50, -57, 0.08, 0x055757)
  // Walk-in coir store and fish auction sheds at the village landing.
  for (const x of [-71, -77]) {
    const b = new Build(scene, sim, 'Boat landing', x, -24)
    roof(b, 0, 2.98, 0, 5.85, 5, 1.43)
    for (const s of [-1, 1]) for (const t of [-1, 1]) column(b, s * 2.21, t * 1.88, 0, 2.95)
    for (let k = 0; k < 4; k++) {
      const z = -1.43 + k * 0.94
      b.box(wood, 1.68, 0.34, z, 0.83, 0.68, 0.88, true)
      for (const h of [0.08, 0.5]) b.box(teak, 1.68, h, z, 0.88, 0.09, 0.92)
      for (let j = 0; j < 6; j++)
        b.dome(
          j % 2 ? 0x85b4b5 : 0xd4d9bc,
          1.46 + (j % 3) * 0.21,
          0.71,
          z + (j % 2) * 0.22 - 0.16,
          0.15,
          0.18,
          0.43,
        )
    }
    b.finish()
  }
}
