import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {
  Bicycle,
  axle,
  wheelRadius,
  crankLength,
  crankY,
  crankZ,
  saddleY,
  saddleZ,
  barZ,
  barY,
  sweep,
  gripWidth,
} from './Bicycle.ts'

type XYZ = [number, number, number]
const frame = 0xd44e21,
  rubber = 0x201e1c,
  chrome = 0xb7cac9,
  brass = 0xf7b448,
  leather = 0x733a20,
  black = 0x2a3639
const yAxis = new T.Vector3(0, 1, 0)
const paint = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.25, roughness: 0.48 })

// Bake decorative parts once. Only wheels, fork and drivetrain move independently.
class Parts {
  private parts: T.BufferGeometry[] = []
  add(color: number, g: T.BufferGeometry, pos: XYZ) {
    const piece = g.index ? g.toNonIndexed() : g
    piece.translate(...pos)
    piece.deleteAttribute('uv')
    const tint = new T.Color(color)
    const buffer = new Float32Array(piece.attributes.position.count * 3)
    for (let j = 0; j < buffer.length; j += 3) tint.toArray(buffer, j)
    piece.setAttribute('color', new T.BufferAttribute(buffer, 3))
    this.parts.push(piece)
  }
  tube(c: number, r: number, a: XYZ, b: XYZ) {
    const u = new T.Vector3(...a),
      v = new T.Vector3(...b),
      axis = v.clone().sub(u)
    const g = new T.CylinderGeometry(r, r, axis.length(), 9)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(yAxis, axis.normalize()))
    this.add(c, g, u.lerp(v, 0.5).toArray())
  }
  ring(c: number, r: number, t: number, pos: XYZ, arc = Math.PI * 2) {
    this.add(c, new T.TorusGeometry(r, t, 8, 48, arc).rotateY(Math.PI / 2), pos)
  }
  oval(c: number, pos: XYZ, w: number, h: number, d: number) {
    this.add(c, new T.SphereGeometry(1, 16, 10).scale(w, h, d), pos)
  }
  finish(parent: T.Object3D, name: string) {
    const mesh = new T.Mesh(mergeGeometries(this.parts), paint)
    this.parts.forEach((g) => g.dispose())
    this.parts = []
    mesh.castShadow = mesh.receiveShadow = true
    mesh.name = name
    parent.add(mesh)
    return mesh
  }
}
function wheel(parent: T.Group, z: number) {
  const p = new Parts()
  p.ring(rubber, wheelRadius - 0.027, 0.027, [0, 0, 0])
  p.ring(0xe3c798, 0.321, 0.016, [0, 0, 0])
  p.ring(chrome, 0.302, 0.009, [0, 0, 0])
  p.tube(chrome, 0.028, [-0.08, 0, 0], [0.08, 0, 0])
  for (let i = 0; i < 24; i++) {
    const angle = (i * Math.PI) / 12
    p.tube(
      chrome,
      0.0028,
      [i % 2 ? 0.025 : -0.025, 0, 0],
      [0, 0.304 * Math.sin(angle), 0.304 * Math.cos(angle)],
    )
  }
  p.add(0xffa82f, new T.BoxGeometry(0.015, 0.025, 0.074), [0, 0.25, 0])
  const hub = p.finish(parent, 'Wheel')
  hub.position.set(0, wheelRadius, z)
  return hub
}

