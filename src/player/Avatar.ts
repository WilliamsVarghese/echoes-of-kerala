import { fabric } from './skin.ts'
import * as T from 'three'
import { modelLoader } from '../assets/models.ts'
import { createArjun } from './arjunRig.ts'
import { flat, FootPath, runCycle, walkCycle } from './gait.ts'
import { Footing, type FootingSurface } from './footing.ts'
import { fitExplorer, restPitch } from './fitExplorer.ts'
import {
  axle,
  barY,
  barZ,
  Bicycle,
  crankLength,
  crankY,
  crankZ,
  gripWidth,
  saddleY,
  saddleZ,
  sweep,
} from '../vehicles/Bicycle.ts'

const down = new T.Vector3(0, -1, 0)
const target = new T.Vector3(),
  pole = new T.Vector3(),
  direction = new T.Vector3()
const upper = new T.Quaternion(),
  lower = new T.Quaternion(),
  inverse = new T.Quaternion()
const clamp = T.MathUtils.clamp
type RidingPose = Pick<Bicycle, 'blend' | 'lean' | 'pitch' | 'speed' | 'steer' | 'crank' | 'side'>

// Analytic two-link IK in the joint parent's coordinates. The knee bends forward,
// the elbow back. Blend out into the sampled GLB pose as Arjun steps off.
function reach(
  first: T.Object3D,
  second: T.Object3D,
  length: number,
  end: number,
  weight: number,
  foot?: T.Object3D,
) {
  direction.subVectors(target, first.position)
  const d = clamp(direction.length(), Math.abs(length - end) + 0.001, length + end - 0.0001)
  direction.normalize()
  const u = (length * length + d * d - end * end) / (2 * d)
  const h = Math.sqrt(Math.max(0, length * length - u * u))
  pole
    .addScaledVector(direction, -pole.dot(direction))
    .normalize()
    .multiplyScalar(h)
    .addScaledVector(direction, u)
  direction.multiplyScalar(d).sub(pole)
  upper.setFromUnitVectors(down, pole.normalize())
  lower.setFromUnitVectors(down, direction.normalize())
  first.quaternion.slerp(upper, weight)
  second.quaternion.slerp(inverse.copy(upper).invert().multiply(lower), weight)
  if (foot) foot.quaternion.slerp(lower.invert(), weight)
}

export class Avatar {
  readonly root = new T.Group()
  ground?: FootingSurface
  private drop = 0
  private strideScale = 1
  private readonly groundNormal = new T.Vector3()
  private readonly mixer = new T.AnimationMixer(this.root)
  private hips: T.Object3D
  private body: T.Object3D
  private head: T.Object3D
  private neutralPitch = 0
  private neckZ: number
  private limbs: {
    s: number
    support: Footing
    hip: T.Object3D
    knee: T.Object3D
    foot: T.Object3D
    arm: T.Object3D
    elbow: T.Object3D
  }[] = []
  private materials = new Map<T.Material, { opacity: number; transparent: boolean }>()
  private grip?: { weights: number[]; index: number }
  private actions: Record<string, T.AnimationAction> = {}
  private stride = 0
  private sinceContact = 0
  private readonly path = new FootPath()
  private running = 0
  footstep = false
  private gesture = 0
  private reachTime = 0
  inspect() {
    this.reachTime = 0.72
  }
  private moving = 0
  private heading?: number
  private turn = 0
  private air = 0
  private elapsed = 0
  private landing = 0
  private wasGrounded = true
  private originals = new Map<T.Object3D, T.Quaternion>()

