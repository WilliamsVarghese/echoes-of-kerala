import RAPIER from '@dimforge/rapier3d-compat'
import * as T from 'three'
import { Build, roof, wood, teak, gold, stone } from '../build.ts'
import { height } from '../terrain.ts'
import type { Simulation } from '../../physics/Simulation.ts'
import type { Journey } from '../../story/Journey.ts'

export function storySites(scene: T.Scene, sim: Simulation) {
  const slab = (x: number, z: number, width: number, key: string, rise = 3.2) => {
    const b = new Build(scene, sim, 'Carved sliding stone', 0, 0, 0, 0)
    b.box(stone, 0, 0, 0, width, rise, 0.36)
    for (let i = 0; i < Math.floor(rise / 0.49); i++)
      b.box(i % 2 ? 0x5b5548 : 0x716757, 0, i * 0.49 + 0.35 - rise / 2, 0.19, width - 0.08, 0.46, 0.08)
    for (const n of [-1, 0, 1]) {
      const dx = n * width * 0.29
      b.dome(teak, dx, 0.14, 0.24, 0.57, 0.57, 0.12)
      b.dome(0x9b8969, dx, 0.14, 0.3, 0.5, 0.5, 0.08)
      b.box(gold, dx, 0.14, 0.35, 0.18, 0.18, 0.035, false, Math.PI / 4)
    }
    const door = b.finish(),
      y = height(x, z) + rise / 2 - 0.23
    const solid = sim.world.createCollider(
      RAPIER.ColliderDesc.cuboid(width / 2, rise / 2, 0.18).setTranslation(x, y, z),
    )
    let amount = 0
    return (q: Journey | undefined, dt: number, instant: boolean) => {
      const up = !!q?.done.has(key)
      amount = instant ? Number(up) : T.MathUtils.clamp(amount + (up ? dt : -dt), 0, 1)
      door.visible = !!q && amount < 1
      door.position.set(x, y - (rise + 0.22) * T.MathUtils.smoothstep(amount, 0, 1), z)
      if (solid.isEnabled() !== door.visible) solid.setEnabled(door.visible)
      if (door.visible && (amount > 0 || instant)) solid.setTranslation(door.position)
    }
  }
  const archive = new Build(scene, sim, 'East archive', 8.45, -79)
  for (const side of [-1, 1]) {
    archive.box(0xd2ad76, 1.32 * side, 1.54, 0, 0.26, 3.09, 3.14, true)
    archive.box(stone, 1.32 * side, 0.35, 0, 0.31, 0.7, 3.2)
  }
  archive.box(wood, 0, 1.54, -1.44, 2.72, 3.09, 0.21, true)
  archive.box(teak, 0, 0.4, -1, 1.78, 0.8, 0.48, true)
  archive.box(0xffdfa0, 0, 0.83, -1, 0.58, 0.04, 0.32)
  roof(archive, 0, 3.08, 0, 3.32, 3.9, 1.02)
  archive.finish()
  // Extend into the rock on both sides so the new walking space cannot
  // bypass either puzzle. The western chamber is wider than the east.
  const tunnel = slab(51.4, -86.5, 8.8, 'plates', 7.85)
  const vault = slab(51.2, -92.15, 10.8, 'stone', 6.9)
  const archiveDoor = slab(8.45, -77.46, 2.48, 'discs')
  return (q: Journey | undefined, dt: number, instant = false) => {
    archiveDoor(q, dt, instant)
    tunnel(q, dt, instant)
    vault(q, dt, instant)
  }
}
