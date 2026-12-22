import * as T from 'three'
import { createArjun } from '../src/player/arjunRig.ts'

// Profile in centimetres from the sole up. Negative Z faces forward.
// The atlas contains cylindrical strips with padding for mipmapping.
type Ring = [y: number, halfWidth: number, halfDepth: number, z?: number, x?: number]
export const tiles = {
  shirt: [0, 0, 610, 336],
  head: [610, 0, 414, 201],
  boot: [610, 201, 414, 135],
  pack: [0, 336, 500, 274],
  armR: [500, 336, 262, 399],
  armL: [762, 336, 262, 399],
  legR: [0, 610, 250, 414],
  legL: [250, 610, 250, 414],
  skin: [500, 735, 128, 128],
  neck: [628, 735, 128, 128],
  strap: [756, 735, 128, 128],
  trim: [884, 735, 128, 128],
  sole: [500, 863, 128, 128],
  pants: [628, 863, 128, 128],
  collar: [756, 863, 128, 128],
}
export type Tile = keyof typeof tiles

// Allocate more texels to eyes and lips than to the back of the hair.
export const faceU = (angle: number) => 0.5 + (angle + 0.64 * Math.sin(angle)) / (Math.PI * 2)
export function faceAngle(u: number) {
  let angle = (u - 0.5) * Math.PI * 2
  for (let k = 0; k < 5; k++) angle -= ((faceU(angle) - u) * Math.PI * 2) / (1 + 0.64 * Math.cos(angle))
  return angle
}

