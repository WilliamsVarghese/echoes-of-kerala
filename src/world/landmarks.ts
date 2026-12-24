import { PointLight, type Scene, type IUniform } from 'three'
import { highlands } from './regions/highlands.ts'
import { gateRows } from './regions/templeArt.ts'
import { treasureSites } from './regions/treasure.ts'
import type { Simulation } from '../physics/Simulation.ts'
import { Build, roof, column, wood, teak, stone, gold, lamp } from './build.ts'
import { cave, temple, ruin } from './plan.ts'
import { height, randomSource } from './terrain.ts'

// Low relief cut into a single batched wall face. Visual only, the wall
// and gate panels still define camera and walking collision.
function rosette(b: Build, x: number, y: number, z: number, r: number, brass: boolean) {
  const rim = brass ? 0xb58032 : 0x665948,
    lit = brass ? 0xdea555 : 0x988971
  if (!brass) b.tiles(10)
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5
    const at = (theta: number, radius: number, h: number): [number, number, number] => [
      x + r * radius * Math.cos(theta),
      y + r * radius * Math.sin(theta),
      z + h,
    ]
    const foot = at(a, 0.06, 0.012),
      tip = at(a, 1, 0.019),
      apex = at(a, 0.59, 0.054)
    for (const sign of [-1, 1]) {
      const flank = at(a + sign * 0.29, 0.61, 0)
      b.face(sign > 0 ? lit : rim, apex, flank, foot)
      b.face(sign > 0 ? rim : lit, apex, flank, tip)
    }
  }
  b.dome(lit, x, y, z + 0.034, 0.41 * r, 0.41 * r, 0.083)
  b.tiles(0)
}

