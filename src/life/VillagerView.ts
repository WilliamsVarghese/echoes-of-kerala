import { importedView, meeraView } from './MeeraView.ts'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { meera } from './residents.ts'
import { dressNeighbour } from '../render/villageColours.ts'
import { bindActor, fabric } from '../player/skin.ts'
import { modelLoader } from '../assets/models.ts'
import type { Resident } from './residents.ts'
import { Mesh, Bone } from 'three'
import { Group, MathUtils, type Vector3 } from 'three'
import { joint } from '../player/joint.ts'
import type { Walker } from './VillageLife.ts'

function fillBasket(chest: ReturnType<typeof joint>, flowers: boolean, leaves: boolean) {
  for (let i = 0; i < 6; i++) {
    const r = 0.116 + i * 0.013
    chest.piece(i % 2 ? 0xb4672e : 0xd89041, -0.146, 0.075 + i * 0.026, -0.292, r, 0.034, r * 0.8, true)
  }
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4,
      r = 0.032 * Math.sqrt(i)
    const tint = flowers
      ? i % 3
        ? 0xffefca
        : 0xff9424
      : leaves
        ? i % 3
          ? 0x72a53f
          : 0x487830
        : 0x993b1f
    chest.piece(
      tint,
      -0.146 + Math.cos(a) * r,
      0.25 - i * 0.002,
      -0.292 + Math.sin(a) * r * 0.8,
      0.046,
      0.037,
      0.039,
      true,
    )
  }
}

