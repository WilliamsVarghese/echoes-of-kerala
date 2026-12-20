import { bindActor } from './skin.ts'
import * as T from 'three'
import { joint } from './joint.ts'
import { randomSource } from '../world/terrain.ts'

const skin = 0xa15b38,
  shirt = 0x1a6667,
  seam = 0x0e4a53,
  pants = 0x25303f
const hair = 0x241b1b,
  leather = 0x573422,
  hide = 0x79432b,
  brass = 0xba8651

export function createArjun(detail?: typeof import('../../scripts/portrait.ts').portrait) {
  const root = new T.Group()
  root.name = 'Arjun'
  const hips = new T.Bone()
  hips.name = 'pelvis'
  root.add(hips)
  const torso = joint(hips, 'spine', 0, 0.89, 0)
  const b = torso.piece
  torso.form(
    pants,
    [-0.09, 0.08, 0.065],
    [-0.04, 0.178, 0.138],
    [0.069, 0.19, 0.136],
    [0.125, 0.168, 0.11],
  )
  torso.form(
    shirt,
    [0.045, 0.19, 0.151],
    [0.076, 0.205, 0.152],
    [0.12, 0.191, 0.146],
    [0.147, 0.197, 0.145],
    [0.18, 0.185, 0.135],
    [0.207, 0.198, 0.144],
    [0.226, 0.192, 0.138],
    [0.305, 0.204, 0.147],
    [0.43, 0.239, 0.149],
    [0.492, 0.242, 0.121],
    [0.554, 0.118, 0.092],
    [0.57, 0.071, 0.072],
  )
  torso.form(seam, [0.045, 0.195, 0.154], [0.066, 0.204, 0.156])
  b(skin, 0, 0.574, 0, 0.077, 0.113, 0.078, true)
  b(seam, 0, 0.541, 0, 0.213, 0.056, 0.211)
  for (const s of [-1, 1]) {
    b(0x246f6b, 0.066 * s, 0.501, -0.112, 0.068, 0.113, 0.022, false, -s * 0.55)
    b(0x276964, s * 0.096, 0.363, -0.135, 0.118, 0.022, 0.017)
    b(brass, s * 0.096, 0.35, -0.15, 0.012, 0.012, 0.009, true)
  }
  for (let j = 0; j < 4; j++) b(0xffd48c, 0, 0.197 + 0.073 * j, -0.147, 0.012, 0.012, 0.009, true)
  // Soft leather field pack. A draped flap, close-fitted straps and brass sliders.
  torso.form(
    leather,
    [0.087, 0.03, 0.04, 0.19],
    [0.108, 0.143, 0.082, 0.203],
    [0.166, 0.181, 0.112, 0.212],
    [0.294, 0.176, 0.119, 0.214],
    [0.394, 0.169, 0.11, 0.21],
    [0.454, 0.144, 0.081, 0.193],
    [0.485, 0.06, 0.019, 0.176],
  )
  torso.form(
    hide,
    [0.252, 0.112, 0.046, 0.287],
    [0.273, 0.161, 0.074, 0.266],
    [0.348, 0.174, 0.089, 0.254],
    [0.413, 0.171, 0.082, 0.232],
    [0.48, 0.118, 0.067, 0.191],
    [0.487, 0.026, 0.041, 0.176],
  )
  const curve = (color: number, r: number, ...xyz: number[][]) =>
    torso.paint(
      color,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(xyz.map((v) => new T.Vector3(...v))),
        10,
        r,
        6,
      ).toNonIndexed(),
    )
  curve(leather, 0.012, [-0.069, 0.447, 0.18], [0, 0.524, 0.196], [0.069, 0.447, 0.18])
  curve(0x643620, 0.004, [-0.145, 0.278, 0.308], [0, 0.26, 0.349], [0.145, 0.278, 0.308])
  for (const s of [-1, 1]) {
    b(leather, s * 0.16, 0.353, -0.128, 0.045, 0.44, 0.032, false, -s * 0.1)
    curve(leather, 0.025, [s * 0.16, 0.49, -0.126], [s * 0.162, 0.539, 0.008], [s * 0.137, 0.45, 0.158])
    curve(0x522e1a, 0.005, [s * 0.153, 0.29, 0.308], [s * 0.158, 0.37, 0.29], [s * 0.124, 0.431, 0.264])
    for (let j = 0; j < 8; j++) {
      const u = j * 0.017
      b(
        0xbd8659,
        s * (0.009 + u),
        0.275 + 0.018 * (u / 0.124) ** 2,
        0.348 - 0.032 * (u / 0.124) ** 2,
        0.008,
        0.003,
        0.005,
      )
    }
    b(0x482b20, s * 0.105, 0.243, 0.323, 0.031, 0.219, 0.017, false, s * 0.028, 0.085)
    b(0x563323, s * 0.167, 0.209, 0.231, 0.042, 0.089, 0.067, true)
    b(0x78422a, s * 0.169, 0.27, 0.232, 0.05, 0.036, 0.078, true)
    for (const t of [-1, 1]) {
      b(brass, s * 0.105 + t * 0.017, 0.238, 0.337, 0.005, 0.039, 0.007)
      b(brass, s * 0.105, 0.238 + t * 0.018, 0.337, 0.036, 0.005, 0.007)
    }
    b(0x7a4228, s * 0.105, 0.193, 0.334, 0.024, 0.072, 0.008)
    for (let j = 0; j < 4; j++)
      b(0x351e13, s * 0.105, 0.176 + j * 0.014, 0.339, 0.0027, 0.0027, 0.002, true)
    curve(0x492a1b, 0.006, [s * 0.16, 0.148, 0.244], [s * 0.182, 0.33, 0.212], [s * 0.14, 0.449, 0.204])
  }
  const jacket = torso.finish()
  const body = jacket.attributes.position
  for (let i = 0; i < body.count; i++) {
    const x = body.getX(i),
      y = body.getY(i),
      z = body.getZ(i)
    if (z > 0.18 && y > 0.11) {
      body.setZ(i, z + 0.005 * Math.sin(49 * x + 15 * y) * Math.sin(26 * y - x * 6))
    }
  }
  jacket.computeVertexNormals()
  const head = joint(torso.pivot, 'head', 0, 0.599, -0.017)
  if (detail) {
    detail.head(head, skin, hair, -1, false, false)
    head.finish().scale(1.08, 1, 1.04)
  } else {
    const h = head.piece
    head.form(
      skin,
      [-0.015, 0.049, 0.064, -0.045],
      [0.012, 0.086, 0.102, -0.04],
      [0.059, 0.123, 0.132, -0.024],
      [0.12, 0.144, 0.147, -0.005],
      [0.185, 0.147, 0.151],
      [0.264, 0.134, 0.144],
      [0.316, 0.084, 0.096],
      [0.339, 0.014, 0.014],
    )
    h(0xab6036, 0, 0.094, -0.154, 0.022, 0.039, 0.023, true)
    h(0xa25530, 0, 0.077, -0.166, 0.03, 0.018, 0.019, true)
    for (const s of [-1, 1]) {
      h(skin, s * 0.146, 0.11, 0, 0.026, 0.047, 0.028, true)
      h(0x70331c, s * 0.16, 0.108, -0.014, 0.011, 0.024, 0.012, true)
      h(0xffedce, s * 0.058, 0.124, -0.14, 0.03, 0.014, 0.009, true)
      h(hair, s * 0.055, 0.124, -0.15, 0.013, 0.014, 0.006, true)
      h(0xfff4dd, s * 0.053, 0.129, -0.157, 0.004, 0.004, 0.002, true)
      h(hair, s * 0.059, 0.153, -0.141, 0.037, 0.009, 0.009, true, s * 0.12)
      h(hair, s * 0.14, 0.18, -0.028, 0.015, 0.062, 0.053, true)
      h(0x65341e, s * 0.025, 0.055, -0.157, 0.028, 0.006, 0.006, true, -s * 0.11)
      h(0x4a281d, s * 0.029, 0.064, -0.157, 0.031, 0.006, 0.006, true, -s * 0.14)
    }
    h(0x58281d, 0, 0.035, -0.154, 0.04, 0.006, 0.005, true)
    h(hair, 0, 0.225, 0.036, 0.162, 0.131, 0.156, true)
    h(hair, 0, 0.143, 0.079, 0.142, 0.099, 0.095, true)
    const rnd = randomSource(43)
    for (let i = 0; i < 53; i++) {
      const a = i * 2.4,
        r = 0.143 * Math.sqrt(i / 53)
      h(
        i % 3 ? hair : 0x35221b,
        r * Math.cos(a),
        0.301 - 5.3 * r * r + 0.014 * rnd(),
        0.015 + r * Math.sin(a),
        0.028 + rnd() * 0.013,
        0.037,
        0.074,
        true,
        0.68 + 0.32 * rnd(),
        0.46 + 0.31 * Math.cos(a),
      )
    }
    for (let j = -2; j <= 2; j++)
      h(0x291c19, 0.045 * j, 0.262 + 0.014 * j, -0.124, 0.043, 0.073, 0.054, true, -0.73, 0.52)
    for (const side of [-1, 1]) {
      h(0x5c2c1c, side * 0.055, 0.138, -0.149, 0.032, 0.004, 0.004, true, side * 0.06)
      h(0xb66c45, side * 0.056, 0.111, -0.141, 0.031, 0.005, 0.005, true, -side * 0.09)
      h(0x612d20, side * 0.016, 0.069, -0.18, 0.007, 0.004, 0.004, true)
      for (let j = 0; j < 7; j++)
        h(
          0x33221b,
          side * (0.127 + 0.004 * j),
          0.21 - j * 0.009,
          0.043 + j * 0.007,
          0.017,
          0.04,
          0.027,
          true,
          side * 0.37,
        )
    }
    // Scale the sculpt around its neck pivot without changing the skeleton or IK.
    head.finish().scale(0.765, 0.792, 0.802)
  }
  for (const s of [-1, 1]) {
    const id = s === 1 ? 'L' : 'R'
    const arm = joint(torso.pivot, 'arm' + id, s * 0.229, 0.464, 0)
    arm.form(
      shirt,
      [-0.22, 0.068, 0.073],
      [-0.11, 0.083, 0.088],
      [0, 0.083, 0.087],
      [0.047, 0.058, 0.072],
      [0.062, 0.014, 0.035],
    )
    arm.form(0x276965, [-0.228, 0.074, 0.082], [-0.206, 0.08, 0.084], [-0.178, 0.081, 0.089])
    arm.form(skin, [-0.326, 0.048, 0.051], [-0.267, 0.056, 0.059], [-0.181, 0.061, 0.065])
    arm.finish()
    const elbow = joint(arm.pivot, 'elbow' + id, 0, -0.309, 0)
    elbow.form(
      skin,
      [-0.266, 0.034, 0.036],
      [-0.211, 0.036, 0.042],
      [-0.088, 0.057, 0.062],
      [0.017, 0.053, 0.056],
    )
    if (detail) detail.hand(elbow, skin, s)
    else {
      elbow.piece(skin, 0, -0.296, -0.007, 0.046, 0.076, 0.054, true)
      elbow.piece(skin, -s * 0.033, -0.29, -0.036, 0.022, 0.041, 0.024, true)
    }
    if (s === 1) {
      elbow.piece(leather, 0, -0.226, 0, 0.082, 0.042, 0.094)
      elbow.piece(brass, 0.047, -0.226, 0, 0.014, 0.028, 0.028, true)
      elbow.piece(0x102927, 0.059, -0.226, 0, 0.009, 0.024, 0.024, true)
    }
    elbow.finish()
    const thigh = joint(hips, 'hip' + id, s * 0.097, 0.89, 0)
    thigh.form(
      pants,
      [-0.431, 0.074, 0.079],
      [-0.326, 0.076, 0.088],
      [-0.167, 0.091, 0.105],
      [0, 0.099, 0.121],
      [0.051, 0.077, 0.09],
    )
    thigh.piece(0x334153, s * 0.077, -0.163, 0.024, 0.036, 0.138, 0.136)
    thigh.piece(0x48586a, s * 0.091, -0.122, 0.024, 0.019, 0.039, 0.147)
    thigh.finish()
    const knee = joint(thigh.pivot, 'knee' + id, 0, -0.413, 0)
    knee.form(
      pants,
      [-0.36, 0.056, 0.066],
      [-0.27, 0.062, 0.075],
      [-0.143, 0.074, 0.09, 0.014],
      [-0.07, 0.074, 0.071],
      [0.028, 0.078, 0.085],
    )
    knee.form(0x445268, [-0.36, 0.065, 0.077], [-0.309, 0.069, 0.083])
    knee.piece(leather, 0, -0.374, 0, 0.118, 0.115, 0.136)
    knee.finish()
    const foot = joint(knee.pivot, 'foot' + id, 0, -0.397, 0)
    foot.piece(0x63351f, 0, -0.006, -0.054, 0.143, 0.096, 0.264)
    foot.piece(0x72452c, 0, -0.043, -0.054, 0.16, 0.023, 0.272)
    foot.piece(0x221d1b, 0, -0.061, -0.054, 0.164, 0.025, 0.276)
    for (let j = 0; j < 3; j++) foot.piece(0x9b7950, 0, 0.046, -0.052 - 0.026 * j, 0.095, 0.014, 0.012)
    const sole = foot.finish(),
      p = sole.attributes.position
    for (let i = 0; i < p.count; i++) {
      const f = T.MathUtils.smoothstep(-p.getZ(i), 0.066, 0.195)
      p.setXYZ(i, p.getX(i) * (1 - 0.21 * f * f), p.getY(i) - 0.018 * f + 0.036 * f * f, p.getZ(i))
    }
    sole.computeVertexNormals()
  }
  return { scene: bindActor(root), animations: motions() }
}

