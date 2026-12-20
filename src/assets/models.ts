import { Box3, Matrix4, Mesh, SkinnedMesh, Vector3, type Object3D } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

// Shared loader configuration for local characters, props and buildings.
// glTF metallic-roughness materials and texture colour spaces are handled by GLTFLoader.
export function modelLoader() {
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
}

// Tripo exports may contain nested meshes with distinct origins and materials.
// Flatten static transforms once, keeping each part in the same model space.
// Animated models must retain their skeleton and use the actor pipeline.
export function propParts(scene: Object3D, height: number) {
  scene.updateMatrixWorld(true)
  const bounds = new Box3().setFromObject(scene, true)
  const center = bounds.getCenter(new Vector3())
  const span = bounds.max.y - bounds.min.y
  if (!(span > 0 && height > 0)) throw Error('Empty prop or invalid height')
  const scale = height / span
  const fit = new Matrix4()
    .makeScale(scale, scale, scale)
    .multiply(new Matrix4().makeTranslation(-center.x, -bounds.min.y, -center.z))
  const meshes: Mesh[] = []
  scene.traverseVisible((obj) => {
    if (!(obj instanceof Mesh)) return
    if (obj instanceof SkinnedMesh || obj.morphTargetInfluences)
      throw Error('Animated prop requires an actor rig')
    const g = obj.geometry.clone().applyMatrix4(new Matrix4().multiplyMatrices(fit, obj.matrixWorld))
    const mesh = new Mesh(g, obj.material)
    mesh.name = obj.name
    meshes.push(mesh)
  })
  if (!meshes.length) throw Error('No visible meshes in prop')
  return meshes
}