export function residentRig(
  w: { person: Resident; index: number },
  detail?: typeof import('../../scripts/portrait.ts').portrait,
) {
  const root = new Group()
  const { shirt, cloth, style, name } = w.person
  const sari = style === 'sari',
    elder = w.index === 0
  const flowers = w.person.role === 'Flower grower'
  const leaves = w.person.role === 'Tea picker'
  const carrying = flowers || leaves || w.person.role === 'Spice merchant'
  const skin = [0xaa623e, 0x874328, 0x714024, 0xaf6b43, 0x9f5732][w.index % 5]
  const hair = elder ? 0xc8c0aa : 0x281b19
  const gold = 0xffc05a
  root.name = name
  const pelvis = new Bone()
  pelvis.name = 'pelvis'
  root.add(pelvis)
  const chest = joint(pelvis, 'chest', 0, 0.86, 0)
  chest.form(
    shirt,
    [-0.04, 0.19, 0.14],
    [0.15, 0.18, 0.14],
    [0.36, 0.21, 0.149],
    [0.485, 0.23, 0.125],
    [0.54, 0.115, 0.077],
  )
  chest.piece(skin, 0, 0.56, 0, 0.063, 0.108, 0.064, true)
  chest.form(cloth, [-0.33, 0.213, 0.166], [-0.11, 0.207, 0.151], [0.07, 0.191, 0.146])
  chest.form(sari ? shirt : gold, [-0.313, 0.215, 0.167], [-0.29, 0.217, 0.17])
  if (sari) {
    for (const s of [-1, 1]) {
      chest.piece(cloth, 0, 0.31, 0.14 * s, 0.178, 0.62, 0.043, false, -0.59)
      chest.piece(gold, 0.068, 0.26, 0.166 * s, 0.019, 0.53, 0.01, false, -0.59)
    }
    chest.piece(cloth, 0.16, 0.51, 0, 0.125, 0.093, 0.295)
  } else {
    for (let i = 0; i < 4; i++)
      chest.piece(0xffe5a2, 0, 0.17 + i * 0.09, -0.148, 0.011, 0.011, 0.01, true)
    // A folded thorthu with a woven stripe.
    chest.piece(elder ? 0xc26933 : 0xffdfae, -0.139, 0.54, 0, 0.117, 0.05, 0.28)
    for (const s of [-1, 1]) {
      chest.piece(elder ? 0xc26933 : 0xffdfae, -0.139, 0.33, s * 0.145, 0.118, 0.42, 0.042)
      chest.piece(shirt, -0.139, 0.157, s * 0.167, 0.116, 0.025, 0.012)
    }
  }
  if (carrying) fillBasket(chest, flowers, leaves)
  chest.finish()
  const head = joint(chest.pivot, 'head', 0, 0.578, 0)
  if (detail) detail.head(head, skin, hair, w.index, sari, elder)
  else {
    const h = head.piece
    head.form(
      skin,
      [-0.019, 0.069, 0.089, -0.051],
      [0.028, 0.109, 0.123, -0.032],
      [0.096, 0.141, 0.154, -0.009],
      [0.163, 0.144, 0.152],
      [0.22, 0.137, 0.147],
      [0.298, 0.101, 0.12],
      [0.32, 0.023, 0.04],
    )
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4
      h(
        hair,
        0.11 * Math.cos(a),
        0.268 + 0.018 * Math.sin(3 * a),
        0.025 + 0.104 * Math.sin(a),
        0.062,
        0.057,
        0.071,
        true,
        a * 0.15,
        0.41,
      )
    }
    h(skin, 0, 0.095, -0.165, 0.023, 0.03, 0.026, true)
    h(0x53251b, 0, 0.039, -0.155, 0.055, 0.012, 0.012)
    h(hair, 0, 0.2, 0.052, 0.164, 0.146, 0.133, true)
    h(hair, 0, 0.263, -0.016, 0.162, 0.092, 0.153, true)
    if (sari) {
      h(hair, 0, 0.138, 0.18, 0.112, 0.108, 0.104, true)
      for (let k = 0; k < 7; k++)
        h(
          0xffebbb,
          0.105 * Math.cos(k * 0.5),
          0.151 + 0.101 * Math.sin(k * 0.5),
          0.19,
          0.03,
          0.029,
          0.026,
          true,
        )
      h(0xae241d, 0, 0.178, -0.16, 0.012, 0.013, 0.009, true)
    } else h(hair, 0, 0.068, -0.162, 0.075, 0.017, 0.016, true)
    if (elder) h(hair, 0, 0.008, -0.093, 0.108, 0.062, 0.085, true)
    for (const s of [-1, 1]) {
      h(skin, s * 0.15, 0.103, 0.004, 0.027, 0.044, 0.026, true)
      h(0xffebca, s * 0.058, 0.119, -0.154, 0.032, 0.018, 0.012, true)
      h(0x271818, s * 0.057, 0.119, -0.165, 0.013, 0.016, 0.008, true)
      h(hair, s * 0.06, 0.151, -0.157, 0.068, 0.012, 0.014, false, s * 0.08)
      if (sari) h(gold, s * 0.151, 0.059, 0, 0.019, 0.027, 0.02, true)
      if (elder) {
        h(0x5a4031, s * 0.083, 0.141, -0.174, 0.151, 0.009, 0.015)
        h(0x5a4031, s * 0.065, 0.092, -0.174, 0.099, 0.007, 0.01)
        for (const x of [0.017, 0.114]) h(0x5a4031, s * x, 0.116, -0.173, 0.008, 0.052, 0.01)
      }
    }
  }
  if (style === 'lungi') {
    // Broad woven palm-leaf hat.
    head.form(
      0xd59d51,
      [0.245, 0.31, 0.31],
      [0.265, 0.309, 0.309],
      [0.397, 0.093, 0.093],
      [0.405, 0.008, 0.008],
    )
    head.form(0x83532a, [0.254, 0.313, 0.313], [0.266, 0.312, 0.312])
  }
  head.finish()
  for (const s of [-1, 1]) {
    const suffix = s === 1 ? 'L' : 'R'
    const arm = joint(chest.pivot, 'arm' + suffix, s * 0.24, 0.458, 0)
    arm.piece(skin, 0, -0.156, 0, 0.06, 0.18, 0.061, true)
    arm.form(shirt, [-0.193, 0.079, 0.079], [-0.026, 0.084, 0.089], [0.04, 0.059, 0.055])
    arm.finish()
    const elbow = joint(arm.pivot, 'elbow' + suffix, 0, -0.303, 0)
    elbow.piece(skin, 0, -0.125, 0, 0.047, 0.163, 0.046, true)
    if (detail) detail.hand(elbow, skin, s)
    else elbow.piece(skin, 0, -0.298, -0.01, 0.048, 0.071, 0.055, true)
    if (sari) elbow.form(gold, [-0.245, 0.049, 0.049], [-0.217, 0.049, 0.049])
    elbow.finish()
    const hip = joint(pelvis, 'hip' + suffix, s * 0.098, 0.813, 0)
    hip.form(cloth, [-0.4, 0.092, 0.109], [-0.25, 0.109, 0.138], [0.015, 0.091, 0.117])
    hip.finish()
    const knee = joint(hip.pivot, 'knee' + suffix, 0, -0.388, 0)
    knee.piece(skin, 0, -0.161, 0, 0.068, 0.212, 0.073, true)
    if (style !== 'lungi') {
      knee.form(cloth, [-0.279, 0.094, 0.122], [-0.02, 0.1, 0.117], [0.066, 0.089, 0.104])
      knee.form(gold, [-0.27, 0.096, 0.123], [-0.244, 0.097, 0.125])
    }
    knee.piece(0x502919, 0, -0.397, -0.049, 0.149, 0.051, 0.264)
    knee.piece(skin, 0, -0.356, -0.049, 0.07, 0.052, 0.131, true)
    knee.piece(0x834b28, 0, -0.342, -0.101, 0.145, 0.064, 0.045)
    knee.finish()
  }
  return bindActor(root)
}