// Quaternion tracks survive GLB export and mix cleanly with the contact poses.
function motions() {
  const clips: T.AnimationClip[] = []
  for (const name of ['Idle', 'Walk', 'Run', 'Jump']) {
    const tracks: T.KeyframeTrack[] = []
    const time = Array.from({ length: 25 }, (_, i) => i / 24)
    const run = name === 'Run',
      idle = name === 'Idle',
      jump = name === 'Jump'
    for (const s of [-1, 1]) {
      const id = s === 1 ? 'L' : 'R'
      const track = (
        part: string,
        f: (a: number) => number,
        idleX: number,
        airX: number,
        spread = 0,
      ) => {
        const values = time.flatMap((t) => {
          const a = t * 2 * Math.PI + (s === 1 ? 0 : Math.PI)
          const x = idle ? idleX + 0.012 * Math.sin(a) : jump ? airX : f(a)
          return new T.Quaternion().setFromEuler(new T.Euler(x, 0, spread * s)).toArray()
        })
        tracks.push(new T.QuaternionKeyframeTrack(part + id + '.quaternion', time, values))
      }
      track(
        'hip',
        (a) => (run ? 0.77 : 0.53) * Math.cos(a) + (run ? 0.22 : 0.12),
        0.02,
        s === 1 ? 0.96 : -0.34,
        idle ? 0.068 : 0.025,
      )
      track(
        'knee',
        (a) => -0.122 - (run ? 1.36 : 0.73) * Math.max(0, -Math.sin(a)),
        -0.041,
        s === 1 ? -0.79 : -1.04,
      )
      track(
        'arm',
        (a) => -(run ? 0.76 : 0.49) * Math.cos(a) - (run ? 0.39 : 0.19),
        -0.116,
        s * 0.81,
        0.096,
      )
      track('elbow', (a) => (run ? 1.27 - 0.19 * Math.cos(a) : 0.43 - 0.21 * Math.cos(a)), 0.22, 0.66)
      track('foot', (a) => 0.11 + 0.26 * Math.max(0, -Math.sin(a)), 0.021, -0.21)
    }
    clips.push(new T.AnimationClip(name, 1, tracks))
  }
  return clips
}
