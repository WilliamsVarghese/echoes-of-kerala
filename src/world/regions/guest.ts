import RAPIER from '@dimforge/rapier3d-compat'
import { Group, Mesh } from 'three'
import { modelLoader } from '../../assets/models.ts'
import type { Simulation } from '../../physics/Simulation.ts'
import { studySite } from '../plan.ts'

export async function loadGuest() {
  const asset = await modelLoader().loadAsync('/assets/characters/guest.glb')
  return asset.scene
}

export function createGuest(sim: Simulation, load?: typeof loadGuest) {
  const root = new Group()
  root.position.set(studySite.x + 1.72, studySite.floor, studySite.z + 0.42)
  root.rotation.y = -2.29
  root.visible = false
  let status: 'idle' | 'loading' | 'ready' | 'failed' = 'idle'
  let solid: RAPIER.Collider | undefined
  let time = 0

  function restore(px: number, pz: number) {
    if (solid && Math.hypot(px - root.position.x, pz - root.position.z) < 0.6) {
      sim.world.removeCollider(solid, false)
      solid = undefined
      root.visible = false
    }
  }

  function tick(dt: number) {
    const distanceSq = sim.feet.distanceToSquared(root.position)
    if (distanceSq > 14 ** 2) {
      root.visible = false
      if (status === 'failed') status = 'idle'
      return
    }
    if (status === 'idle' && load) {
      status = 'loading'
      load()
        .then((model) => {
          model.traverse((part) => {
            if (part instanceof Mesh) part.castShadow = part.receiveShadow = true
          })
          root.add(model)
          status = 'ready'
        })
        .catch((error) => {
          status = 'failed'
          console.warn('Guest model unavailable', error)
        })
    }
    if (status !== 'ready') return
    // An older save or a slow download can put Arjun on the same spot.
    // Wait for him to step clear before enabling the character and collision.
    if (!solid) {
      const { x, y, z } = root.position
      if (Math.hypot(sim.feet.x - x, sim.feet.z - z) < 0.64) return
      solid = sim.world.createCollider(
        RAPIER.ColliderDesc.cylinder(0.85, 0.28).setTranslation(x, y + 0.85, z),
      )
    }
    root.visible = true
    // The source is unrigged. Keep the feet planted and the pose intact.
    time += dt
    root.scale.y = 1 + Math.sin(time * 1.67) * 0.0025
    root.rotation.z = Math.sin(time * 0.94) * 0.007
  }
  function nearby() {
    const p = sim.feet
    return (
      root.visible &&
      sim.grounded &&
      Math.abs(p.y - studySite.floor) < 0.32 &&
      p.distanceToSquared(root.position) < 1.42 ** 2
    )
  }
  return { root, tick, nearby, restore }
}
