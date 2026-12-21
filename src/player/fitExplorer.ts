import {
  Float32BufferAttribute,
  MathUtils,
  MeshStandardMaterial,
  Vector3,
  type SkinnedMesh,
} from 'three'

// The fitted head has very uneven triangle areas around the eyes and mouth.
// Weight face normals by the angle at each corner so large neighbouring
// triangles don't dominate. Share normals across the rear UV seam and poles
// without welding any vertices or changing texture coordinates.
function headNormals(mesh: SkinnedMesh, head: number) {
  const {
    index,
    attributes: { position, normal, skinIndex },
  } = mesh.geometry
  if (!index || !normal) return
  const sums = new Map<string, Vector3>()
  const corners = new Map<number, Vector3>()
  for (let i = 0; i < position.count; i++) {
    if (skinIndex.getX(i) !== head) continue
    const key = [position.getX(i), position.getY(i), position.getZ(i)]
      .map((x) => Math.round(x * 1e5))
      .join(',')
    const sum = sums.get(key) ?? new Vector3()
    sums.set(key, sum)
    corners.set(i, sum)
  }
  const point = new Vector3(),
    a = new Vector3(),
    b = new Vector3(),
    cross = new Vector3()
  for (let i = 0; i < index.count; i += 3) {
    if (!corners.has(index.getX(i))) continue
    for (let k = 0; k < 3; k++) {
      const id = index.getX(i + k)
      point.fromBufferAttribute(position, id)
      a.fromBufferAttribute(position, index.getX(i + ((k + 1) % 3))).sub(point)
      b.fromBufferAttribute(position, index.getX(i + ((k + 2) % 3))).sub(point)
      cross.crossVectors(a, b)
      const angle = Math.atan2(cross.length(), a.dot(b))
      corners.get(id)?.addScaledVector(cross.normalize(), angle)
    }
  }
  for (const [i, n] of corners) {
    if (n.lengthSq() < 1e-10) continue
    n.normalize()
    normal.setXYZ(i, n.x, n.y, n.z)
  }
}

// Small resting chin lift seen in the showcase. The rig still looks forward
// during play rather than holding the turntable's sideways glance.
export const restPitch = 0.065

// Apply only to the existing game's olive atlas. An imported character owns its
// weights, colour attributes and UV layout. Never infer skin from world height.
export function fitExplorer(mesh: SkinnedMesh) {
  const { geometry, material, skeleton } = mesh
  if (
    mesh.userData.design !== 'olive-explorer' ||
    !(material instanceof MeshStandardMaterial) ||
    material.name !== 'Olive explorer' ||
    geometry.hasAttribute('color')
  )
    return false

  const { position, uv, skinIndex, skinWeight } = geometry.attributes
  const head = skeleton.bones.findIndex((b) => b.name === 'head')
  const spine = skeleton.bones.findIndex((b) => b.name === 'spine')
  if (head < 0 || spine < 0 || !uv || !skinIndex || !skinWeight) return false
  headNormals(mesh, head)

  // Linear multipliers for the neck and hand swatches only. Their median
  // sRGB samples are (155,95,62) and (202,130,100). Bring the neck closer
  // to the shaded forearm and keep some natural falloff under the jaw.
  const color = new Float32BufferAttribute(new Float32Array(position.count * 3).fill(1), 3)
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i) * 1024
    const v = uv.getY(i) * 1024
    if (v < 735 || v >= 863 || u < 500 || u >= 756) continue
    if (u < 628) {
      color.setXYZ(i, 0.94, 1.06, 1.05)
    } else if (skinIndex.getX(i) === spine) {
      // Keep the collar fixed, share twist across the throat, and let
      // the upper rim follow the jaw even during the cycling lean.
      const follow = MathUtils.smoothstep(position.getY(i), 1.45, 1.54)
      skinIndex.setY(i, head)
      skinWeight.setXY(i, 1 - follow, follow)
      color.setXYZ(i, 1.19, 1.53, 1.88)
    }
  }
  geometry.setAttribute('color', color)
  material.vertexColors = true
  return true
}