  static async load() {
    try {
      return new Avatar(await modelLoader().loadAsync('/assets/characters/arjun.glb'))
    } catch (error) {
      console.warn('Unable to load Arjun GLB. Using the source rig.', error)
      return new Avatar()
    }
  }
  constructor(asset: { scene: T.Group; animations: T.AnimationClip[] } = createArjun()) {
    this.root.add(asset.scene)
    const node = (name: string) => {
      const n = asset.scene.getObjectByName(name)
      if (!n) throw Error('Missing joint ' + name)
      return n
    }
    this.hips = node('pelvis')
    this.body = node('spine')
    this.head = node('head')
    this.neckZ = this.head.position.z
    for (const s of [-1, 1]) {
      const id = s === 1 ? 'L' : 'R'
      const joints = {
        hip: node('hip' + id),
        knee: node('knee' + id),
        foot: node('foot' + id),
        arm: node('arm' + id),
        elbow: node('elbow' + id),
      }
      this.limbs.push({ s, support: new Footing(), ...joints })
      for (const part of Object.values(joints)) this.originals.set(part, part.quaternion.clone())
    }
    asset.scene.traverse((obj) => {
      if (obj instanceof T.Mesh) {
        const index = obj.morphTargetDictionary?.Grip
        if (obj.name === 'ArjunArms' && index !== undefined && obj.morphTargetInfluences) {
          this.grip = { weights: obj.morphTargetInfluences, index }
        }
        if (obj instanceof T.SkinnedMesh && fitExplorer(obj)) {
          this.neutralPitch = restPitch
          // The profile in the footage carries the jaw forward of the
          // collar. Pose the existing joint, keeping its bind matrix intact.
          this.neckZ -= 0.016
        }
        fabric(obj)
        for (const material of Array.isArray(obj.material) ? obj.material : [obj.material]) {
          this.materials.set(material, { opacity: material.opacity, transparent: material.transparent })
        }
      }
    })
    for (const name of ['Idle', 'Walk', 'Run', 'Jump']) {
      const clip = T.AnimationClip.findByName(asset.animations, name)
      if (!clip) throw Error('Missing clip ' + name)
      this.actions[name] = this.mixer.clipAction(clip).play()
    }
    this.restHead()
  }

  restHead() {
    if (this.grip) this.grip.weights[this.grip.index] = 0
    this.head.position.z = this.neckZ
    this.head.rotation.set(this.neutralPitch, 0, 0)
  }

