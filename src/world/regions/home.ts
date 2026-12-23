import { Mesh, MeshStandardMaterial, type Scene } from 'three'
import { modelLoader } from '../../assets/models.ts'
import { paintHome } from '../../render/villageColours.ts'
import type { Simulation } from '../../physics/Simulation.ts'
import { Build, wood, teak, gold, lamp } from '../build.ts'
import { home } from './west.ts'
import { height, randomSource } from '../terrain.ts'

export async function loadHome() {
  try {
    const { scene } = await modelLoader().loadAsync('/assets/props/arjun-home.glb')
    const shell = scene.getObjectByName('ArjunHome')
    if (!(shell instanceof Mesh && shell.material instanceof MeshStandardMaterial && shell.material.map))
      throw Error('Missing house surface')
    return shell
  } catch (error) {
    console.warn('Could not load Indian House Old. Using the original home.', error)
    return undefined
  }
}

// The supplied scan is the exterior. The original story room backs its
// walls and has a level passage through the opening cut by import-home.ts.
export function placeHome(scene: Scene, shell: Mesh, b: Build) {
  shell.position.set(home.x, height(home.x, home.z), home.z)
  shell.rotation.y = home.yaw
  shell.castShadow = shell.receiveShadow = true
  paintHome(shell)
  scene.add(shell)
  const w = home.w / 2,
    d = home.d / 2
  b.tiles(5)
  b.box(home.paint, 0, 1.54, -d, home.w, 3.08, 0.18)
  b.collider(0, 1.54, -d - 0.18, home.w, 3.08, 0.54)
  for (const s of [-1, 1]) {
    b.box(home.paint, s * w, 1.54, 0, 0.18, 3.08, home.d)
    b.collider(s * (w + 0.16), 1.54, 0, 0.5, 3.08, home.d + 0.8)
    b.box(home.paint, (s * (w + 1.12)) / 2, 1.54, d, w - 1.12, 3.08, 0.18)
    b.collider((s * (w + 1.12)) / 2, 1.54, d + 0.18, w - 1.12, 3.08, 0.54)
  }
  b.box(home.paint, 0, 2.83, d, 2.25, 0.52, 0.18, true)
  b.tiles(0)
  b.box(0x945232, 0, -0.082, 0.91, home.w + 0.58, 0.18, home.d + 2.23)
  // The recessed side windows of the scan intersect the room lining.
  // Back each reveal with painted shutters.
  for (const s of [-1, 1]) {
    b.box(0x163931, s * 4.47, 1.76, 0.96, 0.11, 1.62, 1.94)
    for (let j = -4; j <= 4; j++) b.box(0x397362, s * 4.54, 1.76 + j * 0.168, 0.96, 0.08, 0.135, 1.8)
    for (const k of [-1, 1]) {
      b.box(0x164538, s * 4.63, 1.76, 0.96 + k * 0.96, 0.21, 1.76, 0.12)
      b.box(0x164538, s * 4.63, 1.76 + k * 0.84, 0.96, 0.21, 0.105, 2.02)
    }
    b.box(0x164538, s * 4.62, 1.76, 0.96, 0.15, 1.62, 0.064)
  }
  // Only the left platform was cut when the doorway was centred.
  b.box(0xad885e, -1.185, 0.362, 4.45, 0.124, 0.73, 1.56)
  b.box(teak, 0, 3.07, 0, home.w + 0.1, 0.14, home.d + 0.2)
  b.collider(0, 3.035, 0.65, 10.65, 0.09, 9.7)
  // Hipped roof camera planes and the masonry seats flanking the path.
  for (const s of [-1, 1]) {
    b.panel(
      [-5.45, 3, 0.64 + s * 4.95],
      [5.45, 3, 0.64 + s * 4.95],
      [2.3, 5.05, 0.64],
      [-2.3, 5.05, 0.64],
    )
    b.panel([s * 5.45, 3, -4.31], [s * 5.45, 3, 5.59], [s * 2.3, 5.05, 0.64])
    const inner = s < 0 ? 1.12 : 1.42
    b.collider((s * (4.72 + inner)) / 2, 0.39, 4.36, 4.72 - inner, 0.78, 1.63)
    b.collider(s * 4.18, 1.58, 5.02, 0.32, 2.96, 0.32)
    // Open door leaves face the room, clear of the scripted route.
    b.box(0x1e5143, s * 1.12, 1.31, 3.43, 0.18, 2.62, 0.72, true)
    b.box(0x31715a, s * 1.04, 1.27, 2.65, 0.1, 2.54, 1.06, true)
    for (const y of [0.45, 1.27, 2.09]) {
      b.box(0x12392f, s * 0.982, y, 2.65, 0.032, 0.72, 0.89)
      b.box(0x39775e, s * 0.958, y, 2.65, 0.018, 0.61, 0.77)
    }
    b.dome(gold, s * 0.92, 1.18, 2.25, 0.096, 0.103)
  }
  b.collider(-1.37, 1.6, 5, 0.27, 2.95, 0.27)
  b.box(0x1e5143, 0, 2.59, 3.43, 2.51, 0.18, 0.76, true)
  b.box(teak, 0, 2.74, 3.8, 2.62, 0.1, 0.16)
}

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