// The two women share textures in one GLB, but each owns an independent skeleton.
let neighbours: ReturnType<ReturnType<typeof modelLoader>['loadAsync']> | undefined
export function neighbourView(w: Walker, source: Group) {
  const man = w.person.name === 'Nikhil'
  const figure = man ? source : source.getObjectByName(w.person.name)
  if (!figure) throw Error('Missing resident ' + w.person.name)
  const model = new Group()
  const actor = clone(figure)
  dressNeighbour(actor, w.person.name)
  figure.updateWorldMatrix(true, false)
  actor.matrix.copy(figure.matrixWorld).decompose(actor.position, actor.quaternion, actor.scale)
  model.add(actor)
  const view = importedView(
    w,
    model,
    man ? 1.74 / 1.824 : w.person.name === 'Leela' ? 1.61 / 5.337 : 1.66 / 5.326,
  )
  if (man || w.person.name === 'Leela') {
    const basket = joint(view.root, 'Basket', -0.035, man ? 1.006 : 0.922, -0.015)
    basket.pivot.scale.setScalar(0.86)
    fillBasket(basket, !man, false)
    basket.finish()
  }
  return view
}

// Only the local dev server may load the private adaptation. Production uses Suma.glb.
const teaSeller = import.meta.env?.DEV
  ? import.meta.glob<{ default: (w: Walker) => Promise<ReturnType<typeof importedView>> }>(
      './suma.local.js',
    )
  : {}
