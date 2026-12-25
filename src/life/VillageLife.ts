import RAPIER from '@dimforge/rapier3d-compat'
import { MathUtils, Vector3 } from 'three'
import type { CrowdAgent } from 'recast-navigation'
import type { bakeLanes } from '../navigation/lanes.ts'
import { step, type Simulation } from '../physics/Simulation.ts'
import type { Bicycle } from '../vehicles/Bicycle.ts'
import { groundHeight } from '../world/terrain.ts'
import { onBridge, deck } from '../world/plan.ts'
import { residents, type Resident } from './residents.ts'

type Lanes = ReturnType<typeof bakeLanes>
const up = new Vector3(0, 1, 0)
export function turn(angle: number, dx: number, dz: number, dt = step) {
  const d = Math.atan2(-dx, -dz) - angle
  return angle + MathUtils.clamp(Math.atan2(Math.sin(d), Math.cos(d)), -dt * 4, dt * 4)
}

export class Walker {
  readonly route
  private agent?: CrowdAgent
  private post: Obstacle
  readonly body: RAPIER.Collider
  readonly position = new Vector3()
  readonly previous = new Vector3()
  yaw = 0
  stride = 0
  speed = 0
  wait = 0
  destination = 0
  visits = 0
  met = false
  waitForStory = false
  private stalled = 0
  constructor(
    readonly person: Resident,
    readonly index: number,
    sim: Simulation,
    private lanes: Lanes,
  ) {
    this.route = person.stops.map(lanes.waypoint)
    this.body = sim.world.createCollider(RAPIER.ColliderDesc.capsule(0.55, 0.285))
    this.post = new Obstacle(lanes, 0.35)
    this.reset()
  }
  private joinCrowd() {
    return this.lanes.crowd.addAgent(this.route[0], {
      radius: 0.35,
      height: 1.8,
      maxSpeed: this.person.pace,
      maxAcceleration: 2.6,
      collisionQueryRange: 3,
      pathOptimizationRange: 10,
      separationWeight: 1.4,
      updateFlags: 31,
      obstacleAvoidanceType: 2,
    })
  }
  stationAt(point: Vector3) {
    // A resident at a fixed counter must not also occupy the original lane.
    if (this.agent) this.lanes.crowd.removeAgent(this.agent)
    this.agent = undefined
    this.station = point
    this.post.update(point)
    this.previous.copy(point)
    this.position.copy(point)
    this.body.setTranslation({ x: point.x, y: point.y + 0.85, z: point.z })
    this.speed = 0
  }
  stop() {
    this.agent?.resetMoveTarget()
  }
  reset() {
    this.post.update()
    this.agent ??= this.joinCrowd()
    this.station = undefined
    this.waitForStory = false
    this.agent.resetMoveTarget()
    this.agent.teleport(this.route[0])
    this.place()
    this.previous.copy(this.position)
    this.speed = this.destination = this.visits = this.stalled = 0
    this.stride = this.index * 2
    this.wait = this.index === 0 ? 18 : 1 + ((this.index * 1.63) % 6)
    this.yaw =
      this.index === 0
        ? 2.8
        : Math.atan2(this.position.x - this.route[1].x, this.position.z - this.route[1].z)
    this.met = false
  }
  private place() {
    const { x, z } = this.agent!.position()
    // At the east end of Canal Bridge the bank rises through the decking.
    const ground = groundHeight(x, z)
    const y = onBridge(x, z) ? Math.max(deck, ground) : ground
    if (this.position.x === x && this.position.z === z && this.position.y === y) return
    this.position.set(x, y, z)
    this.body.setTranslation({ x, y: y + 0.85, z })
  }
  resume() {
    if (this.wait <= 0) this.agent?.requestMoveTarget(this.route[this.destination])
  }
  private station?: Vector3
  advance(player: Vector3, talking: boolean) {
    this.previous.copy(this.position)
    if (this.station) {
      this.yaw = turn(this.yaw, player.x - this.position.x, player.z - this.position.z)
      return
    }
    this.place()
    const dx = this.position.x - this.previous.x,
      dz = this.position.z - this.previous.z
    const distance = Math.hypot(dx, dz)
    this.speed = MathUtils.damp(this.speed, distance / step, 14, step)
    this.stride += (distance * Math.PI) / 0.625
    if (talking || (this.wait > 0 && this.position.distanceToSquared(player) < 7)) {
      this.yaw = turn(this.yaw, player.x - this.position.x, player.z - this.position.z)
      if (talking) return
    } else if (distance > 0.001) this.yaw = turn(this.yaw, dx, dz)
    if (this.wait > 0) {
      // Stay at the village fork until Arjun hears the clue. Travel there
      // along the normal route so the elder never jumps between locations.
      if (this.waitForStory && this.position.z < 44) return
      this.wait -= step
      if (this.wait <= 0) {
        this.destination = (this.destination + 1) % this.route.length
        this.resume()
      }
      return
    }
    const target = this.route[this.destination]
    if (Math.hypot(target.x - this.position.x, target.z - this.position.z) < 0.38) {
      this.visits++
      this.stop()
      this.wait = 2.2 + (((this.index + this.visits) * 2.51) % 5)
      this.stalled = 0
    } else {
      this.stalled = distance < 0.001 ? this.stalled + step : 0
      if (this.stalled > 2) {
        this.stalled = 0
        this.resume()
      }
    }
  }
}

