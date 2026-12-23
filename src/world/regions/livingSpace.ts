import { type Build, type XYZ, gold, teak, wood } from '../build.ts'

// The living space shares the house's static batch. Keep the middle of the
// room clear for the camera, the writing desk and the route out.
export function livingSpace(b: Build) {
  sleepingCorner(b)
  kitchen(b)
  // Chair drawn back from the desk. Splayed legs and a slatted back.
  const cx = -1.1,
    cz = 1.15
  b.box(wood, cx, 0.48, cz, 0.54, 0.075, 0.51)
  b.collider(cx, 0.26, cz, 0.52, 0.52, 0.51)
  for (const i of [-1, 1]) {
    for (const j of [-1, 1])
      b.beam(teak, [cx + i * 0.23, 0, cz + j * 0.22], [cx + i * 0.2, 0.46, cz + j * 0.19], 0.065)
    b.post(teak, cx + i * 0.22, 0.76, cz - 0.21, 0.06, 0.63)
  }
  b.box(wood, cx, 1, cz - 0.21, 0.51, 0.13, 0.052)
  for (let n = -2; n <= 2; n++) b.post(wood, cx + n * 0.072, 0.72, cz - 0.21, 0.024, 0.45)
  b.collider(cx, 0.78, cz - 0.21, 0.5, 0.55, 0.05)

  // A pen lies diagonally across an unfinished page.
  b.box(0xffefc2, -0.36, 0.914, 1.96, 0.3, 0.012, 0.4, false, -0.13)
  for (let i = 0; i < 6; i++)
    b.box(0x615039, -0.37, 0.921, 1.86 + i * 0.028, 0.16 + 0.034 * (i % 3), 0.002, 0.005, false, -0.13)
  b.beam(0x181e23, [-0.47, 0.932, 2.06], [-0.3, 0.932, 2.13], 0.018)
  b.beam(gold, [-0.3, 0.932, 2.13], [-0.27, 0.932, 2.14], 0.015)

  // Potted leaves on the bookcase.
  b.dome(0xb75733, 2.54, 2.34, 2.48, 0.39, 0.36)
  b.post(0x894025, 2.54, 2.46, 2.48, 0.4, 0.066)
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      dx = Math.cos(a),
      dz = Math.sin(a)
    const length = 0.22 + (i % 4) * 0.068
    const base: XYZ = [2.54, 2.48, 2.48]
    const mid: XYZ = [2.54 + dx * length * 0.55, 2.71 + (i % 3) * 0.086, 2.48 + dz * length * 0.55]
    const tip: XYZ = [2.54 + dx * length, mid[1] - 0.13, 2.48 + dz * length]
    for (const s of [-1, 1]) {
      const edge: XYZ = [mid[0] + s * dz * 0.063, mid[1] - 0.047, mid[2] - s * dx * 0.063]
      const tint = s === 1 ? 0x548336 : 0x396032
      b.face(tint, base, edge, mid)
      b.face(tint, mid, edge, tip)
    }
  }
}

