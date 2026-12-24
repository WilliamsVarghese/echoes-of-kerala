import RAPIER from '@dimforge/rapier3d-compat'
import { Vector3, MathUtils } from 'three'
import { StaticQueries } from '../spatial/StaticQueries.ts'
import { edge, northEdge, height, triangles, vertices } from '../world/terrain.ts'
import { crossings, openWater, deck, waterLevel } from '../world/plan.ts'

export const step = 1 / 60
export const footOffset = 0.87
const radius = 0.32
const climbAngle = Math.PI * 0.26
const soleFilter = RAPIER.QueryFilterFlags.ONLY_FIXED | RAPIER.QueryFilterFlags.EXCLUDE_SENSORS
const cameraProbe = new RAPIER.Ball(0.18)
const noRotation = { x: 0, y: 0, z: 0, w: 1 }

export class Simulation {
  readonly structures = new StaticQueries()
  readonly world = new RAPIER.World({ x: 0, y: -20, z: 0 })
  readonly terrain: RAPIER.Collider
  readonly decks = new Set<number>()
  private readonly body: RAPIER.RigidBody
  private readonly collider: RAPIER.Collider
  private readonly motor = this.world.createCharacterController(0.015)
  private readonly soleRay = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 })
  readonly feet = new Vector3()
  private velocity = new Vector3()
  private safe = new Vector3()
  recoveryTime = 0
  recovered = false
  private grace = 0
  private jumpBuffer = 0
  speed = 0
  facing = 0
  grounded = false

  constructor() {
    this.world.timestep = step
    this.terrain = this.world.createCollider(
      RAPIER.ColliderDesc.trimesh(vertices, triangles, RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES),
    )
    for (const { x, z, w, l, across } of crossings) {
      const floor = this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(across ? l : w, 0.2, across ? w : l).setTranslation(x, deck - 0.2, z),
      )
      this.decks.add(floor.handle)
      for (const s of [-1, 1]) {
        const offset = s * (w - 0.15)
        this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(across ? l : 0.115, 0.59, across ? 0.115 : l).setTranslation(
            x + (across ? 0 : offset),
            deck + 0.59,
            z + (across ? offset : 0),
          ),
        )
      }
    }
    for (const s of [-1, 1]) {
      this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(1, 50, (northEdge + edge) / 2).setTranslation(
          s * edge,
          0,
          (edge - northEdge) / 2,
        ),
      )
      this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(edge, 50, 1).setTranslation(0, 0, s === 1 ? edge : -northEdge),
      )
    }
    this.body = this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased())
    this.collider = this.world.createCollider(
      RAPIER.ColliderDesc.capsule(footOffset - radius, radius),
      this.body,
    )
    this.motor.enableSnapToGround(0.25)
    this.motor.enableAutostep(0.2, 0.24, false)
    this.motor.setMaxSlopeClimbAngle(climbAngle)
    this.motor.setMinSlopeSlideAngle(Math.PI * 0.28)
    this.reset()
  }

  reset(x = 0, z = 0, y = height(x, z) + 0.04) {
    this.recovered = false
    this.feet.set(x, y, z)
    if (this.feet.y > waterLevel + 0.3) this.safe.copy(this.feet)
    this.recoveryTime = 0
    this.body.setTranslation({ x, y: this.feet.y + footOffset, z }, true)
    this.body.setNextKinematicTranslation(this.body.translation())
    this.velocity.set(0, 0, 0)
    this.grace = this.jumpBuffer = this.speed = this.facing = 0
    this.grounded = false
    this.world.step()
  }

  hold() {
    this.velocity.set(0, 0, 0)
    this.jumpBuffer = 0
    this.speed = 0
    this.recovered = false
    this.world.step()
  }

  tick(right: number, forward: number, yaw: number, run: boolean, jump: boolean) {
    this.recovered = false
    const v = this.velocity
    const scale = (run ? 6.4 : 3.15) / Math.max(1, Math.hypot(right, forward))
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const response = this.grounded ? 23 : 7
    v.x = MathUtils.damp(v.x, scale * (right * c + forward * s), response, step)
    v.z = MathUtils.damp(v.z, scale * (right * s - forward * c), response, step)
    this.grace = this.grounded ? 0.1 : this.grace - step
    this.jumpBuffer = jump ? 0.13 : this.jumpBuffer - step
    if (this.grace > 0 && this.jumpBuffer > 0) {
      v.y = 7.3
      this.grace = this.jumpBuffer = 0
    }
    v.y = Math.max(-32, v.y + this.world.gravity.y * step)
    this.motor.computeColliderMovement(this.collider, { x: v.x * step, y: v.y * step, z: v.z * step })
    const delta = this.motor.computedMovement()
    this.grounded = this.motor.computedGrounded() && v.y <= 0
    if (this.grounded || (v.y > 0 && delta.y < v.y * step * 0.5)) v.y = 0
    const position = this.body.translation()
    this.body.setNextKinematicTranslation({
      x: position.x + delta.x,
      y: position.y + delta.y,
      z: position.z + delta.z,
    })
    this.world.step()
    this.feet.copy(this.body.translation())
    this.feet.y -= footOffset
    this.recoveryTime = Math.max(0, this.recoveryTime - step)
    if (
      this.grounded &&
      this.feet.y > waterLevel + 0.36 &&
      Math.abs(this.feet.y - height(this.feet.x, this.feet.z)) < 0.12
    )
      this.safe.copy(this.feet)
    if (this.feet.y < waterLevel - 0.77 && openWater(this.feet.x, this.feet.z)) {
      const angle = this.facing
      this.reset(this.safe.x, this.safe.z)
      this.facing = angle
      this.recoveryTime = 2.5
      this.recovered = true
      return
    }
    this.speed = Math.hypot(delta.x, delta.z) / step
    if (this.speed > 0.13) {
      const angle = Math.atan2(-delta.x, -delta.z) - this.facing
      this.facing += Math.atan2(Math.sin(angle), Math.cos(angle)) * 0.28
    }
    if (this.feet.y < -20 || !Number.isFinite(this.feet.lengthSq())) this.reset()
  }

  // During a ride the wheel contacts set the pose. Keep the walking body in sync
  // so switching back to the character controller never leaves a stale capsule.
  followVehicle(position: Vector3, angle: number) {
    this.body.setNextKinematicTranslation({ x: position.x, y: position.y + footOffset, z: position.z })
    this.world.step()
    this.feet.copy(position)
    this.velocity.set(0, 0, 0)
    this.facing = angle
    this.grace = this.jumpBuffer = this.speed = this.recoveryTime = 0
    this.grounded = true
    this.recovered = false
  }

  // The foot probes use the same terrain triangles, treads and decks as
  // the walking capsule. Reject walls, sensors and moving bodies.
  footSurface(x: number, y: number, z: number, normal: Vector3) {
    const ray = this.soleRay
    ray.origin.x = x
    ray.origin.y = y + 0.38
    ray.origin.z = z
    const hit = this.world.castRayAndGetNormal(ray, 0.89, true, soleFilter)
    if (!hit || hit.timeOfImpact <= 0 || hit.normal.y < Math.cos(climbAngle)) return
    normal.copy(hit.normal).normalize()
    return ray.origin.y - hit.timeOfImpact
  }

  cameraLimit(origin: Vector3, direction: Vector3, distance: number, speaker?: RAPIER.Collider) {
    // Bound the sweep by the nearest facade or sloping roof. Keep the
    // spherical probe for grazing edges, terrain, trunks and the parked bike.
    const wall = this.structures.pick(origin, direction, distance)
    const limit = wall ? Math.max(0.01, wall.distance - cameraProbe.radius - 0.07) : distance
    const hit = this.world.castShape(
      origin,
      noRotation,
      direction,
      cameraProbe,
      0.03,
      limit,
      true,
      undefined,
      undefined,
      this.collider,
      undefined,
      speaker ? (c) => c.handle !== speaker.handle : undefined,
    )
    return hit ? Math.max(0.01, hit.time_of_impact - 0.04) : limit
  }
}
