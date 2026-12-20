import { architecture } from '../render/palette.ts'
import { placeLamp } from '../assets/lamps.ts'
import * as T from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import type { Simulation } from '../physics/Simulation.ts'
import { height } from './terrain.ts'

export type XYZ = [x: number, y: number, z: number]
const cube = new T.BoxGeometry().toNonIndexed()
const cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 12).toNonIndexed()
const cone = new T.ConeGeometry(0.5, 1, 16).toNonIndexed()
const ball = new T.DodecahedronGeometry(0.5)
const boulder = new T.IcosahedronGeometry(0.5, 1)
const points = boulder.attributes.position
for (let i = 0; i < points.count; i++) {
  const x = points.getX(i),
    y = points.getY(i),
    z = points.getZ(i)
  const r = 1 + 0.125 * Math.cos(x * 12 + z * 9) * Math.sin(11 * y + 7 * x)
  points.setXYZ(i, x * r + 0.062 * y, y * r, z * r + 0.042 * x)
}
const material = architecture()
const up = new T.Vector3(0, 1, 0)
const tint = new T.Color()
const point = new T.Vector3()
const matrix = new T.Matrix4()
export const wood = 0x63321f,
  teak = 0x401e15,
  tile = 0xbc4827,
  gold = 0xe5a943,
  stone = 0x605749
const rotation = new T.Quaternion()