function shrine(b: Build, carvedGate: boolean) {
  const ivory = 0xffdfac,
    red = 0xa6321e
  // The rear shrine is enclosed. The colonnade, courtyard and gate are walkable.
  b.box(0xb47f54, 0, -0.066, 0, 14, 0.16, 12)
  b.box(ivory, 0, 2.09, 0, 9.6, 4.18, 8.1, true)
  b.box(stone, 0, 0.46, 0, 9.82, 0.92, 8.33)
  b.box(red, 0, 1.04, 0, 9.73, 0.24, 8.23)
  for (const s of [-1, 1]) {
    b.box(wood, s * 0.85, 1.7, 4.15, 1.68, 3.43, 0.23)
    for (let k = 0; k < 5; k++) {
      b.box(teak, s * 0.85, 0.36 + k * 0.63, 4.287, 1.5, 0.49, 0.07)
      rosette(b, s * 0.85, 0.36 + k * 0.63, 4.325, 0.216, true)
    }
    b.box(gold, s * 1.83, 1.76, 4.3, 0.14, 3.52, 0.23)
    b.box(red, s * 3.51, 2.46, 4.06, 2.06, 1.84, 0.12)
    for (let k = 0; k < 7; k++) b.box(wood, s * (2.72 + k * 0.26), 2.46, 4.16, 0.129, 1.85, 0.1)
    for (let k = -2; k <= 2; k++) column(b, s * 6, k * 2.33, 0, 4.15, 0.36)
    for (const x of [2.7, 5.87]) column(b, s * x, 5.58, 0, 4.15, 0.36)
    for (const x of [3.8, 5.2, 6.6]) {
      lamp(b, s * x, 0, 7.2, 1.73)
      b.collider(s * x, 0.8, 7.2, 0.32, 1.6, 0.32)
    }
  }
  // Flower torans hung under the deep eaves and brass bells at the entrance.
  for (let span = -2; span < 2; span++) {
    for (let j = 0; j < 16; j++) {
      const x = 3 * (span + j / 16),
        dip = 0.36 * Math.sin((Math.PI * j) / 16)
      b.dome(j % 3 === 0 ? 0xc84d14 : 0xf9ae23, x, 3.83 - dip, 5.84, 0.216, 0.178, 0.14)
      if (j % 2 === 0)
        b.face(
          0x4c832c,
          [x - 0.09, 3.81 - dip, 5.86],
          [x + 0.11, 3.81 - dip, 5.86],
          [x - 0.045, 3.48 - dip, 5.86],
        )
    }
  }
  for (const sign of [-1, 1]) {
    const x = 2.24 * sign
    b.post(gold, x, 3.48, 5.82, 0.034, 0.86)
    b.cone(gold, x, 3.09, 5.82, 0.37, 0.41)
    b.post(0xb17123, x, 2.89, 5.82, 0.39, 0.056)
    b.dome(gold, x, 2.8, 5.82, 0.087, 0.132)
    for (let j = 0; j < 5; j++) {
      const y = 0.38 + j * 0.63
      for (const u of [0.29, 1.42]) b.dome(gold, sign * u, y, 4.34, 0.073, 0.073)
    }
  }
  b.box(gold, 0, 3.52, 4.27, 3.86, 0.17, 0.25)
  // A ring of flower petals on the courtyard paving.
  b.post(0xb3351f, 0, 0.012, 10, 3.9, 0.022)
  b.post(0xf7c441, 0, 0.025, 10, 3.68, 0.018)
  b.post(0x91401d, 0, 0.036, 10, 3.44, 0.018)
  for (let j = 0; j < 16; j++) {
    const a = (j * Math.PI) / 8
    b.box(
      j % 2 ? 0xffac13 : 0xffde95,
      Math.sin(a) * 1.09,
      0.052,
      10 + Math.cos(a) * 1.09,
      0.34,
      0.02,
      0.9,
      false,
      a,
    )
    b.post(0xffcc33, Math.sin(a) * 1.5, 0.054, 10 + Math.cos(a) * 1.5, 0.35, 0.02)
  }
  b.post(gold, 0, 0.052, 10, 1.19, 0.022)
  b.post(red, 0, 0.064, 10, 0.89, 0.016)
  b.post(0xffde87, 0, 0.077, 10, 0.54, 0.014)
  b.box(teak, 0, 4, 5.58, 13.12, 0.33, 0.45)
  roof(b, 0, 4.25, 0, 15.7, 13.27, 3.15, 0xa5351d)
  b.box(ivory, 0, 6.92, 0, 8.17, 2.98, 7.13)
  for (const s of [-1, 1])
    for (let i = -8; i <= 8; i++) {
      b.box(wood, i * 0.463, 7.44, s * 3.61, 0.31, 1.91, 0.17)
      b.box(wood, s * 4.12, 7.44, i * 0.405, 0.17, 1.91, 0.26)
    }
  b.box(gold, 0, 8.03, 0, 8.58, 0.155, 7.46)
  roof(b, 0, 8.53, 0, 11.38, 10.33, 3.05, 0xb44520)
  b.box(red, 0, 11.14, 0, 4.85, 2.63, 4.42)
  b.box(gold, 0, 12.18, 0, 5.06, 0.16, 4.65)
  roof(b, 0, 12.53, 0, 7.38, 6.58, 2.56, 0x9f3016)
  for (let j = -1; j <= 1; j++) {
    b.dome(gold, j * 0.72, 15.32, 0, 0.4, 0.62)
    b.cone(gold, j * 0.72, 15.9, 0, 0.23, 0.82)
  }
  for (const s of [-1, 1]) {
    for (const z of gateRows) {
      if (carvedGate) b.collider(s * 2.72, 1.89, z, 0.66, 3.78, 0.66)
      else column(b, s * 2.72, z, 0, 3.78, 0.36)
    }
    b.box(red, s * 6.74, 0.88, 20, 7.5, 1.76, 0.51, true)
    // Overhang the gate ends so the trim and the red wall don't share a face.
    b.box(ivory, s * 6.74, 1.7, 20, 7.54, 0.26, 0.61)
    b.box(teak, s * 6.74, 1.92, 20, 7.58, 0.19, 0.83)
    b.box(0xa74f35, s * 10.25, 0.61, 7, 0.45, 1.22, 26, true)
    b.box(stone, s * 10.25, 1.27, 7, 0.58, 0.17, 26)
    for (let j = 0; j < 8; j++) {
      const z = 10 + j * 1.06
      b.post(0x8b472a, s * 8, 0.28, z, 0.74, 0.56)
      b.dome(j % 2 ? 0xff8f16 : 0xffc136, s * 8, 0.71, z, 0.86, 0.57)
    }
  }
  roof(b, 0, 3.89, 20, 8.32, 5.64, 2.16)
  for (let j = -1; j <= 1; j++) b.dome(gold, j * 1.1, 6.26, 20, 0.34, 0.57)
  // A brass lamp tower and a pennant, offset to leave the processional axis clear.
  b.post(stone, -4.8, 0.4, 12, 1.73, 0.8, true)
  b.post(gold, -4.8, 4.52, 12, 0.23, 8.2, true)
  for (let j = 0; j < 7; j++) b.dome(gold, -4.8, 1.22 + j * 0.56, 12, 1.53 - 0.119 * j, 0.19)
  b.face(0xe96812, [-4.8, 8.57, 12], [-2.39, 8.09, 12], [-4.8, 7.52, 12])
  b.dome(gold, -4.8, 8.64, 12, 0.38, 0.45)
  b.finish()
}

