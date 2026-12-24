import { Bone, Euler, Group, MathUtils, Quaternion, SkinnedMesh, Sphere, Vector3 } from 'three'
import type { Walker } from './VillageLife.ts'

// Imported characters use their bind poses and village motion instead of showcase clips.
// Apply motion in anatomical axes, accounting for each joint's parent.
export function meeraView(w: Walker, model: Group) {
  return importedView(w, model, 1.65 / 1.4435, true)
}

export function importedView(w: Walker, model: Group, scale: number, meera = false) {
  const joints = new Map<string, Bone>()
  model.traverse((part) => {
    if (part instanceof Bone)
      joints.set(part.name.replace(/^mixamorig:?/, '').replace(/_\d+$/, ''), part)
  })
  const bone = (name: string) => {
    const b = joints.get(name)
    if (!b) throw Error('Missing ' + w.person.name + ' joint ' + name)
    return b
  }
  const angles = new Euler(),
    delta = new Quaternion()
  function control(b: Bone) {
    const rest = b.quaternion.clone()
    const parent = b.parent!.getWorldQuaternion(new Quaternion())
    const inverse = parent.clone().invert()
    return (pitch: number, yaw = 0, roll = 0) => {
      delta.setFromEuler(angles.set(pitch, yaw, roll))
      b.quaternion.copy(inverse).multiply(delta).multiply(parent).multiply(rest)
    }
  }
  function lower(b: Bone, end: Bone, direction: Vector3) {
    const base = end.position.clone().applyQuaternion(b.quaternion).normalize()
    const local = direction
      .normalize()
      .applyQuaternion(b.parent!.getWorldQuaternion(new Quaternion()).invert())
    b.quaternion.premultiply(new Quaternion().setFromUnitVectors(base, local))
  }
  const hips = bone('Hips'),
    base = hips.position.y
  const torso = control(bone('Spine2')),
    head = control(bone('Head'))
  const skirt = w.person.name === 'Leela'
  const sari = w.person.name === 'Suma'
  const elder = w.person.name === 'Madhavan'
  const carrying = skirt || w.person.name === 'Nikhil'
  const sides = [1, -1].map((s) => {
    const side = s === 1 ? 'Left' : 'Right'
    const arm = bone(side + 'Arm')
    const forearm = bone(side + 'ForeArm')
    lower(arm, forearm, new Vector3((skirt ? 0.33 : sari ? 0.36 : meera ? 0.27 : 0.21) * s, -1, -0.04))
    lower(
      forearm,
      bone(side + (sari ? 'ForeArm1' : 'Hand')),
      new Vector3((skirt ? 0.14 : 0.06) * s, -1, 0.24),
    )
    return {
      s,
      arm: control(arm),
      elbow: control(forearm),
      thigh: control(bone(side + 'UpLeg')),
      knee: control(bone(side + 'Leg')),
    }
  })
  const closeDetails: SkinnedMesh[] = []
  model.traverse((part) => {
    // Relax the straight fingers of the exported T-pose.
    if (meera && part instanceof Bone && /Hand(Index|Middle|Ring|Pinky)[23]_/.test(part.name)) {
      part.rotateX(0.24)
    }
    if (!(part instanceof SkinnedMesh)) return
    const detail = /Teeth|Cornea|Eye|material_0|Material\.007/.test(part.material.name)
    if (/Teeth|Eyelash|material_0/.test(part.material.name)) closeDetails.push(part)
    part.castShadow = !detail
    part.receiveShadow = true
    // Bounds in the file describe the bind pose. Cull as one walking actor.
    part.boundingSphere = new Sphere(new Vector3(0, 0.85 / scale, 0), 1.2 / scale)
  })
  const root = new Group()
  root.name = w.person.name
  model.rotation.y = Math.PI
  model.scale.setScalar(scale)
  root.add(model)
  let pace = 0,
    gesture = 0
  function render(eye: Vector3, alpha: number, t: number, dt: number, talking: boolean) {
    const distanceSq = eye.distanceToSquared(w.position)
    root.visible = distanceSq < 42 ** 2
    if (!root.visible) return
    for (const part of closeDetails) part.visible = distanceSq < 12 ** 2
    root.position.lerpVectors(w.previous, w.position, alpha)
    root.rotation.y = w.yaw
    pace = MathUtils.damp(pace, talking ? 0 : Math.min(1, w.speed / w.person.pace), 13, dt)
    gesture = MathUtils.damp(gesture, talking ? 1 : 0, 6, dt)
    const phase = w.stride * 1.32
    const breath = Math.sin(t * 2.12)
    hips.position.y = base + (pace * (0.007 - 0.008 * Math.cos(2 * phase))) / (meera || sari ? 1 : scale)
    torso(
      0.009 * breath + 0.018 * pace + (elder ? 0.045 : 0),
      0.056 * pace * Math.cos(phase),
      0.017 * Math.sin(phase) * pace + 0.012 * breath,
    )
    head(
      0.018 * breath + 0.065 * gesture * Math.sin(4 * t),
      0.13 * (1 - gesture) * (1 - pace) * Math.sin(0.94 * t),
      0.026 * Math.sin(1.2 * t),
    )
    for (const { s, arm, elbow, thigh, knee } of sides) {
      // Move the stance leg back at walking speed while the other leg swings.
      const swing = s * Math.sin(phase)
      const stride = (s * Math.cos(phase) < 0 ? (Math.asin(swing) * 2) / Math.PI : swing) * pace
      const lift = Math.max(0, s * Math.cos(phase)) * pace
      // The sari hem is weighted across both legs. Use short, low steps.
      thigh(-0.283 * stride - 0.14 * lift)
      knee(0.28 * lift)
      if (carrying && s === 1) {
        arm(-0.22, 0, -0.1)
        elbow(skirt ? -0.84 : -0.77, 0, -0.53)
        continue
      }
      const offer = s === -1 ? gesture : 0
      arm(0.2 * stride - 0.21 * offer + 0.018 * breath, 0, s * (0.028 * pace + 0.085 * offer))
      elbow(-0.08 * pace - offer * (0.83 + 0.16 * Math.sin(4.3 * t)), s * offer * 0.26)
    }
  }
  return { root, render }
}