export class BikeView {
  readonly root = new T.Group()
  readonly fork = new T.Group()
  readonly front: T.Mesh
  readonly rear: T.Mesh
  readonly crank: T.Mesh
  private readonly pedals: T.Mesh[] = []
  private readonly stand: T.Mesh
  constructor() {
    this.root.name = 'Arjun’s roadster'
    this.fork.position.z = -axle
    this.root.add(this.fork)
    this.rear = wheel(this.root, axle)
    this.front = wheel(this.fork, 0)
    const p = new Parts()
    const bb: XYZ = [0, crankY, crankZ],
      seat: XYZ = [0, 0.825, 0.156]
    p.tube(chrome, 0.019, seat, [0, saddleY - 0.02, saddleZ])
    p.tube(frame, 0.027, bb, seat)
    p.tube(frame, 0.029, bb, [0, 0.703, -0.454])
    p.tube(frame, 0.022, seat, [0, 0.865, -0.425])
    p.tube(frame, 0.036, [0, 0.695, -0.456], [0, 0.897, -0.414])
    p.tube(brass, 0.029, [0, 0.786, 0.15], [0, 0.822, 0.157])
    p.tube(brass, 0.027, [0, 0.83, 0.076], [0, 0.84, -0.049])
    p.oval(leather, [0, saddleY - 0.035, saddleZ + 0.037], 0.102, 0.045, 0.128)
    p.oval(leather, [0, saddleY - 0.034, saddleZ - 0.073], 0.06, 0.037, 0.108)
    p.ring(frame, 0.381, 0.019, [0, 0.35, axle], Math.PI)
    for (const s of [-1, 1]) {
      const hub: XYZ = [s * 0.075, 0.35, axle]
      p.tube(frame, 0.015, bb, hub)
      p.tube(frame, 0.014, hub, seat)
      p.tube(chrome, 0.008, hub, [s * 0.087, 0.78, 0.765])
      p.tube(black, 0.012, [s * 0.087, 0.78, 0.765], [s * 0.087, 0.78, 0.347])
      p.tube(black, 0.007, [0.09, 0.35 + s * 0.049, axle], [0.09, crankY + s * 0.101, crankZ])
    }
    for (let i = 0; i < 6; i++)
      p.tube(black, 0.009, [-0.09, 0.78, 0.36 + i * 0.079], [0.09, 0.78, 0.36 + i * 0.079])
    p.ring(black, 0.053, 0.012, [0.09, 0.35, axle])
    p.oval(0xfc2c0f, [0, 0.742, 0.775], 0.056, 0.032, 0.018)
    p.finish(this.root, 'Vellara steel frame')
    p.tube(black, 0.011, [-0.047, 0.34, 0.21], [-0.247, 0.012, 0.3])
    this.stand = p.finish(this.root, 'Kickstand')
    const base = barZ + axle
    p.ring(frame, 0.381, 0.018, [0, 0.35, 0], Math.PI)
    for (const s of [-1, 1]) {
      p.tube(frame, 0.017, [s * 0.069, 0.35, 0], [s * 0.038, 0.711, 0.107])
      p.tube(chrome, 0.015, [0, barY - 0.058, base], [s * 0.223, barY, base + sweep])
      p.tube(
        leather,
        0.024,
        [s * 0.215, barY, base + sweep],
        [s * (gripWidth + 0.055), barY, base + sweep],
      )
      p.tube(
        chrome,
        0.008,
        [s * 0.221, barY - 0.025, base + sweep],
        [s * 0.34, barY - 0.048, base - 0.013],
      )
    }
    p.tube(chrome, 0.021, [0, 0.856, 0.138], [0, barY - 0.053, base])
    p.oval(brass, [-0.18, barY + 0.017, base + sweep], 0.036, 0.029, 0.036)
    p.oval(black, [0, 0.933, 0.011], 0.073, 0.073, 0.089)
    p.oval(0xffe899, [0, 0.938, -0.059], 0.062, 0.062, 0.025)
    p.finish(this.fork, 'Fork and handlebars')
    p.ring(chrome, 0.1, 0.013, [0.09, 0, 0])
    p.tube(black, 0.029, [-0.118, 0, 0], [0.118, 0, 0])
    for (const s of [-1, 1]) {
      p.tube(chrome, 0.014, [s * 0.112, 0, 0], [s * 0.112, s * crankLength, 0])
      p.tube(chrome, 0.01, [s * 0.112, s * crankLength, 0], [s * 0.179, s * crankLength, 0])
    }
    this.crank = p.finish(this.root, 'Chainring')
    this.crank.position.set(0, crankY, crankZ)
    for (const side of [-1, 1]) {
      p.add(black, new T.BoxGeometry(0.111, 0.028, 0.101), [0, 0, 0])
      p.add(brass, new T.BoxGeometry(0.088, 0.014, 0.106), [0, 0, 0])
      const pedal = p.finish(this.crank, 'Pedal')
      pedal.position.set(side * 0.157, side * crankLength, 0)
      this.pedals.push(pedal)
    }
  }
  update(bike: Bicycle, anchor: T.Vector3, facing = -bike.yaw) {
    this.root.position.copy(bike.mode === 'riding' || bike.mode === 'stopping' ? anchor : bike.position)
    this.root.rotation.set(bike.pitch, bike.blend === 1 ? facing : -bike.yaw, bike.lean, 'YXZ')
    this.fork.rotation.y = -bike.steer
    this.front.rotation.x = this.rear.rotation.x = -bike.wheel
    this.crank.rotation.x = -bike.crank
    this.pedals.forEach((p) => (p.rotation.x = bike.crank))
    this.stand.visible = bike.mode === 'parked'
  }
}
