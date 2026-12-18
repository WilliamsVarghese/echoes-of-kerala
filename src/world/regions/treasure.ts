import RAPIER from '@dimforge/rapier3d-compat'
import { MathUtils, PointLight, type Scene } from 'three'
import type { Simulation } from '../../physics/Simulation.ts'
import { sites, type TreasureHunt } from '../../story/TreasureHunt.ts'
import { Build, wood, teak, gold, stone, lamp } from '../build.ts'
import { ruin } from '../plan.ts'
import { height } from '../terrain.ts'

export function treasureSites(scene: Scene, sim: Simulation) {
  const local = (name: string) => new Build(scene, sim, name, 0, 0, 0, 0)
  const brass = 0xc0843a,
    jade = 0x216457
  const [x, z] = ruin,
    floor = height(x, z)
  const vault = new Build(scene, sim, 'Ferrymen’s treasury', x, z)
  // An enclosed annex, with the original courtyard as the only entrance.
  for (const s of [-1, 1]) {
    vault.box(stone, s * 1.62, 1.55, -5.45, 0.55, 3.1, 4.15, true)
    vault.box(0x85432e, s * 1.31, 1.46, -3.2, 0.3, 2.92, 0.4, true)
    for (let i = 0; i < 4; i++) {
      vault.box(teak, s * 1.32, 1.51, -3.72 - i * 1.05, 0.18, 2.96, 0.25)
      vault.box(brass, s * 1.31, 2.63, -3.08 - i * 1.05, 0.36, 0.12, 0.34)
    }
    lamp(vault, s * 1.06, 0, -6.76, 1.54)
  }
  vault.box(stone, 0, 1.54, -7.52, 3.65, 3.08, 0.44, true)
  vault.box(0x543525, 0, 2.99, -5.3, 3.82, 0.34, 4.64, true)
  vault.box(0x84432e, 0, 2.73, -3.42, 2.51, 0.38, 0.5, true)
  for (let i = 0; i < 5; i++) {
    vault.box(wood, 0, 2.77, -3.34 - i * 0.87, 3.01, 0.17, 0.21)
    vault.box(jade, 0, 0.018, -3.75 - i * 0.68, 1.6, 0.026, 0.65)
    vault.box(gold, 0, 0.036, -3.75 - i * 0.68, 0.21, 0.015, 0.21, false, 0.785)
  }
  vault.box(teak, 0, 0.32, -6.61, 1.5, 0.61, 0.9, true)
  vault.box(0xa95a27, 0, 0.43, -6.61, 1.51, 0.28, 0.92)
  for (const s of [-1, 1]) vault.box(gold, s * 0.52, 0.32, -6.61, 0.11, 0.63, 0.94)
  for (let i = 0; i < 32; i++)
    vault.post(
      i % 2 ? gold : 0xffd56f,
      Math.cos(i * 4) * 0.57,
      0.63 + 0.026 * (i % 4),
      -6.6 + Math.sin(i * 1.82) * 0.29,
      0.117,
      0.04,
    )
  vault.box(0xffdfa1, 0.08, 0.72, -6.56, 0.59, 0.025, 0.31, false, -0.23)
  vault.finish()
  const glow = new PointLight(0xffb751, 9, 4.5, 1.6)
  glow.position.set(x, floor + 2.04, z - 5.85)
  scene.add(glow)
  const cover = local('Ferrymen’s chest')
  cover.box(wood, 0, 0.101, 0.46, 1.54, 0.22, 0.94)
  cover.box(teak, 0, 0.223, 0.46, 1.41, 0.077, 0.85)
  for (const s of [-1, 1]) cover.box(gold, s * 0.52, 0.139, 0.46, 0.11, 0.27, 0.98)
  cover.box(gold, 0, 0.14, 0.94, 0.23, 0.18, 0.034)
  const lid = cover.finish()
  lid.position.set(x, floor + 0.62, z - 7.08)
  const panel = local('Lotus lock')
  panel.box(0x93442f, 0, 0, 0, 2.4, 2.68, 0.435)
  for (let i = 0; i < 6; i++)
    panel.box(i % 2 ? 0x753b28 : 0x864732, 0, i * 0.42 - 1.08, 0.227, 2.33, 0.404, 0.053)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    panel.dome(i % 2 ? gold : brass, Math.sin(a) * 0.43, Math.cos(a) * 0.43, 0.26, 0.221, 0.221, 0.09)
    panel.beam(brass, [0, 0, 0.27], [Math.sin(a) * 0.46, Math.cos(a) * 0.46, 0.27], 0.087)
  }
  panel.dome(jade, 0, 0, 0.32, 0.55, 0.55, 0.08)
  panel.dome(0x1a1612, 0, 0.05, 0.37, 0.113, 0.113, 0.029)
  panel.box(0x1a1612, 0, -0.046, 0.37, 0.072, 0.156, 0.04)
  const gate = panel.finish()
  gate.position.set(x, floor + 1.32, z - 3.44)
  // Dynamic doors belong only in Rapier. A static BVH proxy would leave an
  // invisible camera barrier in the passage after the seal has moved.
  const solid = sim.world.createCollider(
    RAPIER.ColliderDesc.cuboid(1.2, 1.34, 0.22).setTranslation(...gate.position.toArray()),
  )
  const dial = local('Western petal')
  dial.post(brass, 0, 0, 0, 0.48, 0.067)
  dial.box(jade, 0, 0.045, 0, 0.24, 0.04, 0.24, false, 0.785)
  dial.face(0xffebb0, [-0.105, 0.078, -0.12], [0, 0.078, -0.71], [0.105, 0.078, -0.12])
  const petal = dial.finish()
  petal.position.copy(sites.lotus)
  const oil = local('Portable oil lamp')
  lamp(oil, 0, 0, 0, 0.69)
  const bowl = oil.finish()
  bowl.position.copy(sites.lamp)
  bowl.position.y -= 0.65
  const cairn = new Build(scene, sim, 'Pool cairn', sites.mirror.x, sites.mirror.z)
  for (let i = 0; i < 3; i++)
    cairn.dome(
      i === 1 ? 0x72614e : 0x525043,
      0,
      0.121 + i * 0.191,
      0,
      1.27 - i * 0.2,
      0.36,
      1.05 - i * 0.12,
    )
  cairn.collider(0, 0.27, 0, 0.81, 0.55, 0.66)
  cairn.finish()
  const disc = local('Hand mirror')
  disc.dome(gold, 0, 0.22, 0, 0.52, 0.54, 0.105)
  disc.dome(0x9dd8df, 0, 0.22, 0.019, 0.445, 0.462, 0.09)
  disc.box(gold, 0, -0.047, 0, 0.069, 0.295, 0.057)
  const mirror = disc.finish()
  mirror.position.copy(sites.mirror)
  const beam = new PointLight(0xffcf71, 0, 3)
  beam.position.copy(sites.tablet)
  beam.position.z += 0.7
  scene.add(beam)
  let previous = -1
  return (hunt: TreasureHunt) => {
    const open = MathUtils.smoothstep(hunt.gateLift, 0, 1)
    if (previous !== open) {
      gate.position.y = floor + 1.32 - open * 2.83
      solid.setTranslation(gate.position)
      previous = open
    }
    lid.rotation.x = -1.48 * MathUtils.smoothstep(hunt.chestLift, 0, 1)
    petal.rotation.y = hunt.solvedLotus ? Math.PI / 2 : 0
    bowl.visible = hunt.solvedLotus && !hunt.bag.has('lamp') && !hunt.bag.has('lantern')
    mirror.visible = hunt.solvedLotus && !hunt.bag.has('mirror') && !hunt.bag.has('lantern')
    beam.intensity = hunt.illuminated ? 5 : 0
  }
}
