import type { Mesh, Scene } from 'three'
import { garden, placeHome } from './regions/home.ts'
import { heirloom } from './regions/heirloom.ts'
import type { Simulation } from '../physics/Simulation.ts'
import { plots, shops, well, type Plot } from './plan.ts'
import { Build, roof, column, wood, teak, tile, stone, gold, lamp } from './build.ts'

function room(b: Build, p: Plot, index: number) {
  const w = p.w / 2,
    d = p.d / 2
  const cloth = [0x216a68, 0xaa3e2d, 0xe09b35][index % 3]
  b.box(0xb36939, 0, 0.016, 0.15, 3.06, 0.013, 2.19)
  b.box(cloth, 0, 0.027, 0.15, 2.92, 0.015, 2.03)
  for (let k = -4; k <= 4; k++) {
    b.box(0xf7d488, k * 0.32, 0.042, 0.15, 0.035, 0.01, 1.93)
    b.box(0xeeb363, k * 0.32, 0.045, 0.15, 0.155, 0.01, 0.155, false, 0.785)
  }
  const x = 1.14 - w
  b.box(teak, x, 0.31, 1.75 - d, 1.63, 0.55, 2.45, true)
  b.box(0xffefc2, x, 0.63, 1.75 - d, 1.61, 0.17, 2.4)
  b.box(cloth, x, 0.734, 2.13 - d, 1.64, 0.05, 1.61)
  b.box(0xffcd71, x, 0.765, 1.49 - d, 1.66, 0.02, 0.09)
  b.dome(0xfff2d7, x, 0.82, 0.97 - d, 1.16, 0.24, 0.52)
  const desk = w - 1.43
  b.box(wood, desk, 0.82, 1 - d, 1.94, 0.12, 0.97)
  b.collider(desk, 0.42, 1 - d, 1.94, 0.84, 0.97)
  for (const s of [-1, 1])
    for (const t of [-1, 1]) b.box(teak, desk + s * 0.84, 0.42, 1 - d + 0.36 * t, 0.09, 0.84, 0.09)
  b.box(0x963729, desk, 0.92, 1 - d, 0.51, 0.09, 0.36)
  b.box(0xffdf9f, desk, 0.978, 1 - d, 0.46, 0.024, 0.33)
  lamp(b, desk + 0.65, 0.89, 1 - d, 0.56)
  b.box(wood, desk - 0.3, 0.26, 2 - d, 0.57, 0.5, 0.53, true)
  b.box(teak, w - 0.58, 1, d - 1.36, 0.71, 2, 1.4, true)
  for (let j = 0; j < 3; j++) {
    b.box(wood, w - 0.954, 0.41 + j * 0.57, d - 1.36, 0.05, 0.49, 1.24)
    b.dome(gold, w - 1, 0.41 + j * 0.57, d - 1.36, 0.087, 0.086)
  }
  // Desk drawers, handles, stacked books, a drinking tumbler and writing tools.
  for (const s of [-1, 1]) {
    b.box(teak, desk + 0.43 * s, 0.654, 1 - d, 0.84, 0.222, 0.88)
    b.box(0x955638, desk + 0.43 * s, 0.654, 1.45 - d, 0.76, 0.162, 0.035)
    b.box(gold, desk + 0.43 * s, 0.654, 1.487 - d, 0.185, 0.036, 0.041)
  }
  for (let j = 0; j < 3; j++) {
    b.box(0xf1ddb1, desk - 0.31, 1.037 + j * 0.057, 1.18 - d, 0.35, 0.043, 0.236, false, j * 0.21)
    b.box(
      [0x17483d, 0x662323, 0x2a3e60][j],
      desk - 0.31,
      1.065 + j * 0.057,
      1.18 - d,
      0.36,
      0.012,
      0.248,
      false,
      j * 0.21,
    )
  }
  b.post(0x935037, desk + 0.27, 1.001, 0.735 - d, 0.14, 0.23)
  for (let j = 0; j < 4; j++)
    b.beam(
      j % 2 ? teak : gold,
      [desk + 0.27, 1.07, 0.735 - d],
      [desk + 0.19 + 0.051 * j, 1.21 + j * 0.018, 0.74 - d],
      0.015,
    )
  b.post(0xba8554, desk + 0.24, 0.969, 1.29 - d, 0.14, 0.176)
  b.post(0x43311e, desk + 0.24, 1.061, 1.29 - d, 0.123, 0.01)
  if (index === 0) return
  b.box(wood, 0, 1.74, -d + 0.14, 1.6, 1.18, 0.075)
  b.box(0x42958b, 0, 1.74, -d + 0.19, 1.39, 0.99, 0.036)
  b.dome(0xf5c564, 0.21, 1.87, -d + 0.22, 0.48, 0.48, 0.04)
  b.face(0x234f3b, [-0.69, 1.25, -d + 0.25], [-0.13, 1.97, -d + 0.25], [0.69, 1.25, -d + 0.25])
}