function sleepingCorner(b: Build) {
  const x = -2.48
  b.box(wood, x, 0.39, -0.08, 1.4, 0.19, 2.32)
  b.box(0xffefc2, x, 0.56, -0.08, 1.35, 0.18, 2.24)
  b.collider(x, 0.325, -0.08, 1.4, 0.65, 2.32)
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      const h = t > 0 ? 1.02 : 0.52
      b.post(teak, x + s * 0.65, h / 2, -0.08 + t * 1.12, 0.113, h)
      b.dome(wood, x + s * 0.65, h, -0.08 + t * 1.12, 0.135, 0.14)
    }
  }
  b.box(wood, x, 0.77, 1.04, 1.32, 0.48, 0.072, true)
  b.dome(0xfff2d7, x + 0.07, 0.716, 0.72, 1.06, 0.24, 0.52)
  // Woven cotton throw with an uneven folded edge and a gold border.
  b.tiles(8)
  const fold = (i: number): XYZ[] => {
    const v = -1.2 + (1.66 * i) / 28
    const h = 0.698 + 0.017 * Math.sin(i * 1.25)
    const end = x + 0.69 + 0.017 * Math.cos(i)
    return [
      [x - 0.66, h, v],
      [x - 0.22, h + 0.025 * Math.sin(i * 0.79), v + 0.035],
      [end, h, v + 0.074],
      [end + 0.032, h - 0.073, v + 0.074],
      [end + 0.03, 0.31 + 0.043 * Math.cos(i * 0.3), v + 0.074],
    ]
  }
  let row = fold(0)
  for (let i = 1; i <= 28; i++) {
    const next = fold(i)
    const color = [3, 5, 24, 26].includes(i) ? 0xf0bd64 : i > 26 ? 0x287773 : 0x125452
    for (let k = 1; k < row.length; k++) b.face(color, row[k - 1], row[k], next[k], next[k - 1])
    row = next
  }
  b.tiles(0)
  // A tear-off calendar above the cot, with a day circled in red.
  b.box(teak, -3.27, 1.84, 0.25, 0.04, 0.83, 0.63)
  b.box(0xffefc2, -3.24, 1.81, 0.25, 0.033, 0.7, 0.57)
  b.box(0x903724, -3.21, 2.1, 0.25, 0.032, 0.13, 0.57)
  for (let i = 0; i < 30; i++) {
    const v = 0.25 + (((i + 2) % 7) - 3) * 0.075,
      h = 1.96 - Math.floor((i + 2) / 7) * 0.102
    if (i === 16) b.dome(0xab3b24, -3.21, h, v, 0.035, 0.084, 0.084)
    b.box(i === 16 ? 0xffefc2 : (i + 2) % 7 ? teak : 0xa73829, -3.19, h, v, 0.01, 0.042, 0.027)
  }
  // A mismatched pair of sandals beside the bed.
  for (const i of [0, 1]) {
    const at = -1.52 + i * 0.23,
      v = -0.63 + i * 0.1
    b.dome(0x512919, at, 0.027, v, 0.16, 0.06, 0.32)
    for (const s of [-1, 1]) b.beam(0xb06c38, [at + s * 0.065, 0.043, v], [at, 0.087, v + 0.085], 0.03)
  }
  // Low blanket chest beneath a shuttered window.
  b.box(teak, x, 0.35, 2.33, 1.21, 0.7, 0.78, true)
  b.box(wood, x, 0.73, 2.33, 1.27, 0.09, 0.84)
  for (const s of [-1, 1]) b.box(gold, x + s * 0.45, 0.38, 1.93, 0.047, 0.74, 0.026)
  b.box(gold, x, 0.62, 1.91, 0.16, 0.18, 0.038)
  for (let i = 0; i < 3; i++)
    b.box(
      [0x883620, 0xffefc2, 0xba7938][i],
      x - 0.13 + i * 0.032,
      0.82 + i * 0.085,
      2.34,
      0.69,
      0.087,
      0.5,
      false,
      i * 0.073,
    )
  b.box(teak, x, 1.85, 2.79, 1.36, 1.42, 0.1)
  for (let j = 0; j < 9; j++) b.box(0x236360, x, 1.29 + j * 0.14, 2.72, 1.2, 0.115, 0.09)
  b.box(teak, x, 1.84, 2.65, 0.065, 1.34, 0.08)
  b.beam(wood, [x - 0.82, 2.64, 2.57], [x + 0.82, 2.64, 2.57], 0.044)
  b.tiles(8)
  for (const s of [-1, 1])
    for (let k = 0; k < 7; k++) {
      const pleat = (v: number, h: number, w: number): XYZ => [
        x + s * (0.73 - v * w),
        h,
        2.58 + 0.043 * (v % 2),
      ]
      const color = k % 2 ? 0xc17b39 : 0xe2a557
      b.face(
        color,
        pleat(k, 2.65, 0.067),
        pleat(k + 1, 2.65, 0.067),
        pleat(k + 1, 1.65, 0.022),
        pleat(k, 1.65, 0.022),
      )
      b.face(
        color,
        pleat(k, 1.65, 0.022),
        pleat(k + 1, 1.65, 0.022),
        pleat(k + 1, 1.09, 0.045),
        pleat(k, 1.09, 0.045),
      )
    }
  b.tiles(0)
}

function kitchen(b: Build) {
  const x = 2.85
  b.box(wood, x, 0.44, -0.42, 0.76, 0.88, 2.84, true)
  b.box(0x514d45, x, 0.91, -0.42, 0.88, 0.086, 2.94)
  for (let i = -1; i <= 1; i++) {
    const v = -0.42 + i * 0.925
    b.box(teak, 2.46, 0.45, v, 0.065, 0.78, 0.89)
    b.box(wood, 2.42, 0.44, v, 0.04, 0.66, 0.76)
    b.beam(gold, [2.38, 0.68, v - 0.087], [2.38, 0.68, v + 0.087], 0.032)
  }
  // Blackened stove, lidded pot, clay water vessel and a tea tray.
  b.box(0x35312c, x, 1.01, -1.44, 0.55, 0.1, 0.63)
  b.dome(0x4c4542, x, 1.21, -1.44, 0.48, 0.37)
  b.post(0xb58647, x, 1.34, -1.44, 0.46, 0.042)
  b.dome(teak, x, 1.395, -1.44, 0.11, 0.08)
  for (const s of [-1, 1]) b.box(teak, x, 1.28, -1.44 + 0.26 * s, 0.11, 0.054, 0.136)
  b.dome(0xb75b2e, x, 1.23, 0.59, 0.55, 0.58)
  b.post(0x84381b, x, 1.51, 0.59, 0.24, 0.15)
  b.post(0xc16d3a, x, 1.595, 0.59, 0.31, 0.06)
  b.post(0x351c15, x, 1.629, 0.59, 0.25, 0.012)
  b.post(gold, 2.78, 0.98, -0.27, 0.62, 0.045)
  for (const s of [-1, 1]) {
    const v = -0.27 + s * 0.13
    b.post(0xfff2d7, 2.77, 1.084, v, 0.16, 0.16)
    b.post(0x4c2718, 2.77, 1.165, v, 0.14, 0.012)
    b.dome(0xfff2d7, 2.679, 1.092, v, 0.094, 0.1, 0.048)
  }
  b.box(teak, 3.11, 1.94, -0.49, 0.38, 0.075, 2.7)
  for (let i = 0; i < 7; i++) {
    const h = 0.22 + 0.06 * (i % 3),
      v = -1.55 + i * 0.345
    b.post([0xd0c3a6, 0x507368, 0xbd6633][i % 3], 3.08, 1.98 + h / 2, v, 0.22, h)
    b.post(wood, 3.08, 2 + h, v, 0.24, 0.05)
  }
  for (let i = 0; i < 3; i++) {
    const v = -0.8 + i * 0.34
    b.post(0x986235, 3.16, 1.74, v, 0.036, 0.36)
    b.dome(gold, 3.16, 1.51, v, 0.05, 0.24, 0.14)
  }
}
