import * as T from 'three'
import { readFileSync } from 'node:fs'
import type { joint } from '../src/player/joint.ts'
import { randomSource } from '../src/world/terrain.ts'

// Offline only. CC0 MakeHuman surface subsets, stored at 1/10000 source units.
// The packaged GLBs contain all geometry needed to play offline.
type Part = ReturnType<typeof joint>
const source = JSON.parse(readFileSync(new URL('./anatomy.json', import.meta.url), 'utf8')) as Record<
  string,
  { position: number[]; index: number[] }
>
function surface(name: string, transform: (p: T.Vector3) => void, mirror = false) {
  const { position, index } = source[name]
  const g = new T.BufferGeometry(),
    p = new T.Vector3()
  const attr = new T.Float32BufferAttribute(position, 3)
  for (let i = 0; i < attr.count; i++) {
    p.fromBufferAttribute(attr, i).multiplyScalar(0.0001)
    transform(p)
    attr.setXYZ(i, p.x, p.y, p.z)
  }
  g.setAttribute('position', attr)
  g.setIndex(mirror ? index.slice().reverse() : index.slice())
  g.computeVertexNormals()
  return g
}

export const portrait = {
  head(head: Part, skin: number, hair: number, id: number, sari: boolean, elder: boolean) {
    const rand = randomSource(532 + id)
    const width = 0.104 + rand() * 0.013,
      height = 0.105 + rand() * 0.007
    const human = surface('head', (p) => {
      const jaw = T.MathUtils.smoothstep(7.24 - p.y, 0, 1)
      p.set(
        -p.x * width * (1 + jaw * (sari ? -0.05 : 0.084)),
        (p.y - 6.17) * height,
        (0.47 - p.z) * 0.105,
      )
    })
    const pos = human.attributes.position,
      colors: number[] = []
    for (let i = 0; i < pos.count; i++) {
      const x = Math.abs(pos.getX(i)),
        y = pos.getY(i),
        z = pos.getZ(i)
      const c = new T.Color(skin)
      const lip = Math.exp(-(((y - 0.047) / 0.012) ** 2 + (x / 0.031) ** 4))
      const cheek = Math.exp(-(((y - 0.09) / 0.023) ** 2 + ((x - 0.045) / 0.03) ** 2))
      if (z < -0.066) {
        c.lerp(new T.Color(0x813d36), lip * 0.83)
        c.r *= 1 + cheek * 0.11
        if (!sari) c.multiplyScalar(0.74 + 0.26 * T.MathUtils.smoothstep(y, 0.004, 0.064))
        c.multiplyScalar(0.82 + 0.18 * T.MathUtils.smoothstep(y, 0.11, 0.148))
      }
      colors.push(c.r, c.g, c.b)
    }
    human.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    head.addSurface(human.toNonIndexed())
    const arc = (tone: number, r: number, ...points: number[][]) => {
      head.paint(
        tone,
        new T.TubeGeometry(
          new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z))),
          6,
          r,
          5,
          false,
        ).toNonIndexed(),
      )
    }
    const h = head.piece
    for (const side of [-1, 1]) {
      const eye = 0.307 * width * side,
        ey = (7.282 - 6.17) * height
      h(0xe3d3b6, eye, ey, -0.083, 0.014, 0.013, 0.013, true)
      h(0x37211a, eye, ey, -0.095, 0.0065, 0.0068, 0.003, true)
      h(0xfaf0e2, eye - 0.002, ey + 0.002, -0.098, 0.0014, 0.0014, 0.001, true)
      arc(
        hair,
        0.0031,
        [0.011 * side, ey + 0.016, -0.105],
        [0.033 * side, ey + 0.022, -0.103],
        [0.054 * side, ey + 0.016, -0.091],
      )
      if (!sari)
        arc(
          hair,
          elder ? 0.006 : 0.003,
          [0, 0.063, -0.116],
          [side * 0.019, 0.061, -0.114],
          [side * 0.032, 0.051, -0.101],
        )
      if (sari) h(0xe2aa4a, 0.089 * side, 0.076, 0.002, 0.007, 0.012, 0.007, true)
      if (elder) {
        arc(
          0x533d2c,
          0.002,
          [0, ey + 0.002, -0.116],
          [0.058 * side, ey + 0.007, -0.107],
          [0.078 * side, 0.12, 0.004],
        )
        head.paint(
          0x695344,
          new T.TorusGeometry(0.021, 0.0017, 4, 18).translate(eye, ey, -0.111).toNonIndexed(),
        )
      }
    }
    if (sari) h(0xad231b, 0, 0.151, -0.111, 0.0044, 0.0044, 0.002, true)
    if (elder) h(hair, 0, 0.016, -0.081, 0.057, 0.032, 0.033, true)
    // A continuous scalp with an asymmetric hairline and individually swept locks.
    const cap = new T.SphereGeometry(1, 32, 18)
    const p = cap.attributes.position
    for (let i = 0; i < p.count; i++) {
      const a = cap.attributes.uv.getX(i) * Math.PI * 2
      const t = 1 - cap.attributes.uv.getY(i)
      const polar = t * (1.75 + 0.77 * Math.sin(a) + 0.051 * Math.sin(a * 4 + id))
      const crimp = 0.003 * Math.sin(a * 19 + t * 8) + 0.002 * Math.cos(a * 11 - t * 7)
      p.setXYZ(
        i,
        -(0.101 + crimp) * Math.sin(polar) * Math.cos(a),
        0.133 + (0.144 + crimp) * Math.cos(polar),
        0.003 + (0.112 + crimp) * Math.sin(polar) * Math.sin(a),
      )
    }
    cap.computeVertexNormals()
    head.paint(hair, cap.toNonIndexed())
    for (let k = 0; k < (id < 0 ? 84 : 30); k++) {
      const a = k * 2.4,
        t = 0.4 + rand() * 0.61
      const v = (offset: number, lift: number) => {
        const theta = a + 0.45 * offset
        const b = (t + 0.23 * offset) * (1.68 + 0.74 * Math.sin(theta))
        return [
          -0.094 * Math.sin(b) * Math.cos(theta),
          0.135 + (0.14 + lift) * Math.cos(b),
          0.004 + (0.113 + lift) * Math.sin(b) * Math.sin(theta),
        ]
      }
      arc(
        elder ? 0xc0b5a3 : k % 4 ? 0x231c19 : 0x34251d,
        0.005 + rand() * 0.008,
        v(-1, 0),
        v(0, 0.006),
        v(0.68, -0.004),
      )
    }
    if (sari) {
      h(hair, 0, 0.121, 0.117, 0.066, 0.064, 0.066, true)
      for (let j = 0; j < 13; j++)
        h(
          0xffe5b6,
          0.065 * Math.cos(j * 0.26),
          0.115 + 0.063 * Math.sin(j * 0.26),
          0.133,
          0.012,
          0.012,
          0.012,
          true,
        )
    }
  },
  hand(elbow: Part, skin: number, side: number) {
    const axis = new T.Vector3(0.47, -1.17, 1.26).normalize()
    const cross = new T.Vector3(0.24, -0.32, -0.47).cross(axis).normalize()
    const thumb = new T.Vector3().crossVectors(axis, cross)
    const hand = surface(
      'hand',
      (p) => {
        p.sub(new T.Vector3(4.31, 2.455, 1.756))
        const d = p.dot(axis)
        p.set(
          -side * p.dot(cross) * 0.094,
          -0.237 - d * 0.09,
          -0.008 + 0.098 * p.dot(thumb) + Math.max(0, d - 0.95) * 0.029,
        )
      },
      side > 0,
    )
    elbow.paint(skin, hand.toNonIndexed())
  },
}