function house(b: Build, p: Plot, i: number) {
  const w = p.w / 2,
    d = p.d / 2
  const wall = (x: number, z: number, dx: number, dz: number) => {
    b.tiles(5)
    b.box(p.paint, x, 1.55, z, dx, 3.1, dz, true)
    b.tiles(0)
    b.box(i % 3 === 0 ? 0x993d22 : p.trim, x, 0.24, z, dx + 0.036, 0.48, dz + 0.036)
    b.box(wood, x, 0.55, z, dx + 0.049, 0.07, dz + 0.049)
  }
  // Fired clay water vessel and brass cup on the existing desk.
  b.dome(0x864527, w - 1.03, 1.044, 1.23 - d, 0.29, 0.33)
  b.post(0x704026, w - 1.03, 1.207, 1.23 - d, 0.137, 0.089)
  b.post(0x472319, w - 1.03, 1.248, 1.23 - d, 0.171, 0.024)
  b.post(gold, w - 1.32, 0.958, 1.34 - d, 0.111, 0.157)
  const opening = 1.12
  b.box(0x945232, 0, -0.082, 0.91, p.w + 0.54, 0.18, p.d + 2.23)
  wall(0, -d, p.w, 0.18)
  for (const s of [-1, 1]) {
    wall(s * w, 0, 0.18, p.d)
    wall(s * (w + opening) * 0.5, d, w - opening, 0.18)
    const x = s * w * 0.62
    b.box(teak, x, 1.65, d + 0.13, 1.86, 1.65, 0.14)
    b.box(0x173334, x, 1.65, d + 0.218, 1.64, 1.44, 0.08)
    for (let pane = 0; pane < 4; pane++) {
      b.box(
        [0x365554, 0x2b443d, 0x203531, 0x192e28][pane],
        x,
        2.18 - pane * 0.357,
        d + 0.265,
        1.64,
        0.33,
        0.012,
      )
      b.box(wood, x, 2.35 - pane * 0.357, d + 0.278, 1.67, 0.027, 0.023)
    }
    for (let j = -3; j <= 3; j++) b.box(wood, x + 0.213 * j, 1.65, d + 0.28, 0.05, 1.43, 0.045)
    for (const k of [-1, 1]) {
      b.box(p.trim, x + k * 1.07, 1.65, d + 0.18, 0.42, 1.57, 0.1)
      b.box(teak, x, 1.65 + 0.82 * k, d + 0.23, 2.05, 0.1, 0.34)
      for (let j = -1; j <= 1; j++)
        b.box(wood, x + k * 1.07, 1.65 + j * 0.52, d + 0.246, 0.42, 0.038, 0.045)
      b.box(teak, s * (w + 0.11), 1.71, k * d * 0.47, 0.06, 1.48, 1.65)
      b.tiles(6)
      b.box(wood, s * (w + 0.22), 1.71, k * d * 0.47, 0.095, 1.44, 0.08)
      for (const rail of [-1, 1]) {
        b.box(wood, s * (w + 0.2), 1.71 + rail * 0.73, k * d * 0.47, 0.22, 0.095, 1.8)
        b.box(teak, s * (w + 0.19), 1.71, k * d * 0.47 + rail * 0.793, 0.14, 1.51, 0.09)
      }
      for (let j = -3; j <= 3; j++)
        b.box(
          i === 0 ? 0x245050 : p.trim,
          s * (w + 0.16),
          1.71 + j * 0.18,
          k * d * 0.47,
          0.088,
          0.128,
          1.5,
        )
      b.tiles(0)
    }
    b.box(wood, s * opening, 1.32, d, 0.15, 2.64, 0.32)
    b.box(teak, s * (opening - 0.075), 1.3, d - 0.54, 0.092, 2.58, 1.1, true)
    for (let j = 0; j < 3; j++) {
      const y = 0.48 + 0.79 * j
      b.box(wood, s * (opening - 0.13), y, d - 0.54, 0.027, 0.72, 0.91)
      b.box(teak, s * (opening - 0.15), y, d - 0.54, 0.022, 0.59, 0.76)
      for (let k = -1; k <= 1; k++)
        b.dome(gold, s * (opening - 0.17), y, d - 0.54 + k * 0.21, 0.034, 0.082, 0.082)
    }
    b.dome(gold, s * (opening - 0.16), 1.23, d - 0.97, 0.11, 0.11)
    for (const offset of [1.44, w - 0.28]) column(b, s * offset, d + 1.58, 0, 2.91)
    b.box(wood, s * (w * 0.5 + 0.69), 0.67, d + 1.58, w - 1.8, 0.14, 0.36, true)
    for (let j = 0; j <= 5; j++)
      b.box(teak, s * (1.63 + (j * (w - 2.15)) / 5), 0.32, d + 1.58, 0.066, 0.64, 0.08)
    if (i % 2 === 0) {
      b.dome(0xb84825, s * 1.62, 0.29, d + 1.99, 0.49, 0.62)
      for (let j = -2; j <= 2; j++) {
        b.beam(
          0x478337,
          [s * 1.62, 0.44, d + 1.99],
          [s * 1.62 + j * 0.093, 0.91 - 0.04 * j * j, d + 2],
          0.046,
        )
        b.dome(
          j % 2 ? 0xff991b : 0xffc329,
          s * 1.62 + j * 0.093,
          0.94 - 0.04 * j * j,
          d + 2,
          0.154,
          0.14,
        )
      }
    }
  }
  // Cut timber brackets and the perforated valance sit above head height.
  for (const s of [-1, 1]) {
    const front = d + 1.78
    for (let k = 0; k < 9; k++) {
      const x = s * (1.59 + (k * (w - 1.95)) / 8)
      b.face(teak, [x - 0.114, 2.86, front], [x, 2.67, front], [x + 0.114, 2.86, front])
      b.box(0xd59842, x, 2.785, front + 0.01, 0.047, 0.047, 0.025, false, 0.785)
    }
    for (const u of [1.44, w - 0.28]) {
      b.box(wood, s * u, 2.54, d + 1.59, 0.32, 0.08, 0.34)
      b.box(teak, s * u, 2.47, d + 1.59, 0.255, 0.06, 0.28)
    }
    b.box(p.trim, s * (w * 0.5 + 0.69), 0.55, d + 1.59, w - 1.79, 0.052, 0.25)
  }
  for (let j = -5; j <= 5; j++) {
    const x = j * 0.239
    b.face(
      wood,
      [x - 0.12, 2.84, d + 1.77],
      [x, 2.67 + 0.006 * j * j, d + 1.77],
      [x + 0.12, 2.84, d + 1.77],
    )
  }
  b.box(p.paint, 0, 2.86, d, 2 * opening, 0.48, 0.18, true)
  b.box(wood, 0, 2.62, d, 2.53, 0.18, 0.36)
  b.box(teak, 0, 2.92, d + 1.58, p.w + 0.6, 0.22, 0.26)
  b.box(gold, 0, 2.78, d + 0.21, 0.13, 0.13, 0.03, false, 0.78)
  const upper = i === 2 || i === 5 || i === 8
  roof(b, 0, 3.08, 0.78, p.w + 2.36, p.d + 4, upper ? 1.37 : 2.14, i % 3 === 1 ? 0x9d321f : tile)
  if (upper) {
    b.box(p.paint, 0, 4.25, 0, p.w * 0.73, 1.93, p.d * 0.8)
    for (let j = -2; j <= 2; j++) {
      b.box(teak, j * 1.02, 4.77, d * 0.8, 0.74, 0.8, 0.1)
      for (let n = -1; n <= 1; n++)
        b.box(p.trim, j * 1.02 + n * 0.21, 4.77, d * 0.8 + 0.09, 0.11, 0.75, 0.08)
    }
    roof(b, 0, 5.31, 0, p.w * 0.86, p.d * 1.11, 1.86)
  } else if (i % 3 !== 1) {
    const front = d + 2.8
    b.face(teak, [-1.55, 3, front], [0, 4.35, front], [1.55, 3, front])
    for (let j = -5; j <= 5; j++)
      b.box(
        p.trim,
        j * 0.23,
        3.06 + (1.06 - Math.abs(j) * 0.17) * 0.5,
        front + 0.02,
        0.124,
        1.06 - Math.abs(j) * 0.17,
        0.04,
      )
    for (const s of [-1, 1]) {
      b.face(
        tile,
        [0, 4.35, front],
        [s * 1.66, 3, front],
        [s * 1.66, 3, front - 3],
        [0, 4.35, front - 3],
      )
      b.beam(wood, [0, 4.35, front + 0.07], [s * 1.69, 2.94, front + 0.07], 0.16)
    }
    b.dome(gold, 0, 3.48, front + 0.08, 0.32, 0.32, 0.067)
  }
  room(b, p, i)
  b.finish()
}

