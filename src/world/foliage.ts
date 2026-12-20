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

export function tuft() {
  const mesh = new Surface()
  for (let i = 0; i < 7; i++) {
    const a = rng() * Math.PI * 2,
      r = rng() * 0.21,
      h = 0.12 + rng() * 0.31
    mesh.triangle(
      point(a, r, -0.045, -0.034),
      point(a, r, -0.045, 0.034),
      point(a, r + 0.07 + rng() * 0.18, h),
      new T.Color(0x637640),
      new T.Color(0xfffaab),
    )
  }
  const g = mesh.finish()
  const normal = g.attributes.normal
  for (let i = 0; i < normal.count; i++) normal.setXYZ(i, 0, 1, 0)
  return g
}

// Split, arching leaf blades radiate from a layered pseudostem.
export function banana() {
  const mesh = new Surface()
  const green = new T.Color(0x739533),
    stem = new T.Color(0x99aa4d)
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4
    const start = point(a, 0.115, -0.08),
      edge = point(a + 0.79, 0.115, -0.08)
    const top = point(a, 0.065, 1.79),
      other = point(a + 0.79, 0.065, 1.79)
    mesh.triangle(start, edge, top, green, stem)
    mesh.triangle(top, other, edge, stem, green)
    const length = 1.62 - 0.079 * i
    const leaf = new T.Color([0x398738, 0x669d29, 0x86b53d][i % 3])
    const at = (t: number, w: number): Point =>
      point(
        a,
        t * length,
        1.55 + (0.6 + i * 0.23) * t + 0.53 * Math.sin(t * 3.92) - Math.abs(w) * 0.58,
        w,
      )
    for (let k = 0; k < 11; k++)
      for (const side of [-1, 1]) {
        const t = k / 11,
          u = (k + 1) / 11
        const width = (f: number) => side * (0.025 + 0.32 * Math.sin(Math.PI * f))
        const corner = at(t + (k % 3 ? 0.004 : 0.024), width(t) * (0.8 + rng() * 0.22))
        mesh.triangle(at(t, 0), corner, at(u, 0), leaf, stem)
        mesh.triangle(at(u, 0), corner, at(u, width(u)), leaf, green)
      }
  }
  return mesh.finish()
}

export function rosette() {
  const mesh = new Surface()
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4,
      length = 0.42 + rng() * 0.33,
      arch = 0.18 + i * 0.033
    const shade = new T.Color().setScalar(0.55 + rng() * 0.42)
    const mid = point(a, length * 0.44, arch)
    const end = point(a, length, arch * (1.48 - rng() * 0.8))
    const root = point(a, 0, -0.075)
    for (const s of [-1, 1]) {
      const flank = point(a, length * 0.41, arch - 0.064, s * (0.05 + rng() * 0.08))
      const green = shade.clone().multiplyScalar(s === 1 ? 1 : 0.67)
      mesh.triangle(root, flank, mid, new T.Color(0x475d38), green)
      mesh.triangle(mid, flank, end, green, new T.Color(0xffffbf))
    }
  }
  return mesh.finish()
}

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
    for (let k = 0; k < 6; k++) {
      const turn = (k * Math.PI) / 3
      const petal = (offset: number): Point => [
        tip[0] + Math.sin(turn + offset) * 0.057,
        h + 0.014 + rng() * 0.029,
        tip[2] + Math.cos(turn + offset) * 0.057,
      ]
      mesh.triangle(petal(-0.49), petal(0.49), tip, new T.Color(0xfffada), gold)
    }
  }
  return mesh.finish()
}

// A curved trunk and feather-shaped crown for vertical collision landmarks.
export function palm(distant = false, horizon = false) {
  const rng = randomSource(845)
  // Independent of how many colour samples the two mesh resolutions use.
  const shape = randomSource(914)
  const mesh = new Surface()
  const rings = distant ? 6 : 15,
    facets = distant ? 6 : 12
  function trunk(i: number, j: number) {
    const t = i / rings
    const v = point(
      (j * Math.PI * 2) / facets,
      0.135 + 0.118 * (1 - t) + 0.15 * Math.exp(-24 * t),
      t * 8 - 0.28,
    )
    v[0] += 1.27 * t * t
    return v
  }
  for (let i = 0; i < rings; i++) {
    const tint = new T.Color(0x99704e).multiplyScalar(0.9 + rng() * 0.15)
    for (let j = 0; j < facets; j++) {
      const a = trunk(i, j),
        b = trunk(i, j + 1),
        c = trunk(i + 1, j + 1),
        d = trunk(i + 1, j)
      const rim = tint.clone().multiplyScalar(0.85)
      mesh.triangle(a, b, c, tint, rim)
      mesh.triangle(d, c, a, rim, tint)
    }
  }
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4,
      length = (2.45 + shape() * 1.36) * (1 - i * 0.016)
    const reach = 0.93 + i * 0.145
    const bend = 2.45 + 0.7 * shape()
    const leafColor = new T.Color().lerpColors(new T.Color(0x28512e), new T.Color(0x9db737), i / 19)
    const coord = (t: number, w: number, sag: number): Point => {
      const p = point(a, t * length, 7.69 + reach * 1.6 * t - bend * t * t - sag, w)
      p[0] += 1.27
      return p
    }
    const sections = horizon ? 5 : distant ? 9 : 23
    for (let j = 0; j < sections; j++) {
      const t = j / sections,
        u = (j + 1) / sections
      const span = 0.11 + 0.5 * Math.sin(Math.PI * Math.pow(t, 0.8))
      const tint = leafColor.clone().multiplyScalar(0.73 + 0.45 * rng())
      for (const s of [-1, 1]) {
        const tip = coord(distant ? u + 0.046 : t + 0.084, span * s, 0.11 + span * 0.54 + rng() * 0.075)
        const inner = coord(
          horizon ? t + 0.044 : distant ? t + 0.064 : t + 0.053,
          span * s * 0.94,
          0.1 + span * 0.5,
        )
        const root = coord(t, 0, 0),
          next = coord(u, 0, 0)
        mesh.triangle(root, next, tip, tint, leafColor)
        mesh.triangle(root, tip, inner, tint, leafColor)
      }
    }
  }
  return mesh.finish()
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
      if (j < 4) continue
      const turn = a + j * 2.4
      for (let i = 0; i < 11; i++) {
        const v = i * 0.047,
          base = at(u + v * 0.08, turn, v)
        const end = at(u - 0.035 * rand(), turn + (i % 2 ? 0.47 : -0.47), v + 0.31)
        mesh.triangle(base, at(u + v * 0.08 + 0.02, turn, v + 0.135), end, green, tip)
      }
    }
  }
  return mesh.finish()
}