// Detour sees Arjun and the bicycle as stationary avoidance agents at their
// current positions. Off the lane network, remove them to avoid ghost traffic.
class Obstacle {
  private agent?: CrowdAgent
  private last = new Vector3(Infinity, Infinity, Infinity)
  private snapped?: { x: number; y: number; z: number }
  constructor(
    private lanes: Lanes,
    private radius: number,
  ) {}
  update(position?: Vector3) {
    if (position) {
      if (this.last.distanceToSquared(position) > 0.025 ** 2) {
        this.last.copy(position)
        const hit = this.lanes.crowd.navMeshQuery.findClosestPoint(position, {
          halfExtents: { x: 1, y: 1, z: 1 },
        })
        this.snapped =
          hit.success && hit.polyRef && position.distanceToSquared(hit.point) < 1 ? hit.point : undefined
      }
      if (this.snapped) {
        if (!this.agent)
          this.agent = this.lanes.crowd.addAgent(this.snapped, {
            radius: this.radius,
            maxSpeed: 0,
            updateFlags: 0,
          })
        else this.agent.teleport(this.snapped)
        return
      }
    }
    if (this.agent) this.lanes.crowd.removeAgent(this.agent)
    this.agent = undefined
  }
}

export class VillageLife {
  readonly walkers: Walker[]
  get elder() {
    return this.walkers[0]
  }
  speaker?: Walker
  topic?: 0 | 1
  private player: Obstacle
  private cycle: Obstacle
  private a = new Vector3()
  private b = new Vector3()
  private vision = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 })
  constructor(
    private sim: Simulation,
    private lanes: Lanes,
  ) {
    this.walkers = residents.map((r, i) => new Walker(r, i, sim, lanes))
    this.player = new Obstacle(lanes, 0.41)
    this.cycle = new Obstacle(lanes, 1.04)
    sim.world.step()
  }
  reset() {
    this.speaker = this.topic = undefined
    this.player.update()
    this.cycle.update()
    for (const walker of this.walkers) walker.reset()
  }
  nearby(bike: Bicycle) {
    if (bike.mode !== 'parked' || !this.sim.grounded || this.speaker) return
    let nearest: Walker | undefined,
      range = 2.8
    const eye = this.a.copy(this.sim.feet).addScaledVector(up, 1.35)
    for (const walker of this.walkers) {
      if (!walker.body.isEnabled()) continue
      const d = walker.position.distanceTo(this.sim.feet)
      if (d >= range) continue
      const target = this.b.copy(walker.position).addScaledVector(up, 1.3)
      if (this.sim.structures.occluded(eye, target)) continue
      this.vision.origin = eye
      this.vision.dir = target.sub(eye)
      const hit = this.sim.world.castRay(this.vision, 1, true, RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC)
      if (hit && hit.collider.handle !== walker.body.handle) continue
      // At the fork Leela can pass closer than Madhavan. Keep the quest
      // speaker selectable while he's in range and in clear view.
      if (walker.waitForStory) return walker
      nearest = walker
      range = d
    }
    return nearest
  }
  begin(bike: Bicycle) {
    const speaker = this.nearby(bike)
    if (!speaker) return false
    this.speaker = speaker
    speaker.stop()
    this.topic = undefined
    return true
  }
  get line() {
    const w = this.speaker
    if (!w) return ''
    if (this.topic !== undefined) return w.person.topics[this.topic][1]
    return w.met ? w.person.again : w.person.greeting
  }
  end() {
    if (!this.speaker) return
    this.speaker.met = true
    this.speaker.resume()
    this.speaker = this.topic = undefined
  }
  tick(bike: Bicycle) {
    const feet = this.sim.feet
    this.player.update(bike.mode === 'parked' ? feet : undefined)
    this.cycle.update(bike.position)
    this.lanes.crowd.update(step)
    for (const w of this.walkers) w.advance(feet, this.speaker === w)
    if (this.speaker) {
      const p = this.speaker.position
      this.sim.facing = turn(this.sim.facing, p.x - feet.x, p.z - feet.z)
    }
  }
}