function courtyard(b: Build) {
  for (const s of [-1, 1]) {
    b.box(0x96533a, s * 4.12, 1.2, 0, 0.4, 2.4, 7.12, true)
    b.box(0x607136, s * 4.12, 2.39, 0, 0.47, 0.14, 7.12)
    b.box(0x884831, s * 3, 1.05, 3.46, 2.36, 2.1, 0.42, true)
    b.box(stone, s * 1.93, 1.54, 3.46, 0.5, 3.08, 0.5, true)
    for (let j = 0; j < 4; j++) rosette(b, s * 1.93, 0.51 + j * 0.57, 3.716, 0.213, false)
    // Stepped laterite cornice and vine-covered joints frame the seal.
    for (let i = 0; i < 5; i++) {
      const y = 0.27 + i * 0.42
      b.tiles(10)
      b.box(i % 2 ? 0x87482f : 0x753f2a, 3.12 * s, y, 3.68, 1.75, 0.392, 0.1)
      b.tiles(0)
      b.box(0x40402e, (2.73 + 0.65 * (i % 2)) * s, y, 3.74, 0.027, 0.38, 0.03)
    }
    for (let k = 0; k < 3; k++)
      b.box(
        k === 1 ? 0x98573a : stone,
        1.93 * s,
        2.72 + 0.151 * k,
        3.46,
        0.66 + 0.13 * k,
        0.15,
        0.66 + 0.1 * k,
      )
    for (let k = 0; k < 13; k++) {
      const x = (2.31 + k * 0.152) * s
      const length = 0.15 + 0.71 * (0.5 + 0.5 * Math.sin(k * 2.62))
      b.beam(0x32512a, [x, 2.22, 3.8], [x - 0.1, 2.2 - length, 3.82], 0.033)
      for (let j = 0; j < 4; j++)
        b.dome(
          j % 2 ? 0x588032 : 0x3c612a,
          x + Math.sin(j * 4) * 0.085,
          2.2 - length * j * 0.27,
          3.84,
          0.2,
          0.179,
          0.062,
        )
    }
    b.beam(teak, [s * 4.12, 2.55, -3.42], [s * 3, 2.41, 3.46], 0.25)
    for (let j = 0; j < 4; j++) {
      const x = s * (2.14 + 0.54 * j)
      b.box(0x85523f, x, 2.1 + 0.09 * j, 3.46, 0.53, 0.13 + 0.18 * j, 0.42)
    }
  }
  // Leave a central opening for the movable seal and its passage.
  for (const s of [-1, 1]) b.box(0x8f4733, s * 2.73, 1.48, -3.44, 3.06, 2.96, 0.44, true)
  b.box(teak, 0, 2.98, 3.46, 4.6, 0.27, 0.47, true)
  for (let j = 0; j < 5; j++) b.box(0x586832, -3 + j * 1.3, 2.98, -3.44, 0.79, 0.14, 0.45)
  b.finish()
}