  update(
    pos: T.Vector3,
    angle: number,
    speed: number,
    grounded: boolean,
    dt: number,
    visibility: number,
    bike?: RidingPose,
    speaking = false,
    distance = speed * dt,
  ) {
    this.elapsed += dt
    const seat = bike?.blend ?? 0
    if (this.grip) this.grip.weights[this.grip.index] = T.MathUtils.smoothstep(seat, 0.22, 0.82)
    const swing = Math.sin(seat * Math.PI)
    if (grounded && !this.wasGrounded) this.landing = 1
    this.wasGrounded = grounded
    this.landing = Math.max(0, this.landing - dt * 4.3)
    this.air = T.MathUtils.damp(this.air, grounded ? 0 : 1, 20, dt)
    const pace = T.MathUtils.smoothstep(speed, 0.12, 2.85)
    this.moving = T.MathUtils.damp(this.moving, pace, pace > this.moving ? 22 : 14, dt)
    const sprint = T.MathUtils.smoothstep(speed, 3.25, 6)
    this.running = this.heading === undefined ? sprint : T.MathUtils.damp(this.running, sprint, 12, dt)
    const running = this.running
    const cycleLength = T.MathUtils.lerp(walkCycle, runCycle, running)
    // Use the interpolated travel after collisions. Ignore respawns,
    // time spent jumping and the moving saddle.
    const stepping = grounded && !seat && speed > 0.12 && distance <= 7 * dt + 0.01
    // A stride covers less horizontal distance along an incline. Project
    // both its clock and ankle path, leaving side slopes at full length.
    let scale = 1
    const n = this.groundNormal
    if (stepping && this.ground?.footSurface(pos.x, pos.y, pos.z, n) !== undefined) {
      scale = n.y / Math.hypot(n.y, Math.sin(angle) * n.x + Math.cos(angle) * n.z)
    }
    this.strideScale = T.MathUtils.damp(this.strideScale, scale, 22, dt)
    const travel = stepping ? distance / this.strideScale : 0
    const next = this.stride + travel / cycleLength
    const contact = Math.floor(2 * next) !== Math.floor(2 * this.stride)
    this.footstep = this.moving > 0.25 && contact
    if (contact) this.sinceContact = (next % 0.5) * cycleLength
    else this.sinceContact += travel
    this.stride = next % 1
    const gait = this.moving * (1 - this.air)
    const { Idle, Walk, Run, Jump } = this.actions
    // The opposite hand passes the hip when the planted ankle does.
    Walk.time = Run.time = (this.stride + 0.25 - flat / (2 * cycleLength)) % 1
    Walk.weight = gait * (1 - running)
    Run.weight = gait * running
    Idle.time = (this.elapsed * 0.33) % 1
    Idle.weight = (1 - this.moving) * (1 - this.air)
    Jump.weight = this.air
    // Restore the mixer output before applying overrides. It may reuse an
    // unchanged action sample at rest or when the crank is freewheeling.
    for (const [part, q] of this.originals) part.quaternion.copy(q)
    this.mixer.update(0)
    for (const [part, q] of this.originals) q.copy(part.quaternion)
    this.root.position.copy(pos)
    this.root.rotation.set((bike?.pitch ?? 0) * seat, angle, (bike?.lean ?? 0) * seat, 'YXZ')
    const delta = angle - (this.heading ?? angle)
    this.heading = angle
    const rate = dt > 0 ? Math.atan2(Math.sin(delta), Math.cos(delta)) / dt : 0
    const walking = gait * (1 - seat)
    this.turn = T.MathUtils.damp(this.turn, clamp(rate, -4, 4) * walking, 8, dt)
    const phase = Walk.time * Math.PI * 2
    const beat = this.stride * Math.PI * 4
    // Walking vaults over a planted foot. Running compresses on impact
    // and rebounds into flight before the opposite foot comes down.
    const bob =
      gait *
        T.MathUtils.lerp(
          -0.072 - 0.041 * Math.cos(beat + 0.52),
          -0.104 - 0.034 * Math.cos(beat - 0.94),
          running,
        ) -
      0.073 * Math.sin(this.landing * Math.PI)
    this.hips.position.set(
      (0.026 - 0.013 * running) * Math.sin(phase) * walking,
      T.MathUtils.lerp(bob, saddleY + 0.078 - 0.89, seat) + swing * 0.079,
      saddleZ * seat,
    )
    // Reach forward with the shoulders as the far grip swings away in tight turns.
    const lean =
      0.53 +
      0.058 * clamp(Math.abs(bike?.speed ?? 0) / 11, 0, 1) +
      0.095 * T.MathUtils.smoothstep(Math.abs(bike?.steer ?? 0), 0.24, 0.59)
    this.body.rotation.set(
      T.MathUtils.lerp(
        -(0.063 + 0.145 * running) * gait + 0.013 * Math.sin(this.elapsed * 2.3),
        -lean,
        seat,
      ) -
        0.14 * swing -
        0.073 * Math.sin(this.landing * Math.PI) * (1 - seat),
      -(0.082 + 0.056 * running) * walking * Math.cos(phase),
      -0.029 * walking * Math.sin(phase) + 0.032 * this.turn * (1 - seat),
      'YXZ',
    )
    this.head.rotation.set(
      this.neutralPitch * Idle.weight * (1 - seat) +
        (0.042 + 0.11 * running) * walking +
        0.014 * Math.cos(this.elapsed * 2.3) +
        lean * 0.86 * seat,
      0.093 * Math.sin(this.elapsed * 1.17) * Idle.weight * (1 - seat) -
        0.75 * this.body.rotation.y -
        0.53 * (bike?.steer ?? 0) * seat +
        0.053 * this.turn * (1 - seat),
      -0.48 * (bike?.lean ?? 0) * seat - 0.019 * this.turn * (1 - seat),
    )
    this.gesture = T.MathUtils.damp(this.gesture, speaking ? 1 : 0, 6, dt)
    // Linear stance travel follows distance covered. Ease the toe through
    // the swing, retaining the glTF gait when jumping or mounting.
    if (walking > 0.004 && !seat) {
      for (const { s, hip, knee, foot } of this.limbs) {
        const t = (this.stride + (s < 0 ? 0.5 : 0)) % 1
        this.path.sample(t, cycleLength, running, this.sinceContact)
        target.set(
          hip.position.x - this.hips.position.x,
          this.path.y - this.hips.position.y,
          this.path.z * this.strideScale,
        )
        pole.set(0.094 * s, 0, -1)
        reach(hip, knee, 0.413, 0.397, walking, foot)
        foot.rotateX(this.path.pitch * walking)
      }
    }
    if (this.ground && grounded && !seat) {
      this.plantFeet(this.ground, pos, angle, dt)
    } else if (this.ground) {
      this.drop = 0
      for (const limb of this.limbs) limb.support.reset()
    }
    if (this.reachTime > 0) {
      this.reachTime = Math.max(0, this.reachTime - dt)
      const weight = Math.sin((Math.PI * this.reachTime) / 0.72) ** 2 * (1 - seat)
      const hand = this.limbs[0]
      this.head.rotation.x -= 0.21 * weight
      hand.arm.rotation.x += 0.91 * weight
      hand.elbow.rotation.x += 0.54 * weight
    }
    if (this.gesture > 0.001 && !seat) {
      this.head.rotation.x += 0.065 * this.gesture * Math.sin(this.elapsed * 4)
      const hand = this.limbs[0]
      hand.arm.rotation.x += 0.22 * this.gesture
      hand.elbow.rotation.x += (0.52 + 0.19 * Math.sin(this.elapsed * 3.1)) * this.gesture
    }
    if (bike && seat > 0) this.ride(bike, seat, swing)
    this.root.visible = visibility > 0.03
    for (const [m, source] of this.materials) {
      const transparent = source.transparent || visibility < 1
      if (m.transparent !== transparent) {
        m.transparent = transparent
        m.needsUpdate = true
      }
      m.opacity = source.opacity * visibility
    }
  }
  private plantFeet(ground: FootingSurface, pos: T.Vector3, angle: number, dt: number) {
    const sin = Math.sin(angle),
      cos = Math.cos(angle)
    const pelvis = this.hips.position
    let drop = 0
    for (const { support, hip, knee, foot } of this.limbs) {
      drop = Math.max(
        drop,
        support.place(ground, pos, sin, cos, pelvis, hip, knee, foot, this.moving, dt),
      )
    }
    // Give the downhill leg room to extend without stretching the skeleton.
    this.drop = Math.max(drop, T.MathUtils.damp(this.drop, drop, 8, dt))
    const weight = 1 - this.air
    pelvis.y -= this.drop * weight
    for (const { s, hip, knee, foot, support } of this.limbs) {
      target.subVectors(support.ankle, pelvis)
      pole.set(0.094 * s, 0, -1)
      reach(hip, knee, 0.413, 0.397, weight)
      inverse.copy(hip.quaternion).multiply(knee.quaternion).invert().multiply(support.rotation)
      foot.quaternion.slerp(inverse, weight)
    }
  }

