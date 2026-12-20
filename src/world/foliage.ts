import { fan } from './botany.ts'
import * as T from 'three'
import { randomSource } from './terrain.ts'

type Point = [number, number, number]
const rng = randomSource(58963)
class Surface {
  positions: number[] = []
  colors: number[] = []
  triangle(a: Point, b: Point, c: Point, base: T.Color, tip = base) {
    this.positions.push(...a, ...b, ...c)
    this.colors.push(base.r, base.g, base.b, base.r, base.g, base.b, tip.r, tip.g, tip.b)
  }
  finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.computeVertexNormals()
    return g
  }
}
const point = (angle: number, r: number, h: number, w = 0): Point => [
  Math.cos(angle) * r + Math.sin(angle) * w,
  h,
  Math.sin(angle) * r - Math.cos(angle) * w,
]

export function flower() {
  const mesh = new Surface()
  const gold = new T.Color(0xffc02b),
    stem = new T.Color(0x64823a)
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4,
      h = 0.28 + 0.25 * rng(),
      r = 0.32 * rng()
    const tip = point(a, r, h)
    mesh.triangle(point(a, r * 0.8, -0.04, -0.012), point(a, r * 0.8, -0.04, 0.012), tip, stem)
    for (const side of [-1, 1]) {
      const t = side === -1 ? 0.38 : 0.62,
        base = r * (0.8 + 0.2 * t)
      const root = point(a, base, t * h)
      const end = point(a, base + 0.05, t * h + 0.053, side * 0.082)
      mesh.triangle(root, point(a, base - 0.016, t * h + 0.024, side * 0.04), end, stem)
      mesh.triangle(root, end, point(a, base + 0.057, t * h + 0.026, side * 0.04), stem)
    }
    for (let k = 0; k < 6; k++) {
      const turn = (k * Math.PI) / 3
      const petal = (offset: number): Point => [
        tip[0] + Math.sin(turn + offset) * 0.041,
        h + 0.014 + rng() * 0.029,
        tip[2] + Math.cos(turn + offset) * 0.041,
      ]
      mesh.triangle(petal(-0.49), petal(0.49), tip, new T.Color(0xfffada), gold)
    }
  }
  return mesh.finish()
}

export function palm(distant = false, horizon = false) {
  return fan(false, distant, horizon)
}
export function banana() {
  return fan(true)
}
// A clump uses tapered segmented culms and pairs of narrow lanceolate leaves.
export function bamboo() {
  const mesh = new Surface(),
    rand = randomSource(348)
  for (let stem = 0; stem < 6; stem++) {
    const a = stem * 2.4,
      h = 3.6 + rand() * 3.1,
      tilt = 0.52 + rand() * 0.66
    const green = new T.Color().setHSL(0.208 + rand() * 0.04, 0.51, 0.32)
    const tip = new T.Color(0x9da449)
    const at = (t: number, turn = 0, r = 0): Point => [
      Math.cos(a) * (0.13 + t * tilt) + r * Math.cos(turn),
      h * t - 0.18,
      Math.sin(a) * (0.13 + t * tilt) + r * Math.sin(turn),
    ]
    for (let j = 0; j < 10; j++) {
      const t = j / 10,
        u = t + 0.1
      for (let i = 0; i < 5; i++) {
        const b = i * 1.25664,
          c = b + 1.25664
        const r = 0.056 * (1 - 0.64 * t)
        mesh.triangle(at(t, b, r), at(t, c, r), at(u, b, r * 0.94), green, tip)
        mesh.triangle(at(u, b, r * 0.94), at(t, c, r), at(u, c, r * 0.94), green, tip)
      }
      if (j < 3) continue
      const turn = a + j * 2.4
      const reach = 0.6 + 0.55 * rand()
      const twig = (f: number, side = 0, drop = 0): Point => {
        const base = at(u, turn, f * reach)
        return [
          base[0] + Math.sin(turn) * side,
          base[1] + 0.22 * Math.sin(f * 2.7) - drop,
          base[2] - Math.cos(turn) * side,
        ]
      }
      mesh.triangle(twig(0), twig(0.07, 0.023), twig(0.9), green, tip)
      for (let i = 0; i < 12; i++) {
        const v = 0.06 + i * 0.058,
          side = (i % 2 ? 1 : -1) * (0.11 + 0.17 * rand())
        const drop = 0.13 + 0.19 * rand()
        const bud = twig(v),
          end = twig(v + 0.35, side, drop)
        const left = twig(v + 0.18, side * 0.5, 0.32 * drop)
        const right = twig(v + 0.18, side * 0.5 + 0.041, 0.32 * drop + 0.019)
        const shade = green.clone().multiplyScalar(0.66 + rand() * 0.91)
        mesh.triangle(bud, left, right, shade)
        mesh.triangle(left, right, end, shade, tip)
      }
    }
  }
  return mesh.finish()
}
