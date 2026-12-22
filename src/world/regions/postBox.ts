import { Mesh, Vector3, type Object3D, type Scene } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { modelLoader, propParts } from '../../assets/models.ts'
import { contact, contactMap } from '../../render/occlusion.ts'
import { groundHeight } from '../terrain.ts'

const x = 3.48,
  z = -21.28

export function fitPostBox(source: Object3D) {
  const parts = propParts(source, 1.32)
  const material = parts[0].material
  if (parts.some((p) => p.material !== material)) throw Error('Unexpected post box material split')
  const geometry = mergeGeometries(parts.map((p) => p.geometry))
  if (!geometry) throw Error('Incompatible post box geometry')
  const mesh = new Mesh(geometry, material)
  mesh.name = 'Indian post box'
  mesh.castShadow = mesh.receiveShadow = true
  // Road-facing side of the spice stall, clear of the bicycle and shopkeeper.
  mesh.position.set(x, groundHeight(x, z) - 0.009, z)
  mesh.rotation.y = -Math.PI / 2 + 0.13
  return mesh
}

export function marketPostBox(scene: Scene) {
  let box: ReturnType<typeof fitPostBox> | undefined
  let requested = false
  return (pos: Vector3) => {
    const near = (pos.x - x) ** 2 + (pos.z - z) ** 2 < 52 ** 2
    if (box) {
      box.visible = near
      return
    }
    if (requested || !near) return
    requested = true
    void modelLoader()
      .loadAsync('/assets/props/indian-post-box.glb')
      .then(({ scene: source }) => {
        box = fitPostBox(source)
        contact(box.position.x, box.position.z, 0.51, 0.51, 0.78)
        contactMap.needsUpdate = true
        scene.add(box)
      })
      .catch((error) => console.warn('Post box unavailable', error))
  }
}
