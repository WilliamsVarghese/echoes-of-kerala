import { Vector3, MathUtils, PerspectiveCamera } from 'three'
import type { Simulation } from '../physics/Simulation.ts'
import type { Bicycle } from '../vehicles/Bicycle.ts'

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
  private arm = this.zoom
  private lookTime = 0
  private cycling = 0
  private centering = false

  recenter() {
    this.centering = true
    this.lookTime = 0
  }

  reset(yaw: number) {
    this.yaw = yaw
    this.pitch = 0.155
    this.distance = this.arm = this.zoom = 5.15
    this.lookTime = this.cycling = 0
    this.initialized = this.centering = false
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

  update(sim: Simulation, feet: Vector3, dt: number, bike?: Bicycle) {
    this.lookTime = Math.max(0, this.lookTime - dt)
    this.cycling = MathUtils.damp(this.cycling, bike?.blend ?? 0, 9, dt)
    if (this.centering) {
      const target = bike && bike.mode !== 'parked' ? bike.yaw : -sim.facing
      const delta = Math.atan2(Math.sin(target - this.yaw), Math.cos(target - this.yaw))
      this.yaw += delta * (1 - Math.exp(-dt * 10))
      this.pitch = MathUtils.damp(this.pitch, 0.155, 10, dt)
      if (Math.abs(delta) < 0.002 && Math.abs(this.pitch - 0.155) < 0.002) this.centering = false
    } else if (
      bike &&
      this.lookTime === 0 &&
      (bike.mode === 'mounting' || Math.abs(bike.speed) > 0.15)
    ) {
      const delta = bike.yaw - this.yaw
      this.yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 7))
    }
    const aim = feet.y + 1.52 + this.cycling * 0.18
    if (!this.initialized) {
      this.pivot.y = aim
      this.initialized = true
    }
    this.pivot.set(feet.x, MathUtils.damp(this.pivot.y, aim, 17, dt), feet.z)
    const cos = Math.cos(this.pitch)
    this.offset.set(-Math.sin(this.yaw) * cos, Math.sin(this.pitch), Math.cos(this.yaw) * cos)
    this.arm = MathUtils.damp(this.arm, this.zoom + this.cycling * 1.05, 15, dt)
    const limit = sim.cameraLimit(this.pivot, this.offset, this.arm)
    this.distance = Math.min(limit, MathUtils.damp(this.distance, limit, 10, dt))
    this.camera.position.copy(this.pivot).addScaledVector(this.offset, this.distance)
    this.camera.lookAt(this.pivot)
    return MathUtils.smoothstep(this.distance, 0.42, 1.17)
  }
}