function bazaar(b: Build, i: number) {
  const fabric = [0xa94b2c, 0xd18a23, 0x16736d, 0xbe4029, 0x426854, 0xda8c21][i]
  const fruit = [0xffb51c, 0x8abc3f, 0xe55523, 0xffce4a, 0x89ae35, 0xcc3721][i]
  b.box(0xe4ac6b, 0, 1.43, -1.68, 5, 2.86, 0.21, true)
  for (const s of [-1, 1]) {
    b.box(wood, 2.39 * s, 1.35, 0, 0.18, 2.7, 3.35, true)
    column(b, s * 2.27, 1.89, 0, 2.79)
    for (let j = 0; j < 3; j++) {
      b.box(wood, s * 0.99, 0.81 + j * 0.59, -1.25, 1.9, 0.073, 0.48)
      for (let k = 0; k < 4; k++) {
        b.post(j % 2 ? 0xbc6d36 : 0x94502c, s * (0.34 + k * 0.415), 1.06 + j * 0.59, -1.26, 0.28, 0.41)
        b.post(gold, s * (0.34 + k * 0.415), 1.29 + j * 0.59, -1.26, 0.23, 0.065)
      }
    }
  }
  roof(b, 0, 2.94, 0, 5.88, 4.4, 1.24, 0x95361c)
  for (let j = 0; j < 14; j++) {
    const x = (j - 7) * 0.4,
      c = j % 2 ? fabric : 0xffe3a6
    b.face(c, [x, 2.97, 1.93], [x + 0.4, 2.97, 1.93], [x + 0.4, 2.58, 2.93], [x, 2.58, 2.93])
    b.face(c, [x, 2.58, 2.93], [x + 0.4, 2.58, 2.93], [x + 0.2, 2.32, 2.93])
  }
  // Boarded end walls, cross-bracing and a small louvred vent.
  for (const side of [-1, 1]) {
    const x = side * 2.49
    for (let j = -4; j <= 4; j++)
      b.box(j % 2 ? 0x85462c : 0x985334, x, 1.42, j * 0.35, 0.056, 2.69, 0.337)
    for (const z of [-1.52, 1.52]) b.box(teak, x + side * 0.03, 1.42, z, 0.085, 2.81, 0.12)
    for (const y of [0.37, 1.14, 2.55]) b.box(teak, x + side * 0.03, y, 0, 0.08, 0.12, 3.32)
    b.box(0x201d15, x + side * 0.04, 1.83, 0, 0.045, 1, 1.75)
    for (let v = -2; v <= 2; v++)
      b.box(fabric, x + side * 0.079, 1.85 + v * 0.176, 0, 0.079, 0.124, 1.84)
  }
  b.box(wood, 0, 0.48, 1.53, 4.25, 0.96, 1.05, true)
  b.box(fabric, 0, 0.62, 2.07, 3.83, 0.67, 0.06)
  for (let j = -1; j <= 1; j++) {
    b.box(0xc98743, j * 1.27, 1.02, 1.56, 1.19, 0.18, 0.89)
    for (let n = 0; n < 12; n++)
      b.dome(
        j < 0 ? 0xa9b334 : j === 0 ? fruit : 0xe18a27,
        j * 1.27 + ((n % 4) - 1.5) * 0.267,
        1.19 + (n % 3) * 0.022,
        1.32 + Math.floor(n / 4) * 0.26,
        0.288,
        0.28,
      )
  }
  b.finish()
}