function hollow(scene: Scene, sim: Simulation) {
  const [x, z] = cave
  const base = height(x, z + 1)
  let b = new Build(scene, sim, 'Stone Hollow', x, z, 0, base)
  // Two-metre sections measured at shoulder height on the fitted mesh.
  // Each row gives the inner and outer distances from the puzzle path
  // on the west and east sides, then the clearance under the vault.
  const sections = [
    [3.85, 7.15, 3.1, 5.2, 5.9],
    [3.75, 8, 3.35, 5.2, 6.25],
    [3.78, 8.6, 3.27, 5.15, 6.38],
    [4, 9.2, 3.17, 5.1, 6.4],
    [4.45, 9.4, 3.25, 5.6, 6.3],
    [5.48, 10.15, 4, 8.7, 6.18],
    [5.7, 10.25, 4.13, 9.5, 5.9],
    [5.08, 10.15, 3.85, 9.5, 5.35],
    [4.54, 10, 3.52, 9.5, 4.49],
    [4, 9.8, 3, 9.3, 4.1],
  ]
  for (const [j, [west, westEdge, east, eastEdge, vault]] of sections.entries()) {
    const dz = 1 - 2 * j
    const y = height(x, z + dz) - base
    for (const s of [-1, 1]) {
      const inside = s < 0 ? west : east,
        outside = s < 0 ? westEdge : eastEdge
      const center = (s * (inside + outside)) / 2
      b.collider(center, y + 3.6, dz, outside - inside, 10, 2.1)
      // Stand-in rock follows the same profile until the GLB arrives.
      b.box(0x39332d, center, y + 3.6, dz, outside - inside, 9.5, 2.23)
      b.dome(j % 2 ? 0x615b4b : 0x504e40, center, y + 2.7, dz, outside - inside + 0.37, 7.2, 3.45)
      b.dome(0x546728, center, y + 7.78, dz, outside - inside + 0.55, 1.58, 3.72)
    }
    const middle = (east - west) / 2
    b.dome(0x554e40, middle, y + vault + 1.42, dz, west + east + 4, 3.12, 4.6)
    b.dome(0x49632c, middle, y + vault + 2.35, dz, west + east + 3, 1.68, 4.31)
    b.box(0x423931, middle, y + vault + 0.75, dz, west + east + 2, 1.5, 2.32, true)
  }
  b.collider(4.47, 1.4, 3, 0.92, 4.6, 2)
  b.collider(0, 1.8, -18.85, 15.5, 5.2, 1.36)
  b.collider(0, 0.25, -17.3, 10.4, 8, 3.1)
  // Fractured basalt follows the existing collision shell. Keep the centre
  // and camera path clear while breaking up the silhouette and straight walls.
  const chips = randomSource(82)
  for (let j = 0; j < 21; j++) {
    const dz = 2 - j,
      h = height(x, z + dz) - base,
      row = sections[Math.min(sections.length - 1, Math.floor(j / 2))]
    for (const side of [-1, 1]) {
      const span = (side < 0 ? row[0] : row[2]) + 0.38
      const rock = () => [0x4d4339, 0x393831, 0x514e42, 0x665543][Math.floor(chips() * 4)]
      for (let k = 0; k < 4; k++) {
        const w = 0.73 + chips() * 0.9
        b.dome(
          rock(),
          side * (span + w * 0.32 - 0.21),
          h + 0.91 * k,
          dz + chips() * 0.25,
          w,
          1.44 + chips() * 0.89,
          1.79,
        )
      }
      b.dome(rock(), side * (span - 0.62), h + row[4] - 0.18, dz, 2.42, 1.53, 1.89)
      if (j % 2 === 0) {
        const u = side * (span - 0.56 * chips())
        b.cone(0x776044, u, h + 0.28, dz, 0.43, 0.67)
        b.dome(rock(), u, h + 0.16, dz + 0.37, 0.49, 0.46, 0.72)
      }
    }
    b.dome(0x474236, 0.3 * Math.sin(j), h + row[4] + 0.5, dz, 6.36, 1.22, 1.82)
  }
  for (const side of [-1, 1])
    for (let k = 0; k < 5; k++) {
      const u = side * ((side < 0 ? 4.5 : 3.86) + 0.46 * k)
      b.dome(0x48483c, u, 2.2, 2.36, 1.84, 6.43 + chips(), 2.22)
      b.dome(0x486526, u, 5.72, 2.26, 2.13, 0.92, 2.4)
    }
  for (let k = -9; k <= 9; k++) {
    const u = k * 0.45
    const y = 5.96 - 0.088 * u * u
    b.dome(0x655946, u, y + 0.65, 2.48, 1.55, 1.36 + chips() * 0.33, 1.96)
    b.dome(0x486724, u, y + 1.32, 2.51, 1.49, 0.92, 2.02)
    const depth = 0.32 + chips() * 0.82
    for (let j = 0; j < 6; j++)
      b.dome(
        j % 2 ? 0x657b30 : 0x3f6328,
        u + 0.076 * Math.sin(j * 2),
        y + 1.16 - j * 0.185 * depth,
        3.33,
        0.237,
        0.27,
        0.128,
      )
  }
  // Keep the lamps, tablet and backing rock independent of the streamed shell.
  b.finish()
  b = new Build(scene, sim, 'Stone Hollow seals', x, z, 0, base)
  b.box(0x45392d, 0, 0.25, -17.3, 10.4, 8, 3.1)
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12
    b.box(
      i % 3 ? gold : 0xb7591a,
      0.91 * Math.sin(a),
      -1.55 + 0.91 * Math.cos(a),
      -15.31,
      0.06,
      0.077,
      0.046,
    )
  }
  // A recessed carved panel marks the end of this exploration route.
  b.box(0x352c29, 0, -1.5, -15.67, 3.6, 3.85, 0.2, true)
  for (let j = 0; j < 4; j++) {
    const r = 1.62 - j * 0.14,
      front = -15.53 + j * 0.055
    b.face(
      [0x8c663c, 0x382c23, 0xb6803d, 0x4b392b][j],
      [0, -1.55 + r, front],
      [-r, -1.55, front],
      [0, -1.55 - r, front],
      [r, -1.55, front],
    )
  }
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6
    b.dome(gold, 0.58 * Math.sin(a), -1.55 + 0.58 * Math.cos(a), -15.28, 0.18, 0.18, 0.16)
  }
  b.dome(0xd58b2e, 0, -1.55, -15.29, 0.72, 0.72, 0.19)
  const glow = new PointLight(0xffa340, 14, 8, 1.6)
  glow.position.set(x, base - 0.84, z - 12.6)
  scene.add(glow)
  for (const s of [-1, 1]) {
    lamp(b, s * 1.8, height(x, z - 2) - base, -2, 1.36)
    b.box(stone, s * 2, -2.81, -13.4, 1.19, 1.21, 1.3, true)
    lamp(b, s * 2, -2.21, -13.4, 1.34)
  }
  b.finish()
}

export function landmarks(
  scene: Scene,
  sim: Simulation,
  clock: IUniform<number> = { value: 0 },
  carvedGate = false,
) {
  highlands(scene, sim, clock)
  shrine(new Build(scene, sim, 'Lotus Temple', ...temple), carvedGate)
  courtyard(new Build(scene, sim, 'Old Courtyard', ...ruin))
  hollow(scene, sim)
  return treasureSites(scene, sim)
}
