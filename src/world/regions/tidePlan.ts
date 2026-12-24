import { Vector3 } from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import type { Simulation } from '../../physics/Simulation.ts'

// Separate height band above the terrain. The same physics controller, save
// coordinates and camera sweeps work on both sides of the vault.
export const tideLevel = 90
export const inGardens = (y: number) => y >= tideLevel - 1 && y < tideLevel + 6
export const gate = new Vector3(64, -6, -73)
export const landing = new Vector3(0, tideLevel + 0.16, 16)
export const arch = new Vector3(0, tideLevel + 0.16, 20)
export const shrines = [
  { id: 'coins', name: 'Coins', at: new Vector3(-13, tideLevel + 0.16, 10) },
  { id: 'ornaments', name: 'Necklace', at: new Vector3(-13, tideLevel + 0.16, -10) },
  { id: 'manuscripts', name: 'Manuscripts', at: new Vector3(13, tideLevel + 0.16, -10) },
  { id: 'sculpture', name: 'Guardian', at: new Vector3(13, tideLevel + 0.16, 10) },
]
type Rect = [x: number, z: number, width: number, depth: number]
export const paths: Rect[] = [
  [0, 16.65, 3.6, 9.7],
  [0, 0, 3.6, 16.4],
  [0, 10, 19, 3.6],
  [0, -10, 19, 3.6],
  [-13, 0, 3.6, 13],
  [13, 0, 3.6, 13],
  ...shrines.map(({ at }): Rect => [at.x, at.z, 7, 7]),
]
export const columns = [
  [-2.3, -2.3],
  [-2.3, 2.3],
  [2.3, -2.3],
  [2.3, 2.3],
]
const installed = new WeakSet<Simulation>()
export function prepareGardens(sim: Simulation) {
  if (installed.has(sim)) return
  const box = (x: number, z: number, w: number, d: number, y: number, h: number) =>
    sim.world.createCollider(
      RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, tideLevel + y + h / 2, z),
    )
  box(0, 0, 46, 46, -1, 1)
  for (const sign of [-1, 1]) {
    box(sign * 22, 0, 1, 46, 0, 6)
    box(0, sign * 22, 46, 1, 0, 6)
    box(sign * 1.85, arch.z, 0.55, 0.55, 0, 4)
  }
  for (const path of paths) box(...path, 0, 0.16)
  for (const {
    at: { x, z },
  } of shrines) {
    for (const [dx, dz] of columns) box(x + dx, z + dz, 0.44, 0.44, 0, 3.8)
    box(x, z, 1.65, 1.13, 0, 1.08)
    box(x, z, 6.6, 6.6, 3.75, 0.24)
  }
  box(0, 0, 3.5, 3.5, 0, 2.8)
  installed.add(sim)
}
