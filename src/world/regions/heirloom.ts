import { PointLight, type Scene } from 'three'
import type { Simulation } from '../../physics/Simulation.ts'
import { Build, teak, wood, gold } from '../build.ts'
import { home } from './west.ts'
import { indoors } from '../../story/ChapterOne.ts'

// A fixed teak cabinet masks the box from the sides. The front travels on
// rails over the head of the bed. Only the panel and lid need separate meshes.
export function heirloom(scene: Scene, sim: Simulation) {
  const b = new Build(scene, sim, 'Grandfather’s cabinet', home.x, home.z, home.yaw)
  // Interior shutters match the openings on the outer facade.
  for (const side of [-1, 1]) {
    const z = side * home.d * 0.47
    b.box(teak, -4.18, 1.81, z, 0.13, 1.62, 1.91)
    b.box(0xffd482, -4.1, 1.81, z, 0.06, 1.39, 1.68)
    for (let j = -4; j <= 4; j++) b.box(wood, -4.04, 1.81, z + j * 0.17, 0.088, 1.43, 0.048)
    for (let j = -3; j <= 3; j++) b.box(home.trim, -4.06, 1.81 + j * 0.201, z, 0.078, 0.145, 1.68)
    for (const s of [-1, 1]) b.box(wood, -4.09, 1.81 + s * 0.761, z, 0.26, 0.12, 2)
    b.box(wood, side * 2.65, 1.67, 3.07, 1.89, 1.67, 0.13)
    b.box(0x21524a, side * 2.65, 1.67, 2.996, 1.64, 1.43, 0.036)
    for (let j = -3; j <= 3; j++) b.box(teak, side * 2.65 + j * 0.224, 1.67, 2.961, 0.055, 1.43, 0.04)
  }
  for (let j = -2; j <= 2; j++) b.box(wood, 0, 2.934, j * 1.38, 8.5, 0.125, 0.125)
  b.box(teak, -3.16, 0.72, -2.76, 1.68, 0.76, 0.095)
  b.box(wood, -3.16, 1.12, -2.76, 1.76, 0.095, 0.14)
  b.collider(0, 1.63, -2.8, 1.68, 1.19, 0.61)
  b.box(0x321913, 0, 1.63, -3.07, 1.7, 1.17, 0.07)
  for (const side of [-1, 1]) {
    b.box(wood, 0.793 * side, 1.63, -2.79, 0.085, 1.19, 0.59)
    b.box(teak, 0, 1.63 + side * 0.56, -2.8, 1.73, 0.09, 0.6)
    b.box(wood, -0.84, 1.63 + side * 0.62, -2.475, 3.52, 0.065, 0.075)
    b.box(gold, -0.84, 1.63 + side * 0.609, -2.43, 3.5, 0.012, 0.01)
  }
  // Chest floor, side walls, corner braces, brass escutcheon and keyhole.
  b.box(teak, 0, 1.17, -2.775, 1.02, 0.105, 0.46)
  for (const side of [-1, 1]) {
    b.box(wood, side * 0.475, 1.32, -2.775, 0.06, 0.32, 0.47)
    b.box(0x934923, 0, 1.32, -2.775 + side * 0.206, 1, 0.32, 0.055)
    b.box(gold, side * 0.38, 1.32, -2.775, 0.063, 0.33, 0.483)
    for (const y of [1.205, 1.407]) b.dome(0xffe09b, side * 0.38, y, -2.522, 0.026, 0.026, 0.02)
    b.box(teak, 0, 1.32 + side * 0.14, -2.53, 1.026, 0.03, 0.027)
  }
  b.face(gold, [-0.106, 1.34, -2.51], [0, 1.446, -2.51], [0.106, 1.34, -2.51], [0, 1.234, -2.51])
  b.dome(0x2b1812, 0, 1.354, -2.495, 0.04, 0.04, 0.016)
  b.box(0x2b1812, 0, 1.327, -2.495, 0.021, 0.05, 0.018)
  // Parchment bundle with wax seal.
  b.box(0xffde97, 0, 1.432, -2.77, 0.72, 0.08, 0.285, false, -0.08)
  b.box(0xfff3cb, 0, 1.476, -2.77, 0.7, 0.01, 0.275, false, -0.08)
  b.box(0xad4423, 0, 1.483, -2.77, 0.044, 0.007, 0.29)
  b.post(0x96271b, 0, 1.49, -2.77, 0.086, 0.015)
  b.finish()
  const top = new Build(scene, sim, 'Brass-bound lid', 0, 0, 0, 0)
  top.box(teak, 0, 0.049, 0.23, 1.042, 0.098, 0.479)
  top.box(0x964e26, 0, 0.107, 0.23, 0.966, 0.038, 0.399)
  for (const side of [-1, 1]) top.box(gold, side * 0.38, 0.071, 0.23, 0.065, 0.134, 0.49)
  top.box(gold, 0, 0.072, 0.472, 0.086, 0.108, 0.025)
  top.box(gold, 0, 0.133, 0.23, 0.15, 0.014, 0.15, false, 0.785)
  const lid = top.finish()
  lid.position.copy(indoors(0, 1.478, -3.005))
  lid.rotation.order = 'YXZ'
  lid.rotation.y = home.yaw

  const p = new Build(scene, sim, 'Sunset over the backwaters', 0, 0, 0, 0)
  p.box(teak, 0, 0, 0, 1.74, 1.16, 0.072)
  p.box(gold, 0, 0, 0.037, 1.606, 1.036, 0.015)
  p.box(0xf5ac60, 0, 0, 0.048, 1.55, 0.98, 0.013)
  p.dome(0xffed9c, 0.27, 0.102, 0.06, 0.39, 0.39, 0.008)
  for (let i = 0; i < 3; i++) {
    const x = -0.76 + i * 0.5
    p.face(
      [0xa95a37, 0x773d32, 0x4e4132][i],
      [x, -0.111, 0.068 + i * 0.002],
      [x + 0.27, 0.145 - i * 0.067, 0.068 + i * 0.002],
      [x + 0.59, -0.111, 0.068 + i * 0.002],
    )
  }
  p.box(0x257b77, 0, -0.295, 0.075, 1.55, 0.39, 0.012)
  for (let i = 0; i < 9; i++)
    p.box(
      0xfec066,
      0.27 + 0.025 * Math.sin(i * 4),
      -0.132 - 0.038 * i,
      0.084,
      0.24 - 0.018 * i,
      0.014,
      0.006,
    )
  for (let i = 0; i < 2; i++) {
    const x = -0.47 + i * 0.23,
      y = 0.29 - i * 0.12
    p.beam(teak, [x - 0.1, -0.232, 0.091], [x, y, 0.091], 0.026)
    for (let k = 0; k < 7; k++) {
      const a = k * 0.9
      p.face(
        0x184038,
        [x, y, 0.094],
        [x + 0.079 * Math.cos(a - 0.6), y + 0.072 * Math.sin(a - 0.6), 0.094],
        [x + 0.2 * Math.cos(a), y + 0.109 * Math.sin(a) - 0.05, 0.094],
      )
    }
  }
  const panel = p.finish()
  panel.rotation.y = home.yaw
  const light = new PointLight(0xffcf89, 5.2, 5, 1.5)
  light.position.copy(indoors(-0.6, 2.47, -0.7))
  scene.add(light)
  const quilt = new Build(scene, sim, 'Woven coverlet', 0, 0, 0, 0)
  const edge = [0, 0.07, 0.22, 0.25, 0.31, 0.87, 0.9, 0.925, 1]
  for (let i = 0; i < 24; i++) {
    const drop = (j: number) => 0.43 * Math.exp(-Math.pow((j - 12) / 6.9, 4)) + 0.018 * Math.cos(j * 1.6)
    const x = (i - 12) / 15
    quilt.face(0x216a68, [x, 0, 1], [x, drop(i), 1], [x + 1 / 15, drop(i + 1), 1], [x + 1 / 15, 0, 1])
    for (let j = 1; j < edge.length; j++) {
      const a = edge[j - 1],
        b = edge[j]
      const band = j === 2 || j === 7 ? 0xda9d49 : j === 4 ? 0xffd38c : i % 3 === 0 ? 0x216a68 : 0x257a76
      quilt.face(
        band,
        [x, drop(i), a],
        [x, drop(i), b],
        [x + 1 / 15, drop(i + 1), b],
        [x + 1 / 15, drop(i + 1), a],
      )
    }
  }
  const blanket = quilt.finish()
  blanket.rotation.y = home.yaw
  const animate = (slide: number, open: number, rise: number) => {
    panel.position.copy(indoors(-1.76 * slide, 1.63, -2.438))
    lid.rotation.x = -open * 1.47
    const pull = Math.min(1, rise * 2.5)
    blanket.position.copy(indoors(-3.16, 0.77, -1.63 + pull * 1.15))
    blanket.scale.set(1, 1 - 0.95 * pull, 1.34 - pull)
  }
  animate(0, 0, 1)
  return animate
}