// One static mesh per structure. All colliders share its local-to-world transform.
export class Build {
  private positions: number[] = []
  private colors: number[] = []
  private frame: T.Matrix4
  private surface: number[] = []
  private details: number[] = []
  private clay = 0
  tiles(layer: number) {
    this.clay = layer
  }
  private heading: T.Quaternion
  constructor(
    private scene: T.Scene,
    private sim: Simulation,
    private name: string,
    x: number,
    z: number,
    yaw = 0,
    y = height(x, z),
  ) {
    this.heading = new T.Quaternion().setFromAxisAngle(up, yaw)
    this.frame = new T.Matrix4().makeRotationFromQuaternion(this.heading).setPosition(x, y, z)
  }
  brassLamp(x: number, y: number, z: number, h: number) {
    // A movable quest prop must remain attached to its original transform.
    return this.name !== 'Portable oil lamp' && placeLamp(this.scene, this.frame, x, y, z, h)
  }
  collider(x: number, y: number, z: number, w: number, h: number, d: number, turn = 0) {
    const p = point.set(x, y, z).applyMatrix4(this.frame)
    const q = rotation.setFromAxisAngle(up, turn).premultiply(this.heading)
    this.sim.structures.addBox(this.name, matrix.compose(p, q, new T.Vector3(w, h, d)))
    this.sim.world.createCollider(
      RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
        .setTranslation(p.x, p.y, p.z)
        .setRotation(q),
    )
  }
  panel(...corners: XYZ[]) {
    this.sim.structures.addPanel(this.name, this.frame, corners)
  }
  private add(g: T.BufferGeometry, c: number, pos: XYZ, size: XYZ, q = new T.Quaternion()) {
    const a = g.attributes.position
    if (Math.max(...size) < 0.75) {
      const first = this.positions.length / 3
      for (let i = 0; i < a.count; i++) this.details.push(first + i)
    }
    matrix.compose(point.set(...pos), q, new T.Vector3(...size)).premultiply(this.frame)
    tint.setHex(c)
    const layer =
      this.clay ||
      (c === 0xffefc2 || c === 0xfff2d7 || c === 0x216a68
        ? 8
        : c === wood ||
            c === teak ||
            c === 0x945232 ||
            (g === cube && size[0] > 1 && size[2] < 0.4 && size[1] < 0.18)
          ? 6
          : c === stone ||
              c === 0xc68c62 ||
              c === 0xc88356 ||
              this.name === 'Cascade cliffs' ||
              this.name === 'Stone Hollow' ||
              g === boulder
            ? 10
            : g === cube && Math.max(...size) > 0.42 && tint.g > 0.25 && tint.b > 0.12
              ? 5
              : 0)
    this.surface.push(...Array(a.count / 3).fill(layer))
    for (let i = 0; i < a.count; i++) {
      point.fromBufferAttribute(a, i).applyMatrix4(matrix)
      this.positions.push(point.x, point.y, point.z)
      this.colors.push(tint.r, tint.g, tint.b)
    }
  }
  box(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    solid = false,
    turn = 0,
  ) {
    this.add(cube, c, [x, y, z], [w, h, d], rotation.setFromAxisAngle(up, turn))
    if (solid) this.collider(x, y, z, w, h, d, turn)
  }
  post(c: number, x: number, y: number, z: number, diameter: number, h: number, solid = false) {
    this.add(cylinder, c, [x, y, z], [diameter, h, diameter])
    if (solid) this.collider(x, y, z, diameter, h, diameter)
  }
  dome(c: number, x: number, y: number, z: number, w: number, h: number, d = w) {
    if ((this.name === 'Stone Hollow' || this.name === 'Cascade cliffs') && w > 0.63) {
      this.add(
        boulder,
        c,
        [x, y, z],
        [w, h, d],
        rotation.setFromAxisAngle(up, Math.sin(x * 45 + y * 1.73 + z * 2) * 0.49),
      )
    } else this.add(ball, c, [x, y, z], [w, h, d])
  }
  cone(c: number, x: number, y: number, z: number, w: number, h: number) {
    this.add(cone, c, [x, y, z], [w, h, w])
  }
  beam(c: number, a: XYZ, b: XYZ, diameter: number) {
    const direction = new T.Vector3(...b).sub(new T.Vector3(...a))
    const length = direction.length()
    const mid = new T.Vector3(...a).lerp(new T.Vector3(...b), 0.5)
    this.add(
      cylinder,
      c,
      mid.toArray(),
      [diameter, length, diameter],
      rotation.setFromUnitVectors(up, direction.normalize()),
    )
  }
  face(c: number, a: XYZ, b: XYZ, d: XYZ, e?: XYZ) {
    tint.setHex(c)
    const finish = this.name === 'Woven coverlet' ? 8 : this.clay
    this.surface.push(finish)
    if (e) this.surface.push(finish)
    for (const p of e ? [a, b, d, a, d, e] : [a, b, d]) {
      point.set(...p).applyMatrix4(this.frame)
      this.positions.push(point.x, point.y, point.z)
      this.colors.push(tint.r, tint.g, tint.b)
    }
  }
  finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.computeVertexNormals()
    const finish = new Float32Array(this.positions.length)
    const elevation = new Float32Array(g.attributes.position.count)
    const inv = this.frame.clone().invert(),
      n = new T.Vector3()
    for (let i = 0; i < this.surface.length; i++) {
      const layer = this.surface[i]
      if (!layer) continue
      n.fromBufferAttribute(g.attributes.normal, i * 3).transformDirection(inv)
      const roof = layer === 4 || layer === 11
      const xFace = Math.abs(n.x) > Math.abs(n.z)
      for (let j = 3 * i; j < 3 * i + 3; j++) {
        const p = point.fromBufferAttribute(g.attributes.position, j).applyMatrix4(inv)
        elevation[j] = p.y
        let u = xFace ? p.z : p.x,
          v = -p.y
        if (roof) v = (xFace ? p.x : p.z) * Math.sign(xFace ? n.x : n.z)
        else if (Math.abs(n.y) > 0.8) {
          u = p.x
          v = p.z
        }
        const scale = roof ? 0.224 : layer === 5 ? 0.36 : layer === 6 ? 0.47 : 0.65
        finish[j * 3] = u * scale
        finish[j * 3 + 1] = v * scale
        finish[j * 3 + 2] = layer
      }
    }
    g.setAttribute('wallHeight', new T.BufferAttribute(elevation, 1))
    g.setAttribute('finishUV', new T.BufferAttribute(finish, 3))
    // Keep the silhouette in the first index range. Drop fittings, flower
    // pots and other small parts at a distance, without changing colliders.
    if (this.details.length > 96 && this.details.length < this.positions.length / 3) {
      const total = this.positions.length / 3,
        coarse = total - this.details.length
      const indices = total > 65535 ? new Uint32Array(total) : new Uint16Array(total)
      let j = 0
      for (let k = 0; k < total; k++) {
        if (this.details[j] === k) j++
        else indices[k - j] = k
      }
      indices.set(this.details, coarse)
      g.setIndex(new T.BufferAttribute(indices, 1))
      g.userData.coarse = coarse
    }
    const mesh = new T.Mesh(g, material)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.name = this.name
    this.scene.add(mesh)
    return mesh
  }
}

