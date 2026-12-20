import * as T from 'three'
import { modelLoader, propParts } from './models.ts'

// Keep the tree's original root at the trunk, including its asymmetric crown.
// Never recenter it from the bounding box of the branches.
export async function groveModels() {
  const load = async (name: string) => {
    try {
      const asset = await modelLoader().loadAsync('/assets/props/' + name + '.glb')
      return asset.scene
    } catch (err) {
      console.warn('Using botanical fallback for ' + name, err)
    }
  }
  const [tree, shrub] = await Promise.all([load('island_tree_02'), load('shrub_01')])
  let trunk: T.Mesh | undefined, canopy: T.BufferGeometry | undefined
  if (tree) {
    tree.updateMatrixWorld()
    tree.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return
      const geo = obj.geometry
        .clone()
        .applyMatrix4(obj.matrixWorld)
        .scale(2.24, 2.24, 2.24)
        .translate(0, -0.12, 0)
      if (obj.material.name === 'Sprays') canopy = geo
      else trunk = new T.Mesh(geo, obj.material)
    })
  }
  const bush = shrub && propParts(shrub, 0.76)[0]
  return { tree: trunk && canopy ? { trunk, canopy } : undefined, bush }
}
export type Grove = Awaited<ReturnType<typeof groveModels>>
