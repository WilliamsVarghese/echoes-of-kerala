import { MathUtils, Quaternion, Vector3, type Object3D } from 'three'
import type { Simulation } from '../physics/Simulation.ts'

export type FootingSurface = Pick<Simulation, 'footSurface'>

const up = new Vector3(0, 1, 0)
const identity = new Quaternion()
const probes = [-0.18, -0.045, 0.07]
const normal = new Vector3()
const support = new Vector3()

// Capture the animated ankle before adjusting either leg. The ankle and
// rotation are relative to the player, independent of the pelvis correction.
export class Footing {
  readonly ankle = new Vector3()
  readonly rotation = new Quaternion()
  private readonly slope = new Vector3(0, 1, 0)
  private readonly tilt = new Quaternion()
  private floor?: number

  reset() {
    this.floor = undefined
    this.slope.copy(up)
  }

  place(
    ground: FootingSurface,
    pos: Vector3,
    sin: number,
    cos: number,
    pelvis: Vector3,
    hip: Object3D,
    knee: Object3D,
    foot: Object3D,
    gait: number,
    dt: number,
  ) {
    const p = this.ankle
      .copy(foot.position)
      .applyQuaternion(knee.quaternion)
      .add(knee.position)
      .applyQuaternion(hip.quaternion)
      .add(hip.position)
      .add(pelvis)
    this.rotation.copy(hip.quaternion).multiply(knee.quaternion).multiply(foot.quaternion)
    const x = pos.x + cos * p.x + sin * p.z
    const z = pos.z - sin * p.x + cos * p.z
    let highest = -Infinity
    for (const offset of probes) {
      const y = ground.footSurface(x + sin * offset, pos.y, z + cos * offset, normal)
      if (y === undefined) continue
      // Project each hit plane back under the ankle. Use the upper tread
      // when a shoe straddles a riser, without pitching it across the gap.
      const nz = sin * normal.x + cos * normal.z
      const floor = y + (offset * nz) / normal.y
      if (floor > highest) {
        highest = floor
        support.set(cos * normal.x - sin * normal.z, normal.y, nz)
      }
    }
    if (!Number.isFinite(highest)) {
      this.reset()
      return 0
    }
    // Filter changes in world space so stepping the capsule up doesn't
    // pull both feet along. Allow the swinging shoe to ease onto a tread.
    const prev = this.floor ?? highest
    const fresh = this.floor === undefined || Math.abs(prev - highest) > 0.4
    const lift = Math.max(0, p.y - 0.082)
    this.floor = fresh
      ? highest
      : MathUtils.clamp(MathUtils.damp(prev, highest, 42, dt), highest - lift, highest + lift)
    this.slope.lerp(support, fresh ? 1 : 1 - Math.exp(-32 * dt)).normalize()
    const weight = 1 - MathUtils.smoothstep(p.y, 0.2, 0.43)
    this.tilt.setFromUnitVectors(up, this.slope).slerp(identity, 1 - weight)
    // Remove the idle clip's residual ankle roll, preserving toe-off.
    this.rotation.slerp(identity, 1 - gait).premultiply(this.tilt)
    // Maintain the original sole clearance along the surface normal.
    const offset = this.floor - pos.y + 0.015 + p.y * (1 / this.slope.y - 1)
    p.y += MathUtils.clamp(offset, -0.42, 0.35) * weight
    const dx = p.x - pelvis.x - hip.position.x
    const dz = p.z - pelvis.z - hip.position.z
    const vertical = Math.sqrt(Math.max(0, 0.808 ** 2 - dx * dx - dz * dz))
    return MathUtils.clamp(pelvis.y + hip.position.y - p.y - vertical, 0, 0.36)
  }
}