export function explorer() {
  // Retain the exact bind transforms, clip tracks and IK targets.
  const actor = createArjun()
  const mesh = actor.scene.getObjectByName('Costume') as T.SkinnedMesh
  const bones = mesh.skeleton.bones.map((b) => b.name)
  const positions: number[] = [],
    uv: number[] = [],
    indices: number[] = [],
    weights: number[] = [],
    joints: number[] = []
  const seams: number[][] = []
  const poles: [number, number][] = []
  function bone(name: string) {
    const i = bones.indexOf(name)
    if (i < 0) throw Error('Missing joint ' + name)
    return i
  }
  const { smoothstep } = T.MathUtils
  function loft(tile: Tile, rig: string, rows: Ring[], segments = 32, box = 1) {
    const [left, top, w, h] = tiles[tile]
    const start = positions.length / 3
    const side = rig.endsWith('R') ? -1 : 1
    const limb = rig.startsWith('arm') || rig.startsWith('hip')
    const a = bone(rig)
    const b =
      tile === 'boot'
        ? bone(rig.replace('foot', 'knee'))
        : limb
          ? bone(rig.replace('arm', 'elbow').replace('hip', 'knee'))
          : a
    for (let row = 0; row < rows.length; row++) {
      const [y, rx, rz, cz = 0, cx = 0] = rows[row]
      const v = (rows[0][0] - y) / (rows[0][0] - rows.at(-1)![0])
      const blend = rig.startsWith('hip') ? 1 - smoothstep(y, 41, 54) : 1 - smoothstep(y, 99, 111)
      for (let k = 0; k <= segments; k++) {
        const u = k / segments,
          t = tile === 'collar' ? 0.56 + u * (2 * Math.PI - 1.12) : (u - 0.5) * 2 * Math.PI
        const profile = (x: number) => Math.sign(x) * Math.pow(Math.abs(x), box)
        const sn = profile(Math.sin(t)),
          cs = profile(Math.cos(t))
        let x = cx - sn * rx,
          z = cz - cs * rz,
          py = y
        if (tile === 'head') {
          // Bridge and tip of the nose, cheek planes, brow, lips, swept fringe.
          const bump = (xx: number, yy: number, sx: number, sy: number) =>
            Math.exp(-(((x - xx) / sx) ** 2 + ((y - yy) / sy) ** 2))
          const plane = Math.max(0, cs)
          z -=
            plane *
            (1.16 * bump(0, 161.9, 1.4, 1.13) +
              1.04 * bump(0, 163.48, 1.14, 2.42) +
              0.42 * bump(0, 159.6, 3.45, 1.64) +
              0.25 * bump(0, 159.1, 2.73, 0.54) +
              0.34 * bump(0, 166.48, 5.8, 0.89) +
              0.52 * bump(0, 156.25, 3.3, 1.22))
          for (const s of [-1, 1]) {
            z +=
              plane *
              (0.32 * bump(s * 3.18, 164.9, 1.83, 1.08) -
                0.54 * bump(s * 4.37, 162.32, 2.24, 2.03) -
                0.54 * bump(s * 1.18, 161.48, 0.72, 0.47))
          }
          // Model the helix and concha on the continuous side surface.
          // The side-view ear then has exactly one silhouette at all angles.
          const ear = Math.hypot((Math.abs(t) - 1.563 - 0.014 * (y - 162.1)) / 0.24, (y - 162.1) / 2.98)
          x -=
            sn *
            (1.05 * Math.exp(-(ear ** 4)) +
              0.25 * Math.exp(-(((ear - 0.75) / 0.26) ** 2)) -
              0.12 * Math.exp(-((ear / 0.45) ** 2)))
          if (y > 168) {
            const fade = smoothstep(y, 168, 170) * Math.min(1, rx / 5)
            const wave = fade * (Math.sin(7 * t + y * 0.75) + 0.55 * Math.sin(15 * t - y))
            py += wave * 0.19 + 0.53 * sn * fade
            z -= wave * 0.17 * cs
            x -= wave * 0.16 * sn
          }
        }
        if (tile === 'shirt') {
          z -= 0.53 * Math.exp(-(((Math.abs(x) - 5.7) / 0.64) ** 2)) * Math.max(cs, 0)
          py += 0.38 * Math.sin(9 * t + y * 0.15) * (1 - smoothstep(y, 85, 126))
        }
        if (tile === 'pack') {
          z += Math.max(-cs, 0) * (0.64 * Math.cos(10 * t) + 0.43 * Math.cos(0.75 * y))
        }
        if (limb) {
          const fold = Math.sin(t * 3 + y * 0.9 + side) * Math.sin(t * 2 - y * 0.51) * 0.42
          const amount = rig.startsWith('arm') ? smoothstep(y, 103, 108) : 1
          z -= cs * fold * amount
          x -= sn * fold * amount
        }
        if (tile === 'head') {
          // Sweep the jaw up from a rounded chin towards the ears. Fade
          // the offset at the pole so the underside stays closed.
          const jaw = 1 - smoothstep(y, 154, 161)
          py = 148.45 + (py - 152.3) * 1.09 + jaw * (1.12 + 0.55 * sn ** 2 * smoothstep(rx, 0, 6))
          x *= 1.05
          z = z * 1.08 - 1.74
        }
        if (tile === 'collar') {
          py -= Math.max(cs, 0) ** 2 * 3.3
          z -= Math.max(cs, 0) * 1.3
        }
        if (rx === 0) poles.push([positions.length / 3, row === 0 ? 1 : -1])
        positions.push(x * 0.01, py * 0.01, z * 0.01)
        uv.push(
          (left + 5 + (tile === 'head' ? faceU(t) : u) * (w - 10)) / 1024,
          (top + 5 + v * (h - 10)) / 1024,
        )
        // Keep the boot cuff inside the trouser leg while the sole pivots.
        const weight = tile === 'boot' ? smoothstep(y, 8.8, 14.4) : limb ? blend : 0
        joints.push(a, b, 0, 0)
        weights.push(1 - weight, weight, 0, 0)
        const n = positions.length / 3 - 1
        if (row && k) {
          // Close each pole with a fan to avoid zero-area triangles.
          const prev = n - segments - 2
          if (rx > 0) indices.push(prev, n - 1, n)
          if (rows[row - 1][1] > 0) indices.push(prev, n, prev + 1)
        }
      }
      if (tile !== 'collar')
        seams.push([start + row * (segments + 1), start + row * (segments + 1) + segments])
    }
  }
  // Neatly tucked undershirt, open overshirt and rolled sleeves.
  loft(
    'shirt',
    'spine',
    [
      [145, 6, 7],
      [143, 11, 9],
      [141, 17, 10],
      [138, 21, 11],
      [135, 22, 12],
      [132, 21, 12.8],
      [127, 20, 13.6],
      [124, 19.4, 14],
      [120, 18.6, 13.8],
      [116, 18.5, 13],
      [112, 18.6, 12.6],
      [108, 18.9, 12.2],
      [105, 18.1, 12],
      [103, 18.5, 12.2],
      [100, 18.9, 12.6],
      [97, 18.3, 12.1],
      [94, 18.9, 12.4],
      [90, 19.6, 12.9],
      [87, 19.5, 13],
      [85.5, 19.7, 13.2],
      [84.9, 18.3, 12],
      [84.6, 0.3, 0.3],
    ],
    48,
    0.84,
  )
  loft('pants', 'pelvis', [
    [94, 15, 11],
    [90, 18.6, 12.6],
    [84, 18, 12],
    [79, 16, 10],
    [76, 11, 7],
    [75, 1, 1],
  ])
  loft('neck', 'spine', [
    [155, 5.6, 6, -2],
    [151, 5.9, 6.5, -1.5],
    [148, 6.1, 6.9, -0.95],
    [145, 6.7, 7.25, -0.44],
    [140, 9, 8.6, 0],
  ])
  loft('collar', 'spine', [
    [148, 6.55, 7.7, 0],
    [147.2, 7.8, 8.15, 0],
    [144, 9.6, 9.35],
    [141.2, 10.7, 9.8],
  ])
  loft(
    'head',
    'head',
    [
      [176.6, 0, 0, -2],
      [176.37, 2.65, 3, -2],
      [175.85, 4.8, 5, -2],
      [175, 7.3, 7.4, -1.8],
      [174, 8.5, 9, -1],
      [172, 9.65, 10.5, -0.46],
      [171, 9.76, 10.73, -0.43],
      [170, 9.61, 10.64, -0.33],
      [169.4, 9.46, 10.44, -0.24],
      [168.8, 9.25, 10.16, -0.15],
      [168, 9, 9.89, -0.06],
      [167, 8.8, 9.7],
      [166.5, 8.7, 9.8],
      [166, 8.6, 9.8],
      [165.6, 8.5, 9.78],
      [165, 8.46, 9.75],
      [164.5, 8.47, 9.76],
      [164, 8.48, 9.78],
      [163.5, 8.47, 9.79],
      [163, 8.4, 9.8],
      [162.5, 8.33, 9.79],
      [162.25, 8.29, 9.77],
      [162, 8.25, 9.75],
      [161.72, 8.2, 9.72],
      [161.4, 8.15, 9.7],
      [161, 8.09, 9.64],
      [160.7, 8.05, 9.6],
      [160, 7.96, 9.4, -0.2],
      [159.63, 7.91, 9.33, -0.29],
      [159.3, 7.87, 9.26, -0.4],
      [159, 7.83, 9.17, -0.49],
      [158.6, 7.77, 9, -0.6],
      [157.7, 7.53, 8.9, -0.7],
      [156.5, 7.21, 8.6, -1],
      [155.9, 6.94, 8.25, -1.26],
      [155.2, 6.46, 7.55, -1.74],
      [154.4, 5.63, 6.5, -2.55],
      [153.9, 4.96, 5.86, -3.02],
      [153.4, 4.18, 5, -3.54],
      [153, 3.41, 4.21, -3.97],
      [152.7, 2.64, 3.32, -4.31],
      [152.45, 1.67, 2.08, -4.64],
      [152.3, 0, 0, -5],
    ],
    96,
  )
  // The pack stays attached to the spine through lean and pedalling poses.
  loft(
    'pack',
    'spine',
    [
      [136, 0.5, 0.5, 13],
      [135, 8, 4, 14],
      [133, 12, 6, 15],
      [130, 14, 7, 16],
      [127, 16, 8, 17.5],
      [124, 17.5, 9.2, 18],
      [121, 18.5, 9.8, 18.6],
      [118, 19, 10.1, 18.8],
      [114, 19.6, 10.8, 19.1],
      [110, 20, 11, 19.2],
      [108, 20.7, 11.3, 19.3],
      [106, 20.5, 11, 19.5],
      [103, 20, 11, 19.4],
      [98, 19.8, 11.2, 19.2],
      [95, 19.3, 11.1, 19.3],
      [93, 18.5, 10.4, 19.1],
      [91.5, 16, 9.1, 19],
      [90.6, 11, 6, 18],
      [90.2, 0.1, 0.1, 18],
    ],
    48,
    0.73,
  )
  for (const s of [-1, 1]) {
    const id = s > 0 ? 'L' : 'R'
    const mirror = (r: Ring[]): Ring[] => r.map(([y, w, d, z = 0, x = 0]) => [y, w, d, z, x * s])
    loft(
      'strap',
      'spine',
      mirror([
        [143.3, 1.3, 1, 1, 12.4],
        [142.5, 2.25, 5.7, 0.5, 12.7],
        [140.6, 2.23, 8.2, 0.4, 13.5],
        [137, 2, 10.5, 0.25, 14.5],
        [130, 1.86, 11, 0.25, 15.4],
        [124, 1.45, 10.5, 0, 16.2],
        [119, 1.33, 9.3, 0, 16.6],
        [112, 1.2, 8.2, 0, 17.4],
        [106, 0.7, 6, 0, 17.7],
      ]),
      16,
    )
    loft(
      s > 0 ? 'armL' : 'armR',
      'arm' + id,
      mirror([
        [140, 0.5, 0.5, 0, 18.5],
        [138.7, 4.5, 5, 0, 19.5],
        [135, 6.2, 7.4, 0, 21.3],
        [131, 6.9, 7.8, 0, 22.1],
        [127, 6.7, 7.6, 0, 22.7],
        [121, 6.4, 7.4, 0, 23.1],
        [116, 6, 7, 0, 23.7],
        [113, 6.65, 7.5, 0, 23.9],
        [111, 6.2, 7, 0, 24],
        [109, 6.9, 7.7, 0, 24],
        [108, 6.5, 7.3, 0, 24],
        [106, 7, 7.9, 0, 24],
        [104, 6.3, 7.2, 0, 24],
        [103.5, 5.4, 5.5, 0, 24],
        [101, 5.1, 5.7, 0, 24],
        [97, 4.7, 5.2, 0, 24],
        [93, 4.3, 4.8, 0, 24],
        [88, 3.55, 4, 0, 24],
        [83, 3.1, 3.65, 0, 24],
        [80, 2.9, 3.5, 0, 24],
        [78, 3.1, 3.5, 0, 24],
      ]),
      28,
    )
    loft(
      'skin',
      'elbow' + id,
      mirror([
        [81, 2.6, 3.3, 0, 24],
        [78, 3, 3.8, 0, 24],
        [75, 3.1, 4.44, 0, 24],
        [72, 2.63, 4, 0, 24.3],
        [70, 2.23, 3.9, 0, 24.4],
        [69.5, 0.1, 0.1, 0, 24],
      ]),
      18,
    )
    for (let i = 0; i < 4; i++) {
      const z = i * 1.83 - 2.75,
        end = 64.3 + (i === 3 ? 1.85 : i === 2 ? 0.52 : i === 0 ? 0.5 : 0)
      loft(
        'skin',
        'elbow' + id,
        mirror([
          [72.6, 1.65, 1.15, z, 24.35],
          [69.4, 1.37, 1, z, 24.64],
          [67.4, 1.19, 0.93, z, 24],
          [end + 0.8, 0.93, 0.85, z, 22.73],
          [end, 0.24, 0.25, z, 22.3],
        ]),
        10,
      )
    }
    loft(
      'skin',
      'elbow' + id,
      mirror([
        [77, 1.46, 1.7, -2.5, 23.1],
        [74, 1.52, 1.8, -3.9, 22.55],
        [71, 1.23, 1.3, -4.47, 21.9],
        [69.5, 0.55, 0.8, -4.65, 21.22],
      ]),
      12,
    )
    if (s < 0) {
      loft(
        'sole',
        'elbow' + id,
        mirror([
          [83, 3.37, 4.2, 0, 24],
          [82.5, 3.7, 4.4, 0, 24],
          [80, 3.7, 4.4, 0, 24],
          [79.7, 3.4, 4, 0, 24],
        ]),
        20,
      )
      loft(
        'trim',
        'elbow' + id,
        mirror([
          [83.2, 0.3, 0.35, 0, 27.8],
          [82.4, 0.78, 1.43, 0, 27.9],
          [81, 0.83, 1.94, 0, 27.9],
          [80, 0.8, 1.51, 0, 27.9],
          [79.1, 0.12, 0.22, 0, 27.8],
        ]),
        14,
      )
    }
    loft(
      s > 0 ? 'legL' : 'legR',
      'hip' + id,
      mirror([
        [93, 6, 8, 0, 9],
        [89, 8.8, 11.5, 0, 9.4],
        [85, 9.55, 12.3, 0, 9.55],
        [81, 9.7, 11.7, 0, 9.7],
        [77, 9.5, 11.5, 0, 9.8],
        [73, 9.2, 11.2, 0, 9.8],
        [70, 9.45, 11.2, 0, 9.8],
        [68, 9.8, 11, 0, 9.8],
        [64, 9.3, 10.6, 0, 9.8],
        [59, 8.9, 10.3, 0, 9.8],
        [55, 8.7, 9, 0, 9.8],
        [52, 8.5, 8.6, -0.5, 9.8],
        [49, 7.5, 8.3, -0.6, 9.8],
        [47, 7.7, 8.2, -0.7, 9.8],
        [44, 6.7, 7.8, 0.2, 9.8],
        [42, 7.1, 7.65, 0.6, 9.8],
        [40, 6.9, 8.1, 1, 9.8],
        [37, 7.38, 8.8, 1.2, 9.8],
        [34, 6.9, 8.4, 1.3, 9.8],
        [30, 6.5, 8, 1.1, 9.8],
        [25, 6.1, 7.37, 0.6, 9.8],
        [22, 6.4, 7, 0.5, 9.8],
        [19, 6, 7.2, 0.5, 9.8],
        [16, 6.7, 7.8, 0.3, 9.8],
        [14, 6.2, 7, 0.3, 9.8],
        [12, 6.1, 6.8, 0, 9.8],
        [11.6, 4.6, 5.7, 0, 9.8],
      ]),
      32,
      0.87,
    )
    loft(
      'boot',
      'foot' + id,
      mirror([
        [15, 5.6, 6.7, 0, 9.7],
        [13, 6, 7.6, 0, 9.7],
        [11, 6.1, 8.6, -0.93, 9.7],
        [9, 6.5, 10, -2, 9.7],
        [7, 6.75, 12, -4.4, 10.1],
        [6, 7, 13.46, -5.2, 10.4],
        [4.2, 7.1, 13.85, -5.5, 10.6],
        [2.6, 7.2, 13.86, -5.45, 10.6],
        [1.3, 7.3, 14, -5.5, 10.6],
        [0.55, 7.1, 13.8, -5.5, 10.6],
        [0.47, 0.1, 0.1, -5.5, 10.6],
      ]),
      32,
      0.74,
    )
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
  geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const n = geo.attributes.normal
  for (const [a, b] of seams) {
    const v = new T.Vector3()
      .fromBufferAttribute(n, a)
      .add(new T.Vector3().fromBufferAttribute(n, b))
      .normalize()
    for (const k of [a, b]) n.setXYZ(k, v.x, v.y, v.z)
  }
  for (const [i, sign] of poles) n.setXYZ(i, 0, sign, 0)
  mesh.geometry.dispose()
  mesh.geometry = geo
  mesh.material = new T.MeshStandardMaterial({ name: 'Olive explorer', roughness: 0.82 })
  mesh.userData.design = 'olive-explorer'
  return actor
}