// Four sloping planes broken into courses of clay tile with timber fascia and raised hip caps.
export function roof(
  b: Build,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  shade = tile,
) {
  const ridge = Math.max(0.13, (w - d) * 0.5 + 0.46)
  const corners: XYZ[] = [
    [x - w / 2, y, z + d / 2],
    [x + w / 2, y, z + d / 2],
    [x + w / 2, y, z - d / 2],
    [x - w / 2, y, z - d / 2],
  ]
  const ends: XYZ[] = corners.map(([u]) => [x + Math.sign(u - x) * ridge, y + h, z])
  const lerp = (a: XYZ, b: XYZ, t: number, dy = 0): XYZ => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t + dy,
    a[2] + (b[2] - a[2]) * t,
  ]
  b.box(teak, x, y - 0.08, z, w, 0.16, d)
  b.collider(x, y - 0.045, z, w, 0.09, d)
  b.box(wood, x, y - 0.18, z, w - 0.32, 0.085, d - 0.32)
  for (let k = 0; k < 4; k++) {
    const l = (k + 1) % 4,
      a = corners[k],
      f = corners[l],
      r = ends[k],
      s = ends[l]
    if (k % 2) b.panel(a, f, r)
    else b.panel(a, f, s, r)
    b.tiles(shade === tile ? 4 : 11)
    const low = lerp(a, r, 0, 0.035),
      right = lerp(f, s, 0, 0.035)
    if (k % 2) b.face(shade, low, right, r)
    else b.face(shade, low, right, s, r)
    b.tiles(0)
    // Rows of overlapping eaves catch the light along the silhouette.
    const count = Math.max(3, Math.round((k % 2 ? w - 2 * ridge : d) / 0.68))
    for (let j = 0; j < count; j++) {
      const t = j / count,
        inset = 0.025 * (1 - t)
      const left = lerp(low, r, t, inset),
        rightEdge = lerp(right, s, t, inset)
      b.face(0x582617, left, rightEdge, lerp(right, s, t), lerp(low, r, t))
      b.face(0xb66539, left, rightEdge, lerp(right, s, t + 0.012), lerp(low, r, t + 0.012))
    }
    b.face(0x7e2c19, a, f, right, low)
    b.beam(0xd36739, a, r, 0.17)
  }
  b.beam(0xe48348, ends[0], ends[1], 0.23)
  for (const side of [-1, 1]) {
    const u = x + side * ridge
    b.beam(0xc65831, [u, y + h, z], [u + side * 0.36, y + h + 0.13, z], 0.21)
    b.dome(0xe68a48, u + side * 0.35, y + h + 0.15, z, 0.155, 0.245)
  }
}
export function column(b: Build, x: number, z: number, y: number, h: number, thick = 0.2) {
  b.post(wood, x, y + h * 0.5, z, thick, h, true)
  b.box(stone, x, y + 0.2, z, thick * 1.65, 0.4, thick * 1.65)
  b.box(teak, x, y + h - 0.09, z, thick * 2.5, 0.18, thick * 2.3)
  for (const dy of [0.55, 0.61, h - 0.38, h - 0.45]) b.post(teak, x, y + dy, z, thick * 1.24, 0.041)
  b.post(gold, x, y + 0.46, z, thick * 1.4, 0.06)
  b.post(gold, x, y + h - 0.28, z, thick * 1.45, 0.07)
  for (const side of [-1, 1])
    b.beam(wood, [x, y + h - 0.55, z], [x + side * 0.62, y + h - 0.06, z], 0.13)
}
export function lamp(b: Build, x: number, y: number, z: number, h: number) {
  if (b.brassLamp(x, y, z, h)) return
  b.post(gold, x, y + h * 0.46, z, 0.078, h * 0.92)
  b.post(0xb57428, x, y + 0.055, z, 0.42, 0.11)
  b.dome(gold, x, y + h * 0.79, z, 0.49, 0.12)
  b.cone(gold, x, y + h * 0.96, z, 0.13, h * 0.23)
  for (const s of [-1, 1]) b.dome(0xffcd59, x + s * 0.19, y + h * 0.86, z, 0.063, 0.14)
}
