import RAPIER from '@dimforge/rapier3d-compat'
import { MathUtils, Vector3, Quaternion } from 'three'
import { Simulation, step } from '../physics/Simulation.ts'
import { bikeStand, openWater, pond, waterLevel } from '../world/plan.ts'
import { height } from '../world/terrain.ts'

export const axle = 0.56,
  wheelRadius = 0.35,
  crankLength = 0.158
export const saddleZ = 0.185,
  saddleY = 0.952,
  crankZ = 0.055,
  crankY = 0.334
export const gripWidth = 0.296,
  barY = 1.145,
  barZ = -0.475,
  sweep = 0.058
const up = new Vector3(0, 1, 0)
const envelope = new RAPIER.Cuboid(0.36, 0.9, 0.915)
const person = new RAPIER.Capsule(0.525, 0.33)
const identity = new Quaternion()
const approach = (a: number, b: number, amount: number) => a + MathUtils.clamp(b - a, -amount, amount)

type Mode = 'parked' | 'mounting' | 'riding' | 'stopping' | 'dismounting'
export class Bicycle {
  readonly position = new Vector3()
  private readonly parked: RAPIER.Collider
  private readonly standing = new Vector3()
  private readonly rider = new Vector3()
  private readonly target = new Vector3()
  private readonly origin = new Vector3()
  private readonly delta = new Vector3()
  private readonly rotation = new Quaternion()
  private standAngle = 0
  private progress = 0
  private reverseDelay = 0
  private hintTime = 0
  private readonly clearOfSelf = (c: RAPIER.Collider) =>
    c.handle !== this.parked.handle &&
    c.handle !== this.sim.terrain.handle &&
    !this.sim.decks.has(c.handle)
  mode: Mode = 'parked'
  message = ''
  yaw = 0
  pitch = 0
  lean = 0
  steer = 0
  speed = 0
  wheel = 0
  crank = 0
  side = 1
  constructor(private sim: Simulation) {
    this.parked = sim.world.createCollider(RAPIER.ColliderDesc.cuboid(0.19, 0.57, 0.9))
    this.reset()
  }
  reset() {
    this.position.set(bikeStand[0], height(...bikeStand), bikeStand[1])
    this.yaw = 0.29
    this.pitch =
      this.lean =
      this.steer =
      this.speed =
      this.wheel =
      this.crank =
      this.progress =
      this.reverseDelay =
        0
    this.message = ''
    this.park()
  }
  restore(position: number[], yaw: number, pitch: number, riding: boolean) {
    this.reset()
    this.position.fromArray(position)
    this.yaw = yaw
    this.pitch = pitch
    // Resample both contacts after a terrain revision. A stale vertical
    // position would otherwise trigger the step-height guard on every tick.
    const [x, y, z] = position
    const dx = axle * Math.sin(yaw),
      dz = axle * Math.cos(yaw)
    const front = height(x + dx, z - dz),
      rear = height(x - dx, z + dz)
    if (Math.abs((front + rear) * 0.5 - y) > 0.05) {
      this.position.y = (front + rear) * 0.5
      this.pitch = Math.atan2(front - rear, 2 * axle)
    }
    if (riding) {
      this.parked.setEnabled(false)
      this.mode = 'riding'
      this.progress = 1
      this.sim.followVehicle(this.position, -yaw)
    } else this.park()
  }
  private park() {
    this.mode = 'parked'
    this.parked.setTranslation(this.origin.copy(this.position).addScaledVector(up, 0.6))
    this.parked.setRotation(this.rotation.setFromAxisAngle(up, -this.yaw))
    this.parked.setEnabled(true)
  }
  get blend() {
    return MathUtils.smoothstep(this.progress, 0, 1)
  }
  get distance() {
    return this.sim.feet.distanceTo(this.position)
  }
  visibleFrom(camera: Vector3) {
    this.target.copy(this.position).addScaledVector(up, 1.05)
    return !this.sim.structures.occluded(camera, this.target)
  }
  owned = true
  get canMount() {
    if (!this.owned) return false
    return (
      this.mode === 'parked' &&
      this.distance < 2 &&
      this.sim.grounded &&
      Math.abs(this.sim.feet.y - this.position.y) < 0.48 &&
      this.clearStep(this.sim.feet)
    )
  }
  private hint(message: string) {
    this.message = message
    this.hintTime = 1.8
  }
  private clearStep(point: Vector3) {
    this.origin.copy(this.position).addScaledVector(up, 0.91)
    this.target.copy(point).addScaledVector(up, 0.91)
    if (this.sim.structures.occluded(this.origin, this.target)) return false
    this.delta.subVectors(point, this.position)
    return !this.sim.world.castShape(
      this.origin,
      identity,
      this.delta,
      person,
      0.015,
      1,
      true,
      RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC,
      undefined,
      undefined,
      undefined,
      this.clearOfSelf,
    )
  }
  private mount() {
    this.parked.setEnabled(false)
    this.standing.copy(this.sim.feet)
    const dx = this.standing.x - this.position.x,
      dz = this.standing.z - this.position.z
    this.side = dx * Math.cos(this.yaw) + dz * Math.sin(this.yaw) >= 0 ? 1 : -1
    const difference = this.sim.facing + this.yaw
    this.standAngle = -this.yaw + Math.atan2(Math.sin(difference), Math.cos(difference))
    this.mode = 'mounting'
    this.message = ''
  }
  private dismount() {
    const c = Math.cos(this.yaw),
      s = Math.sin(this.yaw)
    // Prefer the mounting side, then try the other side and staggered exits.
    for (const offset of [0, 0.48, -0.48]) {
      for (const side of [this.side, -this.side]) {
        const x = this.position.x + side * 0.91 * c - offset * s,
          z = this.position.z + side * 0.91 * s + offset * c
        const y = height(x, z) + 0.022
        if (Math.abs(y - this.position.y) > 0.39 || this.wet(x, z, y)) continue
        this.standing.set(x, y, z)
        if (!this.clearStep(this.standing)) continue
        this.side = side
        this.standAngle = -this.yaw
        this.mode = 'dismounting'
        this.message = ''
        return
      }
    }
    this.mode = 'riding'
    this.hint('No room to step off. Roll to a clearer spot.')
  }
  private transition() {
    const gettingOn = this.mode === 'mounting'
    this.progress = approach(this.progress, gettingOn ? 1 : 0, step / 0.78)
    const blend = this.blend
    this.rider.lerpVectors(this.standing, this.position, blend)
    const angle = MathUtils.lerp(
      this.standAngle,
      -this.yaw,
      MathUtils.smoothstep(this.progress, 0, 0.64),
    )
    if (!gettingOn && this.progress === 0) this.park()
    else if (gettingOn && this.progress === 1) this.mode = 'riding'
    this.sim.followVehicle(this.rider, angle)
  }
  private wet(x: number, z: number, y: number) {
    return y < waterLevel + 0.09 && (openWater(x, z) || pond(x, z) < 1.1)
  }
  private drive(turn: number, throttle: number, fast: boolean, brake: boolean) {
    // Bicycle steering model. Steering travel falls at speed, and reversing
    // inverts angular velocity. Distances and speeds are metres and m/s.
    const stop = brake || this.mode === 'stopping'
    const speed = Math.abs(this.speed)
    const steerLimit = Math.min(0.59, 1.97 / (speed + 0.65))
    const response = turn === 0 ? 11 : MathUtils.lerp(8.8, 6, MathUtils.smoothstep(speed, 3, 10))
    this.steer = MathUtils.damp(this.steer, turn * steerLimit, response, step)
    if (stop || (throttle < 0 && this.speed > 0)) {
      this.speed = approach(this.speed, 0, step * (stop ? 10 : 7))
      this.reverseDelay = 0.32
    } else if (throttle > 0) {
      const max = (fast ? 12 : 8.65) - Math.max(0, this.pitch) * 5.4
      this.speed = approach(this.speed, max, step * (4.45 - 3.6 * this.pitch))
      this.reverseDelay = 0.32
    } else if (throttle < 0) {
      this.reverseDelay -= step
      if (this.reverseDelay <= 0) this.speed = approach(this.speed, -1.95, step * 2.85)
    } else {
      // Freewheel downhill. Rolling resistance and air drag slow both directions.
      // A stopped bicycle stays put until the player pedals again.
      const direction = Math.sign(this.speed)
      const drag = 0.86 + 0.021 * speed * speed
      const acceleration = -Math.sin(this.pitch) * 6.3 * direction - drag
      this.speed = direction * MathUtils.clamp(speed + step * acceleration, 0, direction < 0 ? 1.95 : 12)
    }
    const travel = this.speed * step
    const rate = (this.speed * Math.tan(this.steer)) / (axle * 2)
    const yaw = this.yaw + rate * step
    const s = Math.sin(yaw),
      c = Math.cos(yaw)
    const x = this.position.x + s * travel,
      z = this.position.z - c * travel
    const front = height(x + s * axle, z - c * axle),
      rear = height(x - s * axle, z + c * axle)
    const pitch = Math.atan2(front - rear, 2 * axle)
    const y = (front + rear) * 0.5
    this.target.set(x, y, z)
    const water =
      this.wet(x + s * axle, z - c * axle, front) || this.wet(x - s * axle, z + c * axle, rear)
    const steep = Math.abs(pitch) > 0.7 || Math.abs(y - this.position.y) > 0.26
    if (travel !== 0 && (water || steep || this.blocked(yaw))) {
      this.speed = 0
      if (water) this.hint('Water ahead · Use the bridge')
      else if (steep) this.hint('Steep ground · Back up or dismount')
    } else if (travel !== 0) {
      this.yaw = yaw
      this.position.copy(this.target)
      this.pitch = pitch
      const distance = travel / Math.cos(pitch)
      this.wheel += distance / wheelRadius
      if (throttle !== 0 && !stop && Math.sign(throttle) === Math.sign(travel))
        this.crank += distance / (wheelRadius * 2.44)
    }
    this.lean = MathUtils.damp(
      this.lean,
      MathUtils.clamp(-this.speed * rate * 0.044, -0.36, 0.36),
      9,
      step,
    )
    this.sim.followVehicle(this.position, -this.yaw)
    if (this.mode === 'stopping' && this.speed === 0) {
      this.steer = this.lean = 0
      this.dismount()
    }
  }
  private blocked(yaw: number) {
    // Sweep the whole wheelbase and handlebar width, including when backing up.
    // The two contact samples above handle the ground and deck separately.
    this.rotation.setFromAxisAngle(up, -yaw)
    this.delta.subVectors(this.target, this.position)
    this.origin.copy(this.position).addScaledVector(up, 1.01)
    const world = this.sim.world
    const flags = RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC
    if (
      world.castShape(
        this.origin,
        this.rotation,
        this.delta,
        envelope,
        0.008,
        1,
        true,
        flags,
        undefined,
        undefined,
        undefined,
        this.clearOfSelf,
      )
    )
      return true
    this.origin.add(this.delta)
    return (
      world.intersectionWithShape(
        this.origin,
        this.rotation,
        envelope,
        flags,
        undefined,
        undefined,
        undefined,
        this.clearOfSelf,
      ) != null
    )
  }
  tick(
    right: number,
    forward: number,
    cameraYaw: number,
    fast: boolean,
    jumpOrBrake: boolean,
    interact: boolean,
  ) {
    this.hintTime -= step
    if (this.hintTime <= 0) this.message = ''
    if (this.mode === 'parked') {
      if (interact && this.canMount) this.mount()
      else {
        if (interact)
          this.hint(
            !this.owned
              ? 'Bicycle available at the spice market · ₹650'
              : this.distance > 2
                ? 'Move closer to the bicycle'
                : 'Stand beside the bicycle',
          )
        this.sim.tick(right, forward, cameraYaw, fast, jumpOrBrake)
        return
      }
    } else if (interact && this.mode === 'riding') this.mode = 'stopping'
    if (this.mode === 'mounting' || this.mode === 'dismounting') this.transition()
    else this.drive(right, forward, fast, jumpOrBrake)
  }
}