export async function villagerView(w: Walker) {
  if (w.person.name === 'Madhavan' || w.person.name === 'Suma') {
    try {
      if (w.person.name === 'Madhavan')
        return importedView(
          w,
          (await modelLoader().loadAsync('/assets/characters/Elder.glb')).scene,
          1.72 / 1.845,
        )
      if (import.meta.env?.DEV && teaSeller['./suma.local.js'])
        return await (await teaSeller['./suma.local.js']()).default(w)
    } catch (error) {
      console.warn('Using previous village model for ' + w.person.name, error)
    }
  }
  if (w.person === meera)
    return meeraView(w, (await modelLoader().loadAsync('/assets/characters/Meera.glb')).scene)
  if (['Leela', 'Fathima', 'Nikhil'].includes(w.person.name)) {
    try {
      const source =
        w.person.name === 'Nikhil'
          ? modelLoader().loadAsync('/assets/characters/Dhoti.glb')
          : (neighbours ??= modelLoader().loadAsync('/assets/characters/Neighbours.glb'))
      return neighbourView(w, (await source).scene)
    } catch (error) {
      console.warn(
        'Could not load the supplied model for ' + w.person.name + '; using the original villager',
        error,
      )
    }
  }
  const root = new Group(),
    elder = w.index === 0,
    sari = w.person.style === 'sari'
  const carrying = ['Flower grower', 'Tea picker', 'Spice merchant'].includes(w.person.role)
  root.scale.setScalar(elder ? 0.97 : (sari ? 0.885 : 0.94) + (w.index % 3) * 0.034)
  try {
    const glb = await modelLoader().loadAsync('/assets/characters/' + w.person.name + '.glb')
    root.add(glb.scene)
  } catch (e) {
    console.warn('Resident source fallback', e)
    root.add(residentRig(w))
  }
  root.traverse((part) => {
    if (part instanceof Mesh) fabric(part)
  })
  const jointAt = (name: string) => root.getObjectByName(name)!
  const pelvis = jointAt('pelvis'),
    chest = jointAt('chest'),
    head = jointAt('head')
  const limbs = [-1, 1].map((s) => {
    const id = s === 1 ? 'L' : 'R'
    return {
      s,
      arm: jointAt('arm' + id),
      hip: jointAt('hip' + id),
      knee: jointAt('knee' + id),
      elbow: jointAt('elbow' + id),
    }
  })
  let gesture = 0,
    pace = 0
  function render(eye: Vector3, alpha: number, time: number, dt: number, talking: boolean) {
    root.visible = eye.distanceToSquared(w.position) < 68 ** 2
    if (!root.visible) return
    root.position.lerpVectors(w.previous, w.position, alpha)
    root.rotation.y = w.yaw
    pace = MathUtils.damp(pace, Math.min(1, w.speed / w.person.pace), 14, dt)
    const phase = w.stride,
      gait = pace,
      t = time + 2 * w.index
    gesture = MathUtils.damp(gesture, talking ? 1 : 0, 7, dt)
    pelvis.position.y = 0.004 + gait * (0.02 - 0.026 * Math.cos(2 * phase)) + 0.004 * Math.sin(t * 3)
    chest.rotation.set(
      (elder ? -0.07 : 0) - 0.055 * gait,
      0.082 * gait * Math.cos(phase),
      0.022 * gait * Math.sin(phase),
    )
    head.rotation.set(
      0.04 * Math.sin(t * 2.8) + gesture * 0.07 * Math.sin(t * 6),
      0.18 * Math.sin(t * 1.4) * (1 - gait) * (1 - gesture),
      0,
    )
    for (const { s, hip, knee, arm, elbow } of limbs) {
      const swing = s * Math.sin(phase) * gait,
        lift = gait * Math.max(0, s * Math.cos(phase))
      hip.rotation.x = (0.39 * swing) / root.scale.x + 0.31 * lift
      knee.rotation.x = -0.66 * lift
      arm.rotation.z = s * (0.096 + 0.035 * gait)
      const hold = carrying && s < 0
      arm.rotation.x = hold ? 0.51 : -swing * 0.34 + gesture * (s > 0 ? 0.43 : 0.06)
      elbow.rotation.x = hold
        ? 1.53
        : 0.15 + 0.09 * gait + gesture * (s > 0 ? 0.92 + 0.28 * Math.sin(4 * t) : 0.29)
      if (hold) elbow.rotation.y = -0.48
    }
  }
  return { root, render }
}
