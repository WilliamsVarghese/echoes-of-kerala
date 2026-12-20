import * as T from 'three'
import { randomSource } from './terrain.ts'

// Small, non-blocking details share the existing instance grid. Folded leaves
// catch sidelighting along their central vein and curl down towards the edges.
class Petals {
  points: number[] = []
  tint: number[] = []
  index: number[] = []
  leaf(
    start: T.Vector3,
    a: number,
    length: number,
    width: number,
    rise: number,
    bow: number,
    color: number,
  ) {
    const c = new T.Color(color)
    for (let i = 0; i <= 3; i++) {
      const t = i / 3,
        swell = Math.sin(t * Math.PI)
      for (let j = -1; j <= 1; j++) {
        const side = j * width * (0.018 + swell),
          n = this.points.length / 3
        this.points.push(
          start.x + Math.cos(a) * length * t + Math.sin(a) * side,
          start.y + rise * t + bow * swell - Math.abs(side) * 0.35,
          start.z + Math.sin(a) * length * t - Math.cos(a) * side,
        )
        const light = (0.52 + t * 0.64) * (j < 0 ? 0.75 : 1)
        this.tint.push(c.r * light, c.g * light, c.b * light)
        if (i && j > -1) this.index.push(n - 4, n - 1, n, n, n - 3, n - 4)
      }
    }
  }
  finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.points, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.tint, 3))
    g.setIndex(this.index)
    g.computeVertexNormals()
    return g
  }
}
export function hibiscus() {
  const plant = new Petals(),
    r = randomSource(83)
  for (let j = 0; j < 4; j++) {
    const heading = j * 2.4,
      h = 0.52 + r() * 0.44
    const at = (t: number) =>
      new T.Vector3(0.27 * Math.cos(heading) * t, h * t - 0.027, 0.27 * Math.sin(heading) * t)
    plant.leaf(at(0), heading, 0.27, 0.016, h, 0, 0x4f7434)
    for (let k = 0; k < 10; k++)
      plant.leaf(
        at(0.17 + 0.082 * k),
        heading + k * 2.39,
        0.15 + r() * 0.098,
        0.065,
        0.052 - r() * 0.09,
        0.063,
        k % 2 ? 0x568327 : 0x245a2a,
      )
    for (let k = 0; k < 5; k++) {
      const a = heading + k * 1.257
      plant.leaf(
        at(1),
        a,
        0.103,
        0.061,
        0.046 + 0.059 * Math.cos(a - heading),
        0.018,
        k % 2 ? 0xff2f36 : 0xde1724,
      )
    }
    plant.leaf(at(1), heading, 0.065, 0.006, 0.113, 0, 0xffac34)
  }
  return plant.finish()
}
export function litter() {
  const leaves = new Petals()
  const r = randomSource(716)
  for (let i = 0; i < 7; i++)
    leaves.leaf(
      new T.Vector3(r() - 0.5, 0.013, r() - 0.5),
      r() * 6,
      0.09 + r() * 0.15,
      0.027 + r() * 0.021,
      0.012,
      0.014,
      i % 2 ? 0x915125 : 0xc4863e,
    )
  return leaves.finish()
}

export function buttress() {
  const xyz: number[] = [],
    colors: number[] = [],
    ix: number[] = []
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4
    for (let k = 0; k < 7; k++) {
      const u = k / 6,
        r = 0.12 + u * (0.74 + 0.19 * Math.sin(i * 38)),
        w = 0.11 * (1 - u) + 0.01,
        t = a + 0.22 * Math.sin(5 * u + i)
      for (let j = -1; j <= 1; j++) {
        const n = xyz.length / 3
        xyz.push(
          r * Math.cos(t) + w * Math.sin(t) * j,
          0.42 * Math.exp(-u * 5) + w * (1 - Math.abs(j)) - 0.031,
          r * Math.sin(t) - w * Math.cos(t) * j,
        )
        const l = j === 0 ? 1 : 0.42
        colors.push(0.17 * l, 0.116 * l, 0.061 * l)
        if (k && j > -1) ix.push(n - 4, n - 1, n, n, n - 3, n - 4)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(ix)
  g.computeVertexNormals()
  return g
}
