import { livingSpace } from './livingSpace.ts'
import { createGuest, type loadGuest } from './guest.ts'
import RAPIER from '@dimforge/rapier3d-compat'
import * as T from 'three'
import type { Simulation } from '../../physics/Simulation.ts'
import { Build, column, gold, lamp, roof, stone, teak, wood, type XYZ } from '../build.ts'
import { studySite } from '../plan.ts'

const { x, z, floor } = studySite
const front = -2.85
const desk = 2.12
const combination = '123'

function furnish(b: Build) {
  // A woven runner with a double border and short tassels.
  b.box(0x862e21, 0, 0.012, -0.42, 2.34, 0.018, 3.56)
  for (const side of [-1, 1]) {
    for (const inset of [0.08, 0.17]) {
      b.box(0xe8ae58, side * (1.17 - inset), 0.024, -0.42, 0.032, 0.006, 3.39)
      b.box(0xe8ae58, 0, 0.024, -0.42 + side * (1.78 - inset), 2.16, 0.006, 0.032)
    }
    for (let i = -13; i <= 13; i++)
      b.box(0xd39f5c, i * 0.083, 0.01, -0.42 + side * 1.82, 0.036, 0.012, 0.1)
    for (const d of [-1, 1]) b.post(teak, side * 1.12, 0.42, desk + d * 0.3, 0.12, 0.84)
  }
  // Keep the writing desk between a bookcase and the shuttered window.
  const u = 2.49
  b.box(teak, u, 1.1, 2.57, 1.14, 2.2, 0.54, true)
  b.box(wood, u, 0.34, 2.27, 1.03, 0.56, 0.07)
  b.dome(gold, u, 0.39, 2.19, 0.09, 0.09)
  for (let j = 0; j < 4; j++) {
    b.box(wood, u, 0.7 + j * 0.5, 2.39, 1.22, 0.06, 0.55)
    if (j === 3) break
    for (let k = -4; k <= 4; k++) {
      const h = 0.29 + 0.04 * ((k + 5 + j) % 4)
      const at = u + 0.115 * k
      b.box(
        [0x245450, 0x893322, 0xbb843b, 0x503627][(k + 4 + j) % 4],
        at,
        0.73 + j * 0.5 + h / 2,
        2.22,
        0.105,
        h,
        0.21,
      )
      b.box(gold, at, 0.8 + j * 0.5, 2.106, 0.095, 0.018, 0.01)
    }
  }
  b.box(wood, 0, 0.85, desk, 2.68, 0.11, 0.96)
  b.collider(0, 0.45, desk, 2.68, 0.9, 0.96)
  b.box(teak, 0, 0.69, desk, 2.36, 0.2, 0.73)
  lamp(b, 0.04, 0.91, desk, 0.58)
  for (let i = 0; i < 4; i++)
    b.box(
      i % 2 ? 0x883927 : 0x2c554a,
      -0.85,
      0.953 + i * 0.086,
      desk,
      0.49,
      0.083,
      0.34,
      false,
      i * 0.11,
    )
  // The folded note sits on a dark writing mat.
  const bow = 0.72
  b.box(0x234239, bow, 0.913, desk, 1.04, 0.014, 0.66)
  for (const side of [-1, 1]) {
    const v = desk + side * 0.12
    b.face(
      0xffe7b4,
      [bow - side * 0.44, 1.14, desk],
      [bow - side * 0.24, 0.92, v],
      [bow + side * 0.24, 0.92, v],
      [bow + side * 0.44, 1.14, desk],
    )
    b.face(0xfff3cb, [bow + side * 0.19, 1.04, v], [bow, 1.34, desk], [bow - side * 0.19, 1.04, v])
  }
  b.box(teak, 0, 1.98, 2.8, 2.3, 1.29, 0.1)
  b.box(gold, 0, 1.98, 2.73, 2.14, 1.14, 0.05)
  // A small framed backwater sunset above the writing desk.
  b.box(0xf39b65, 0, 1.98, 2.695, 2.06, 1.06, 0.04)
  const rim = (a: number): XYZ => [0.28 + 0.177 * Math.cos(a), 2.15 + 0.177 * Math.sin(a), 2.66]
  for (let i = 0; i < 24; i++)
    b.face(0xffdf92, [0.28, 2.15, 2.66], rim((i * Math.PI) / 12), rim(((i + 1) * Math.PI) / 12))
  for (const side of [-1, 1]) {
    b.face(0x855366, [side * 1.02, 2.28, 2.64], [0, 1.85, 2.64], [side * 1.02, 1.85, 2.64])
    b.face(0x315854, [side * 1.02, 2.12, 2.63], [-side * 0.4, 1.85, 2.63], [side * 1.02, 1.85, 2.63])
  }
  b.box(0x367570, 0, 1.66, 2.64, 2.06, 0.42, 0.022)
  for (let i = 0; i < 7; i++)
    b.box(0xf4b467, 0.27 + 0.05 * Math.sin(i * 5), 1.5 + 0.056 * i, 2.62, 0.12 + i * 0.028, 0.014, 0.008)
  const ink = 0x223635
  b.beam(ink, [-0.84, 1.6, 2.6], [-0.54, 2.29, 2.6], 0.046)
  for (const side of [-1, 1]) {
    for (const [length, rise, drop] of [
      [0.21, 0.04, 0.24],
      [0.35, 0.15, 0.16],
      [0.39, 0.24, 0.04],
      [0.21, 0.34, -0.07],
    ]) {
      const leaf = (t: number, width: number): XYZ => [
        -0.54 + side * length * t,
        2.29 + t * (rise - (rise + drop) * t) + width,
        2.59,
      ]
      for (let i = 0; i < 5; i++) {
        const t = i / 5
        b.face(ink, leaf(t, 0), leaf(t + 0.2, 0), leaf(t + 0.2, -0.045 * (1 - t)), leaf(t, -0.047))
      }
    }
  }
  b.face(ink, [-1.02, 1.46, 2.59], [-1.02, 1.72, 2.59], [-0.22, 1.46, 2.59])
}

