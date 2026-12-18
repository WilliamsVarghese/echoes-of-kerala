import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.91 })
const oval = new T.SphereGeometry(1, 10, 7).toNonIndexed()
const block = new RoundedBoxGeometry(1, 1, 1, 1, 0.19)

// Bake the small details of each body part into one draw call per moving joint.
export function joint(parent: T.Object3D, name: string, x: number, y: number, z: number) {
  const pivot = new T.Group()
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
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts.push(g)
  }
  function finish() {
    const mesh = new T.Mesh(mergeVertices(mergeGeometries(parts)), cloth)
    mesh.castShadow = true
    mesh.receiveShadow = true
    pivot.add(mesh)
    for (const g of parts) g.dispose()
  }
  // Elliptical cross sections give shoulders, calves and jaw their own silhouettes.
  function form(color: number, ...rings: [y: number, rx: number, rz: number, offset?: number][]) {
    const xyz: number[] = [],
      indices: number[] = []
    for (const [i, [y, w, d, z = 0]] of rings.entries())
      for (let j = 0; j < 16; j++) {
        const a = (j * Math.PI) / 8
        xyz.push(Math.cos(a) * w, y, z + Math.sin(a) * d)
        if (i > 0) {
          const k = (i - 1) * 16 + j,
            l = (i - 1) * 16 + ((j + 1) % 16)
          indices.push(k, k + 16, l, l, k + 16, l + 16)
        }
      }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    paint(color, g.toNonIndexed())
  }
  return { pivot, piece, form, finish }
}