  // Pose over the idle clip. Sit up first, swing both legs over the edge,
  // then plant the feet and straighten into the normal walking pose.
  wake(progress: number) {
    const smooth = T.MathUtils.smoothstep
    const sit = smooth(progress, 0.02, 0.48)
    const swivel = smooth(progress, 0.28, 0.69)
    const stand = smooth(progress, 0.65, 0.97)
    const lean = Math.sin(stand * Math.PI)
    this.body.rotation.x = 1.52 * (1 - sit) - 0.19 * sit * (1 - stand) - 0.48 * lean
    this.head.rotation.x = -0.19 * (1 - stand) - 0.14 * lean
    for (const { s, hip, knee, foot, arm, elbow } of this.limbs) {
      hip.rotation.x = (Math.PI / 2 - 0.31 * swivel) * (1 - stand)
      knee.rotation.x = -1.31 * swivel * (1 - stand)
      foot.rotation.x = 0.12 * swivel * (1 - stand)
      arm.rotation.x = (-0.09 + 0.54 * sit) * (1 - stand)
      arm.rotation.z = s * 0.09 * (1 - stand)
      elbow.rotation.x = (0.22 + 0.14 * sit) * (1 - stand)
    }
  }
  private ride(bike: RidingPose, seat: number, swing: number) {
    for (const { s, hip, knee, foot, arm, elbow } of this.limbs) {
      // Keep the sole over the pedal through the full crank revolution.
      target
        .set(
          s * 0.157,
          crankY + s * crankLength * Math.cos(bike.crank) + 0.09,
          crankZ - s * crankLength * Math.sin(bike.crank) + 0.052,
        )
        .sub(this.hips.position)
      const over = s !== bike.side
      if (over) {
        target.x += s * swing * 0.36
        target.y += swing * 0.46
        target.z += swing * 0.58
      }
      pole.set(s * 0.15, 0, -1)
      reach(hip, knee, 0.413, 0.397, Math.min(1, seat + (over ? 0.41 : 0.14) * swing), foot)
      const c = Math.cos(bike.steer),
        a = Math.sin(bike.steer),
        reachZ = barZ + axle + sweep
      target.set(s * gripWidth * c - reachZ * a, barY, -axle + reachZ * c + s * gripWidth * a)
      target
        .sub(this.hips.position)
        .sub(this.body.position)
        .applyQuaternion(inverse.copy(this.body.quaternion).invert())
      pole.set(s * 0.66, -0.54, 1)
      reach(arm, elbow, 0.309, 0.296, Math.min(1, seat + 0.5 * swing))
    }
  }
}
