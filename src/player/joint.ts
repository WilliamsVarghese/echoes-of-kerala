import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.91 })
const oval = new T.SphereGeometry(1, 12, 8).toNonIndexed()
const block = new RoundedBoxGeometry(1, 1, 1, 1, 0.19)

// Bake the small details of each body part into one draw call per moving joint.
export function joint(parent: T.Object3D, name: string, x: number, y: number, z: number) {
  const pivot = new T.Bone()
  pivot.name = name
  pivot.position.set(x, y, z)
  parent.add(pivot)
  const parts: T.BufferGeometry[] = []
  const piece = (
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    round = false,
    tilt = 0,
    twist = 0,
  ) => {
    const g = (round ? oval : block).clone()
    g.scale(w, h, d).rotateZ(tilt).rotateX(twist).translate(x, y, z)
    paint(color, g)
  }
  const paint = (color: number, g: T.BufferGeometry) => {
    g.deleteAttribute('uv')
    const tint = new T.Color(color)
    const colors = new Float32Array(g.attributes.position.count * 3)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const shade =
        0.92 + 0.08 * g.attributes.normal.getY(i) + 0.036 * Math.sin(63 * p.getX(i) + p.getY(i) * 11)
      colors[3 * i] = tint.r * shade
      colors[3 * i + 1] = tint.g * shade
      colors[3 * i + 2] = tint.b * shade
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts.push(g)
  }
  function finish() {
    const mesh = new T.Mesh(mergeVertices(mergeGeometries(parts)), cloth)
    mesh.castShadow = true
    mesh.receiveShadow = true
    pivot.add(mesh)
    return mesh.geometry
    for (const g of parts) g.dispose()
  }
  // Elliptical cross sections give shoulders, calves and jaw their own silhouettes.
  function form(color: number, ...rings: [y: number, rx: number, rz: number, offset?: number][]) {
    const xyz: number[] = [],
      indices: number[] = []
    for (const [i, [y, w, d, z = 0]] of rings.entries())
      for (let j = 0; j < 24; j++) {
        const a = (j * Math.PI) / 12
        const fold = (name === 'head' ? 0 : 0.024) * Math.sin(7 * a + 8 * y)
        xyz.push(Math.cos(a) * w * (1 + fold), y, z + Math.sin(a) * d * (1 + fold))
        if (i > 0) {
          const k = (i - 1) * 24 + j,
            l = (i - 1) * 24 + ((j + 1) % 24)
          indices.push(k, k + 24, l, l, k + 24, l + 24)
        }
      }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    paint(color, g.toNonIndexed())
  }
  // Bedroll and retention bands share the spine weights and leather shader.
  function roll(color: number, x: number, width: number, radius: number) {
    const tube = new T.CylinderGeometry(radius, radius, width, 18)
    tube.rotateZ(Math.PI / 2).translate(x, 0.532, 0.234)
    paint(color, tube.toNonIndexed())
    tube.dispose()
  }
  return { pivot, piece, form, finish, roll }
}