export function study(scene: T.Scene, sim: Simulation, load?: typeof loadGuest) {
  const guest = createGuest(sim, load)
  scene.add(guest.root)
  const b = new Build(scene, sim, 'Teak', x, z, 0, floor)
  // A sloping sill joins the raised floor to the existing hillside without
  // levelling terrain or leaving a step the character controller can't climb.
  b.box(stone, 0, -0.43, -0.54, 7.14, 0.8, 7.18)
  b.tiles(6)
  for (let i = 0; i < 26; i++)
    b.box(
      [0x91553a, 0x81432b, 0x884d32][i % 3],
      0,
      -0.04,
      -4.13 + ((i + 0.5) * 7.18) / 26,
      7.18,
      0.08,
      7.18 / 26 - 0.004,
    )
  b.tiles(0)
  b.collider(0, -0.41, -0.54, 7.14, 0.82, 7.18)
  const run = 1.65,
    rise = 0.38
  b.face(stone, [-1.4, 0, -4.13], [1.4, 0, -4.13], [1.4, -rise, -4.13 - run], [-1.4, -rise, -4.13 - run])
  const slope = -Math.atan2(rise, run)
  sim.world.createCollider(
    RAPIER.ColliderDesc.cuboid(1.4, 0.08, Math.hypot(run, rise) / 2)
      .setTranslation(
        x,
        floor - rise / 2 - 0.08 * Math.cos(slope),
        z - 4.13 - run / 2 - 0.08 * Math.sin(slope),
      )
      .setRotation(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), slope)),
  )
  const wall = 0xffefc2
  b.box(wall, 0, 1.64, 2.95, 7, 3.28, 0.2, true)
  // Leave a pocket deep enough for the panel and lock to slide behind the shutters.
  b.box(wall, 0, 2.89, front - 0.07, 1.8, 0.78, 0.4, true)
  for (const s of [-1, 1]) {
    b.box(wall, s * 3.4, 1.64, 0, 0.2, 3.28, 5.9, true)
    b.box(wall, s * 2.2, 1.64, front - 0.07, 2.6, 3.28, 0.4, true)
    b.box(0x843827, s * 2.2, 0.17, front - 0.07, 2.62, 0.34, 0.43)
    column(b, s * 3, -3.8, 0, 3.18, 0.23)
    b.box(teak, s * 0.91, 1.25, front - 0.07, 0.15, 2.5, 0.46)
    b.box(teak, s * 2.14, 1.59, -3.15, 1.35, 1.49, 0.11)
    for (let j = 0; j < 7; j++) b.box(0x216a68, s * 2.14, 1.04 + j * 0.18, -3.23, 1.17, 0.136, 0.09)
    b.box(wood, s * 2.14, 0.84, -3.23, 1.53, 0.11, 0.27)
    b.box(teak, s * 3.24, 0.14, 0, 0.14, 0.28, 5.83)
  }
  for (const v of [-2.57, -0.9, 0.9, 2.57]) b.box(wood, 0, 3.12, v, 6.8, 0.18, 0.14)
  b.box(teak, 0, 2.54, front - 0.07, 2.13, 0.19, 0.49)
  roof(b, 0, 3.32, -0.5, 8.6, 8.2, 1.56)
  furnish(b)
  livingSpace(b)
  b.post(teak, 0, 2.97, 0.54, 0.035, 0.5)
  b.cone(gold, 0, 2.72, 0.54, 0.78, 0.25)
  b.finish()
  const globe = new T.Mesh(
    new T.SphereGeometry(0.14, 16, 10),
    new T.MeshBasicMaterial({ color: 0xffedbe }),
  )
  globe.position.set(x, floor + 2.54, z + 0.54)
  const light = new T.PointLight(0xffd7a0, 14, 5.3, 1.8)
  light.position.copy(globe.position)
  light.visible = false
  scene.add(globe, light)

  // The sliding leaf has a movable Rapier collider, never a permanent BVH
  // panel. This also lets the camera follow the player through the opening.
  const leaf = new Build(scene, sim, 'Door', 0, 0, 0, 0)
  leaf.box(teak, 0, 1.24, 0, 1.78, 2.48, 0.1)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      leaf.box(wood, 0.41 * s, 0.46 + j * 0.78, -0.055, 0.7, 0.68, 0.05)
      leaf.box(0x854527, 0.41 * s, 0.46 + j * 0.78, -0.084, 0.54, 0.52, 0.032)
    }
    leaf.dome(gold, 0.69 * s, 1.14, -0.14, 0.1, 0.1)
  }
  leaf.box(teak, 0, 1.18, -0.14, 0.47, 0.27, 0.09)
  for (const i of [-1, 0, 1]) leaf.post(gold, 0.13 * i, 1.18, -0.2, 0.098, 0.16)
  const door = leaf.finish()
  const solid = sim.world.createCollider(RAPIER.ColliderDesc.cuboid(0.89, 1.24, 0.055))
  let open = false,
    slide = 0,
    digits = 0
  const inRoom = (px: number, pz: number) => Math.abs(px - x) < 3.4 && pz > z + front && pz < z + 2.95
  // Allow the capsule (0.32 m) and the door's half-depth (0.055 m).
  const inOpening = (px: number, pz: number) =>
    Math.abs(px - x) < 1.05 && Math.abs(pz - z - front) < 0.38
  function atDoor() {
    const p = sim.feet
    // You can close it behind you immediately after crossing the sill.
    return (
      sim.grounded &&
      Math.abs(p.y - floor) < 0.32 &&
      Math.abs(p.z - z - front) < 1.55 &&
      Math.abs(p.x - x) < 1.05
    )
  }
  function position() {
    door.position.set(x + 1.86 * T.MathUtils.smoothstep(slide, 0, 1), floor, z + front)
    solid.setTranslation({ x: door.position.x, y: floor + 1.24, z: door.position.z })
  }
  position()
  return {
    guest: guest.root,
    atGuest: guest.nearby,
    get savedOpen() {
      return open || inRoom(sim.feet.x, sim.feet.z) ? open : undefined
    },
    restore(px: number, pz: number, savedOpen?: boolean) {
      guest.restore(px, pz)
      digits = 0
      // Older saves had no door state and always resumed open inside.
      open = savedOpen ?? inRoom(px, pz)
      slide = Number(open || inOpening(px, pz))
      position()
    },
    tick(dt: number) {
      guest.tick(dt)
      const p = sim.feet
      if (digits && !atDoor()) digits = 0
      light.visible = p.distanceToSquared(light.position) < 18 ** 2
      if (Math.abs(p.x - x) > 4 || Math.abs(p.z - z) > 5.8) open = false
      // Defer closing while occupied, including if Arjun walks into the
      // opening mid-slide. Resume once he clears either side.
      const retract = open || (slide > 0 && inOpening(p.x, p.z))
      const next = T.MathUtils.clamp(slide + (retract ? dt : -dt) * 1.8, 0, 1)
      if (next !== slide) {
        slide = next
        position()
      }
    },
    atBoat() {
      const p = sim.feet
      const dz = p.z - z
      // The two interaction areas overlap at the corner of the desk.
      // Prefer talking beside her, but keep the full front edge readable.
      if (dz < 0.95 && guest.nearby()) return false
      return (
        sim.grounded &&
        Math.abs(p.y - floor) <= 0.32 &&
        Math.abs(p.x - x) <= 1.25 &&
        dz > desk - 2 &&
        dz < desk + 0.4
      )
    },
    // Keep only the matching prefix length. A fresh first digit always
    // starts a retry, with no dialog or key echo.
    tryKey(key: string) {
      if (!atDoor()) {
        digits = 0
        return false
      }
      const digit = /^(?:Digit|Numpad)([0-9])$/.exec(key)?.[1]
      digits = digit === combination[digits] ? digits + 1 : digit === combination[0] ? 1 : 0
      if (digits < combination.length) return false
      digits = 0
      open = !open
      return true
    },
  }
}
