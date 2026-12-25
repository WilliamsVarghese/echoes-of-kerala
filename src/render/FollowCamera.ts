import { Vector3, MathUtils, PerspectiveCamera } from 'three'
import type { Simulation } from '../physics/Simulation.ts'
import type { Bicycle } from '../vehicles/Bicycle.ts'
import type { Walker } from '../life/VillageLife.ts'

export class FollowCamera {
  readonly camera = new PerspectiveCamera(54, 1, 0.045, 740)
  private pivot = new Vector3()
  private initialized = false
  private offset = new Vector3()
  yaw = 0
  pitch = 0.155
  sensitivity = 1
  zoom = 5.15
  private distance = this.zoom
  get dialogueFocus() {
    return this.conversationYaw === undefined ? 0 : this.distance
  }
  private arm = this.zoom
  private lookTime = 0
  private cycling = 0
  private slope = 0
  private centering = false
  private conversationYaw?: number
  private focus = new Vector3()
  private talkOffset = new Vector3()

  recenter() {
    this.centering = true
    this.lookTime = 0
  }

  reset(yaw: number) {
    this.yaw = yaw
    this.pitch = 0.155
    this.distance = this.arm = this.zoom = 5.15
    this.lookTime = this.cycling = this.slope = 0
    this.initialized = this.centering = false
    this.conversationYaw = undefined
    this.talkOffset.setScalar(0)
  }

  orbit(x: number, y: number) {
    if (x || y) {
      this.lookTime = 1.35
      this.centering = false
    }
    this.yaw += x * 0.003 * this.sensitivity
    this.pitch = MathUtils.clamp(this.pitch + y * 0.003 * this.sensitivity, -1.12, 1.39)
  }

  scroll(delta: number) {
    this.zoom = MathUtils.clamp(this.zoom * Math.exp(delta * 0.001), 2.1, 9)
  }

  update(sim: Simulation, feet: Vector3, dt: number, bike?: Bicycle, speaker?: Walker) {
    this.lookTime = Math.max(0, this.lookTime - dt)
    this.cycling = MathUtils.damp(this.cycling, bike?.blend ?? 0, 9, dt)
    // Frame both faces from the clearer side of the conversation. Orbit still
    // cancels automatic framing, and the player's usual zoom stays intact.
    this.focus.setScalar(0)
    if (speaker) {
      this.focus.subVectors(speaker.position, feet).multiplyScalar(0.5)
      this.focus.y -= 0.19
      if (this.conversationYaw === undefined) {
        const bearing = Math.atan2(this.focus.x, -this.focus.z)
        const center = feet.clone().add(this.focus)
        center.y += 1.52
        const score = (yaw: number) => {
          this.offset.set(-Math.sin(yaw), 0.12, Math.cos(yaw)).normalize()
          return (
            sim.cameraLimit(center, this.offset, 3.4, speaker.body) + 0.18 * Math.cos(yaw - this.yaw)
          )
        }
        this.conversationYaw =
          score(bearing - 1.1) >= score(bearing + 1.1) ? bearing - 1.1 : bearing + 1.1
        this.recenter()
      }
    } else if (this.conversationYaw !== undefined) {
      this.conversationYaw = undefined
      this.centering = false
    }
    this.talkOffset.lerp(this.focus, 1 - Math.exp(-dt * 9))
    if (this.centering) {
      const target = this.conversationYaw ?? (bike && bike.mode !== 'parked' ? bike.yaw : -sim.facing)
      const delta = Math.atan2(Math.sin(target - this.yaw), Math.cos(target - this.yaw))
      this.yaw += delta * (1 - Math.exp(-dt * 10))
      const pitch = speaker ? 0.055 : 0.155
      this.pitch = MathUtils.damp(this.pitch, pitch, 10, dt)
      if (Math.abs(delta) < 0.002 && Math.abs(this.pitch - pitch) < 0.002) this.centering = false
    } else if (
      bike &&
      this.lookTime === 0 &&
      (bike.mode === 'mounting' || Math.abs(bike.speed) > 0.15)
    ) {
      const delta = bike.yaw + bike.steer * bike.speed * 0.051 - this.yaw
      this.yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 7))
    }
    const aim = feet.y + 1.52 + this.cycling * 0.18 + this.talkOffset.y
    if (!this.initialized) {
      this.pivot.y = aim
      this.initialized = true
    }
    this.pivot.set(
      feet.x + this.talkOffset.x,
      MathUtils.damp(this.pivot.y, aim, 17, dt),
      feet.z + this.talkOffset.z,
    )
    // Follow the road grade without changing the player's orbit settings.
    const grade =
      bike && !this.lookTime && !speaker
        ? -bike.pitch * 0.4 * this.cycling * MathUtils.smoothstep(Math.abs(bike.speed), 0.5, 4)
        : 0
    this.slope = MathUtils.damp(this.slope, MathUtils.clamp(grade, -0.13, 0.19), 5, dt)
    const pitch = MathUtils.clamp(this.pitch + this.slope, -1.12, 1.39)
    const cos = Math.cos(pitch)
    this.offset.set(-Math.sin(this.yaw) * cos, Math.sin(pitch), Math.cos(this.yaw) * cos)
    const targetArm = speaker
      ? Math.max(1.65, Math.min(4.4, this.zoom * 0.4), (this.focus.length() * 2.6) / this.camera.aspect)
      : this.zoom + this.cycling * 1.05
    this.arm = MathUtils.damp(this.arm, targetArm, speaker ? 10 : 15, dt)
    const limit = sim.cameraLimit(this.pivot, this.offset, this.arm, speaker?.body)
    this.distance = Math.min(limit, MathUtils.damp(this.distance, limit, 10, dt))
    this.camera.position.copy(this.pivot).addScaledVector(this.offset, this.distance)
    this.camera.lookAt(this.pivot)
    return MathUtils.smoothstep(this.distance, 0.42, 1.17)
  }
}
