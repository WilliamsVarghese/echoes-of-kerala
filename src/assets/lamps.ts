import * as T from 'three'
import { modelLoader } from './models.ts'

type LampSet = { poses: T.Matrix4[]; parts: T.InstancedMesh[] }
const lamps = new WeakMap<T.Scene, LampSet>()

export async function prepareLamps(scene: T.Scene) {
  try {
    const glb = await modelLoader().loadAsync('/assets/props/nilavilakku.glb')
    glb.scene.updateMatrixWorld(true)
    const parts: T.InstancedMesh[] = []
    glb.scene.traverse((child) => {
      if (!(child instanceof T.Mesh)) return
      const mesh = new T.InstancedMesh(child.geometry, child.material, 64)
      mesh.name = child.name
      mesh.userData.bind = child.matrixWorld.clone()
      mesh.receiveShadow = true
      mesh.count = 0
      mesh.frustumCulled = false
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      parts.push(mesh)
    })
    if (parts.length !== 2) throw Error('Missing brass or wick')
    scene.add(...parts)
    const set: LampSet = { poses: [], parts }
    lamps.set(scene, set)
    const final = new T.Matrix4()
    const last = new T.Vector3(Infinity, 0, 0),
      origin = new T.Vector3()
    return (player: T.Vector3) => {
      if (player.distanceToSquared(last) < 1) return
      last.copy(player)
      let count = 0
      for (const pose of set.poses) {
        if (origin.setFromMatrixPosition(pose).distanceToSquared(player) > 39 ** 2) continue
        for (const mesh of parts)
          mesh.setMatrixAt(count, final.multiplyMatrices(pose, mesh.userData.bind))
        count++
      }
      for (const mesh of parts) {
        mesh.visible = count > 0
        mesh.count = count
        mesh.instanceMatrix.needsUpdate = true
      }
    }
  } catch (error) {
    console.warn('Using the built-in lamp model', error)
    return () => {}
  }
}
export function placeLamp(scene: T.Scene, frame: T.Matrix4, x: number, y: number, z: number, h: number) {
  const set = lamps.get(scene)
  if (!set || set.poses.length >= set.parts[0].instanceMatrix.count) return false
  set.poses.push(new T.Matrix4().makeScale(h, h, h).setPosition(x, y, z).premultiply(frame))
  return true
}
