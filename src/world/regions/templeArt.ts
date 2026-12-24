import {
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Vector3,
  type Object3D,
  type Scene,
} from 'three'
import { architecture } from '../../render/palette.ts'
import { modelLoader, propParts } from '../../assets/models.ts'
import { temple } from '../plan.ts'
import { height } from '../terrain.ts'

const base = height(...temple)
export const gateRows = [18.69, 21.33]
const gateZ = temple[1] + 20
function repeat(part: Mesh, poses: Matrix4[]) {
  const copies = new InstancedMesh(part.geometry, part.material, poses.length)
  poses.forEach((pose, i) => copies.setMatrixAt(i, pose))
  copies.castShadow = copies.receiveShadow = true
  return copies
}

export function gatePillars(source: Object3D) {
  const parts = propParts(source, 3.78)
  if (parts.length !== 2) throw Error('Expected one pillar shaft and bracket')
  const group = new Group()
  group.name = 'Lotus gate pillars'
  // The source shaft uses a mirrored transform. Restore outward winding
  // after baking that transform into the geometry for instancing.
  let i = 0
  source.traverseVisible((node) => {
    if (!(node instanceof Mesh)) return
    const index = parts[i++].geometry.index!
    if (node.matrixWorld.determinant() < 0)
      for (let j = 0; j < index.count; j += 3) {
        const a = index.getX(j)
        index.setX(j, index.getX(j + 1))
        index.setX(j + 1, a)
      }
  })
  const poses = []
  for (const side of [-1, 1])
    for (const z of gateRows) {
      // Turn the two carved brackets towards the path.
      poses.push(
        new Matrix4()
          .makeRotationY(0.34075 + (side > 0 ? Math.PI : 0))
          .scale(new Vector3(0.83, 1, 0.83))
          .setPosition(temple[0] + side * 2.72, base, temple[1] + z),
      )
    }
  // The download contains bare geometry. Project the same stone layer as
  // the shrine onto its four faces, including normals and roughness.
  const material = architecture()
  material.vertexColors = false
  material.color.setHex(0x71624f)
  for (const part of parts) {
    const g = part.geometry,
      { position, normal } = g.attributes
    const uv = new Float32BufferAttribute(new Float32Array(3 * position.count), 3)
    const y = new Float32BufferAttribute(new Float32Array(position.count), 1)
    for (let j = 0; j < position.count; j++) {
      const u = Math.abs(normal.getX(j)) > Math.abs(normal.getZ(j)) ? position.getZ(j) : position.getX(j)
      const v = Math.abs(normal.getY(j)) > 0.8 ? position.getZ(j) : position.getY(j)
      uv.setXYZ(j, u * 0.65, v * 0.65, 10)
      y.setX(j, position.getY(j))
    }
    g.setAttribute('finishUV', uv)
    g.setAttribute('wallHeight', y)
    part.material = material
    group.add(repeat(part, poses))
  }
  return group
}
export async function loadGate() {
  try {
    return gatePillars((await modelLoader().loadAsync('/assets/props/lotus-pillar.glb')).scene)
  } catch (error) {
    console.warn('Temple pillar unavailable, using the timber gate', error)
  }
}

export function gateReliefs(source: Object3D) {
  const [part] = propParts(source, 1.49)
  part.geometry.computeBoundingBox()
  const depth = gateZ + 0.258 - part.geometry.boundingBox!.min.z
  if (part.material instanceof MeshStandardMaterial) {
    part.material.color.multiplyScalar(2.25)
    part.material.aoMapIntensity = 0.68
  }
  const poses = []
  for (const side of [-1, 1])
    for (const x of [4.9, 8.4]) {
      poses.push(new Matrix4().makeTranslation(temple[0] + side * x, base + 0.11, depth))
    }
  const panels = repeat(part, poses)
  panels.name = 'Lotus gate reliefs'
  return panels
}

// Stream the larger PBR maps only when the player approaches the temple.
export function templeArt(scene: Scene, gate?: Group) {
  if (gate) scene.add(gate)
  let loading = false,
    panels: InstancedMesh | undefined
  return (p: Vector3) => {
    const dist = (p.x - temple[0]) ** 2 + (p.z - gateZ) ** 2
    if (gate) gate.visible = dist < 110 ** 2
    if (panels) panels.visible = dist < 54 ** 2
    if (loading || dist > 50 ** 2) return
    loading = true
    void modelLoader()
      .loadAsync('/assets/props/lotus-relief.glb')
      .then((asset) => {
        panels = gateReliefs(asset.scene)
        scene.add(panels)
      })
      .catch((error) => console.warn('Temple relief unavailable', error))
  }
}
