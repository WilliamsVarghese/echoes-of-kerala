import RAPIER from '@dimforge/rapier3d-compat'
import { init, Crowd } from 'recast-navigation'
import { generateSoloNavMesh } from 'recast-navigation/generators'
import type { Simulation } from '../physics/Simulation.ts'
import { roadMargin, pond, openWater, type Point } from '../world/plan.ts'
import { height } from '../world/terrain.ts'
import { falls } from '../world/regions/uplandsPlan.ts'
import { recastInput } from './recastInput.ts'

export const initializeNavigation = init

// Bake after the static world has stepped and before spawning movable objects.
// Keep people on the lanes. The extra shoulder compensates for grid sampling
// and the subsequent erosion of the Recast heightfield.
export function bakeLanes(sim: Simulation, capacity: number) {
  const probe = new RAPIER.Capsule(0.58, 0.26)
  const rotation = { x: 0, y: 0, z: 0, w: 1 }
  const obstacle = (c: RAPIER.Collider) => c.handle !== sim.terrain.handle && !sim.decks.has(c.handle)
  const { positions, indices } = recastInput((x, y, z) => {
    if (
      z > 66 ||
      roadMargin(x, z) > 0.72 ||
      pond(x, z) < 1.1 ||
      openWater(x, z) ||
      Math.hypot(x - falls[0], z - falls[1]) < 12
    )
      return false
    return !sim.world.intersectionWithShape(
      { x, y: y + 0.91, z },
      rotation,
      probe,
      RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC,
      undefined,
      undefined,
      undefined,
      obstacle,
    )
  })
  const result = generateSoloNavMesh(positions, indices, {
    cs: 0.2,
    ch: 0.1,
    walkableHeight: 18,
    walkableClimb: 3,
    walkableRadius: 2,
    walkableSlopeAngle: 39,
    minRegionArea: 6,
    mergeRegionArea: 12,
    maxSimplificationError: 1.1,
  })
  if (!result.success) throw Error('Village navigation: ' + result.error)
  const { navMesh } = result
  const crowd = new Crowd(navMesh, { maxAgents: capacity, maxAgentRadius: 1.2 })
  function waypoint([x, z]: Point) {
    const hit = crowd.navMeshQuery.findClosestPoint(
      { x, y: height(x, z), z },
      { halfExtents: { x: 1, y: 1, z: 1 } },
    )
    if (!hit.success || !hit.polyRef || Math.hypot(hit.point.x - x, hit.point.z - z) > 1)
      throw Error('Unreachable village waypoint ' + [x, z])
    return hit.point
  }
  return {
    crowd,
    waypoint,
    destroy() {
      crowd.destroy()
      navMesh.destroy()
    },
  }
}
