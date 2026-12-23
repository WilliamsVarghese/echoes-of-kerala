import { MathUtils } from 'three'

// Distances are metres. Keep the same flat-foot travel at either speed.
// The extra length of a running step is covered during flight.
export const walkCycle = 1.81
export const runCycle = 3.25
export const flat = 0.69
const pushOff = walkCycle / 2
const toe = 0.185
const ankle = 0.077

export class FootPath {
  y = ankle
  z = 0
  pitch = 0

  sample(phase: number, cycle: number, run: number, sinceContact: number) {
    // Blending into a longer stride must not drag the supporting shoe.
    // Rejoin the cyclic path as the weight transfers to the other leg.
    const nominal = phase * cycle
    const distance = MathUtils.lerp(
      sinceContact,
      nominal,
      MathUtils.smoothstep(nominal, flat, cycle / 2),
    )
    const swing = MathUtils.clamp((distance - pushOff) / (cycle - pushOff), 0, 1)
    const roll = MathUtils.smoothstep(distance, flat, pushOff)
    // Rotate about the toe until it leaves the ground. Recover the heel
    // earlier when sprinting and raise the toe just before touchdown.
    const recovery = MathUtils.smoothstep(swing, 0.08, 0.72)
    const heel = MathUtils.smoothstep(swing, 0.64, 0.85) * (1 - MathUtils.smoothstep(swing, 0.85, 1))
    this.pitch = -roll * (1 - recovery) + 0.16 * heel
    const arc = Math.sin(Math.PI * swing) ** 2
    const lift = arc * (0.06 + 0.22 * run) * (1.55 - 1.1 * swing)
    this.y =
      ankle * Math.cos(this.pitch) -
      toe * Math.sin(Math.min(0, this.pitch)) +
      0.082 * Math.sin(Math.max(0, this.pitch)) +
      lift
    // Smoothly draw the foot under the knee. Match the ground velocity
    // at both ends of the swing so the shoe doesn't snap at contact.
    const sweep = MathUtils.smoothstep(swing, 0, 1)
    const follow = (cycle - pushOff) * (swing * (1 - swing) ** 9 - (1 - swing) * swing ** 18)
    const pivot = toe * (Math.cos(roll) - 1) - ankle * Math.sin(roll)
    this.z = (Math.min(distance, pushOff) + pivot) * (1 - sweep) - flat / 2 + follow
  }
}