export function village(scene: Scene, sim: Simulation, homeShell?: Mesh) {
  garden(scene, sim)
  plots.forEach((p, i) => {
    const b = new Build(scene, sim, p.name, p.x, p.z, p.yaw)
    if (i !== 0 || !homeShell) return house(b, p, i)
    placeHome(scene, homeShell, b)
    room(b, p, i)
    b.finish()
  })
  shops.forEach(([x, z], i) => bazaar(new Build(scene, sim, 'Market ' + i, x, z), i))
  const b = new Build(scene, sim, 'Village well', ...well)
  b.post(0x123738, 0, 0.47, 0, 1.64, 0.055)
  b.collider(0, 0.54, 0, 1.93, 1.08, 1.93)
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 16; i++) {
      const a = ((i + 0.5 * (j % 2)) * Math.PI) / 8
      b.box(
        j === 4 ? 0x857663 : (i + j) % 2 ? 0x734438 : 0x995944,
        0.95 * Math.sin(a),
        0.108 + 0.216 * j,
        0.95 * Math.cos(a),
        0.39,
        0.209,
        0.28,
        false,
        a,
      )
    }
  for (const s of [-1, 1]) b.box(wood, s * 1.18, 1.39, 0, 0.16, 2.78, 0.18, true)
  roof(b, 0, 2.8, 0, 3.14, 2.59, 0.96)
  b.beam(teak, [-1.13, 2.06, 0], [1.13, 2.06, 0], 0.15)
  b.beam(0xe0ad72, [0, 2.1, 0], [0, 0.99, 0], 0.032)
  b.post(stone, 0, 0.96, 0, 0.33, 0.31)
  b.finish()
  return heirloom(scene, sim)
}
