import type { Scene } from 'three'
import type { Simulation } from '../../physics/Simulation.ts'
import type { Journey } from '../../story/Journey.ts'
import { jobs } from '../../story/VillageTrade.ts'
import { indoors } from '../../story/ChapterOne.ts'
import { Build, wood, teak, gold } from '../build.ts'
import { home } from './west.ts'

export function errands(scene: Scene, sim: Simulation) {
  const props = jobs.map((j) => {
    const { x, z } = j.at
    const b = new Build(scene, sim, j.item, x, z)
    if (j.id === 'net') {
      for (let i = -5; i <= 5; i++)
        for (const side of [-1, 1]) {
          b.beam(
            0xb6ac7b,
            [-0.56, 0.045, i * 0.07 - side * 0.25],
            [0.56, 0.045, i * 0.07 + side * 0.25],
            0.018,
          )
          b.dome(i % 2 ? 0xca4b32 : 0xeadc9a, i * 0.113, 0.068, side * 0.56, 0.08, 0.09)
        }
    } else if (j.id === 'wood') {
      for (let i = 0; i < 10; i++)
        b.beam(
          i % 2 ? wood : teak,
          [-0.55, 0.06 + (i % 3) * 0.09, i * 0.044],
          [0.46 + 0.14 * Math.sin(i), 0.12 + (i % 3) * 0.105, i * 0.04],
          0.095,
        )
    } else {
      for (let i = 0; i < 7; i++)
        b.post(i % 2 ? 0xb77234 : 0x986437, 0, 0.03 + i * 0.041, 0, 0.49 + 0.02 * i, 0.045)
      for (let i = 0; i < 16; i++)
        b.post(0xdeaf71, 0.28 * Math.cos(i * 0.393), 0.17, 0.28 * Math.sin(i * 0.393), 0.021, 0.31)
      for (let i = 0; i < 7; i++)
        b.dome(
          j.id === 'coconut' ? 0x85852f : j.id === 'crop' ? 0x5a8d35 : 0xeddaab,
          0.18 * Math.sin(i * 3),
          0.31 + 0.04 * Math.sin(i),
          0.17 * Math.cos(i * 3),
          0.2,
          0.21,
          0.23,
        )
    }
    return b.finish()
  })
  const p = indoors(3, 0, 1.85)
  const b = new Build(scene, sim, 'Canvas satchel', p.x, p.z, home.yaw, p.y)
  b.box(wood, 0, 0.255, 0, 0.44, 0.51, 0.29)
  b.box(0x984923, 0, 0.38, -0.15, 0.46, 0.25, 0.06)
  for (const s of [-1, 1]) {
    b.box(teak, 0.14 * s, 0.31, -0.19, 0.046, 0.38, 0.028)
    b.box(gold, 0.14 * s, 0.24, -0.21, 0.067, 0.055, 0.02)
  }
  const pack = b.finish()
  return (q?: Journey) => {
    pack.visible = !!q && !q.done.has('bag')
    props.forEach((mesh, i) => (mesh.visible = q?.trade.work[jobs[i].id] === 'accepted'))
  }
}
