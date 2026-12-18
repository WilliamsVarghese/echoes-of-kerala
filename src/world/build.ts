import * as T from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import type { Simulation } from '../physics/Simulation.ts'
import { height } from './terrain.ts'

export type XYZ = [x: number, y: number, z: number]
const cube = new T.BoxGeometry().toNonIndexed()
const cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 12).toNonIndexed()
const cone = new T.ConeGeometry(0.5, 1, 16).toNonIndexed()
const ball = new T.DodecahedronGeometry(0.5)
const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
// Bake grain in world space so merged timbers, masonry and coir retain a
// consistent scale across structures. Fade the fine grain at grazing angles.
material.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'varying vec3 timber;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n timber=position;')
  shader.fragmentShader =
    `
    varying vec3 timber;
    float grainAt(vec2 p){
      vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973));
      h+=dot(h,h.yzx+33.33);
      return fract((h.x+h.y)*h.z);
    }
    float fibers(vec2 p){
      vec2 i=floor(p),f=smoothstep(0.,1.,fract(p));
      return mix(mix(grainAt(i),grainAt(i+vec2(1.,0.)),f.x),
        mix(grainAt(i+vec2(0.,1.)),grainAt(i+1.),f.x),f.y);
    }
  ` +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
    #include <color_fragment>
    vec2 q=vec2(timber.x+timber.z*.71,timber.y+.23*timber.z);
    float age=fibers(q*2.3);
    float line=fibers(q*vec2(3.8,79.)+age*2.);
    float pores=grainAt(floor(q*150.));
    float detail=1.-smoothstep(.005,.046,length(fwidth(q)));
    diffuseColor.rgb*=.87+.22*age+detail*(.31*(line-.5)+.21*(pores-.5));
  `,
    )
}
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
    matrix.compose(point.set(...pos), q, new T.Vector3(...size)).premultiply(this.frame)
    tint.setHex(c)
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
    this.add(ball, c, [x, y, z], [w, h, d])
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
  const rows = Math.ceil(d / 0.73)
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
    for (let j = 0; j < rows; j++) {
      const t = j / rows,
        u = (j + 1) / rows
      const low = lerp(a, r, t, 0.035),
        right = lerp(f, s, t, 0.035),
        high = lerp(a, r, u),
        other = lerp(f, s, u)
      const color = new T.Color(shade).multiplyScalar(1 + 0.07 * Math.cos(j * 4.6 + k)).getHex()
      if (j === rows - 1 && k % 2) b.face(color, low, right, high)
      else b.face(color, low, right, other, high)
      b.face(0x7e2c19, lerp(a, r, t), lerp(f, s, t), right, low)
    }
    // Small longitudinal tile crests give the roof texture as it catches the sun.
    const count = Math.ceil((k % 2 ? d : w) / 0.235)
    for (let j = 1; j < count; j++) {
      const t = j / count
      const start = lerp(a, f, t, 0.026)
      const end = lerp(r, s, t, 0.026)
      const limit = k % 2 ? 0.85 : 1
      const delta = 0.043 / (k % 2 ? d : w)
      const left = lerp(a, f, t - delta, 0.01),
        right = lerp(a, f, t + delta, 0.01)
      start[1] += 0.038
      const tip = lerp(start, end, limit, 0.026)
      b.face(shade, left, start, tip, lerp(left, end, limit))
      b.face(shade, start, right, lerp(right, end, limit), tip)
    }
    b.beam(0xd36739, a, r, 0.17)
  }
  b.beam(0xe48348, ends[0], ends[1], 0.23)
}
export function column(b: Build, x: number, z: number, y: number, h: number, thick = 0.2) {
  b.post(wood, x, y + h * 0.5, z, thick, h, true)
  b.box(stone, x, y + 0.2, z, thick * 1.65, 0.4, thick * 1.65)
  b.box(teak, x, y + h - 0.09, z, thick * 2.5, 0.18, thick * 2.3)
  b.post(gold, x, y + 0.46, z, thick * 1.4, 0.06)
  b.post(gold, x, y + h - 0.28, z, thick * 1.45, 0.07)
  for (const side of [-1, 1])
    b.beam(wood, [x, y + h - 0.55, z], [x + side * 0.62, y + h - 0.06, z], 0.13)
}
export function lamp(b: Build, x: number, y: number, z: number, h: number) {
  b.post(gold, x, y + h * 0.46, z, 0.078, h * 0.92)
  b.post(0xb57428, x, y + 0.055, z, 0.42, 0.11)
  b.dome(gold, x, y + h * 0.79, z, 0.49, 0.12)
  b.cone(gold, x, y + h * 0.96, z, 0.13, h * 0.23)
  for (const s of [-1, 1]) b.dome(0xffcd59, x + s * 0.19, y + h * 0.86, z, 0.063, 0.14)
}
