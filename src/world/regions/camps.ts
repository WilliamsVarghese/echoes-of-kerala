import type { Scene } from 'three'
import type { Simulation } from '../../physics/Simulation.ts'
import { Build, type XYZ, wood, teak, gold, roof, column } from '../build.ts'
import { height } from '../terrain.ts'
import { hull } from './boats.ts'
import type { Journey } from '../../story/Journey.ts'

function cabin(b: Build, tea: boolean) {
  const wall = tea ? 0xd5bc8c : 0x855235
  for (const side of [-1, 1]) {
    const x = side * 2.63
    b.box(wall, x, 1.2, 0, 0.18, 3.6, 4.6, true)
    b.box(wall, side * 1.9, 1.2, 2.24, 1.6, 3.6, 0.16, true)
    column(b, side * 2.37, 2.84, 0, 3.1)
    for (let i = 0; i < 5; i++) b.box(teak, x * 0.95, 1.27 + i * 0.2, 0, 0.1, 0.135, 1.8)
    b.box(wood, x * 0.9, 0.56, -0.42, 0.48, 1.17, 1.71, true)
    b.box(0xffda91, x * 0.9, 1.16, -0.4, 0.38, 0.032, 0.65)
    for (const z of [-0.75, 0.7]) b.box(gold, x * 0.79, 0.85, z, 0.045, 0.12, 0.1)
  }
  b.box(wall, 0, 1.2, -2.21, 5.3, 3.6, 0.18, true)
  for (let n = 0; n < 13; n++) b.box(wood, n * 0.405 - 2.43, 1.39, -2.09, 0.06, 3.16, 0.075)
  b.box(wood, 0, 2.86, 0, 5.58, 0.22, 4.65, true)
  for (let n = -2; n <= 2; n++) b.box(teak, n * 1.18, 2.81, 0.36, 0.14, 0.19, 5.58)
  roof(b, 0, 3, 0.25, 6.72, 6.41, 1.53, tea ? 0x993d29 : 0x623723)
}
export function camps(scene: Scene, sim: Simulation) {
  const b = new Build(scene, sim, 'Fishing island', -86, -39, 0, 0.84)
  b.dome(0x675748, 0, -1.71, 0, 10.65, 3.27, 10.37)
  b.collider(0, -0.31, 0, 8.85, 0.62, 9.45)
  for (let j = -11; j <= 11; j++) b.box(j % 2 ? wood : 0x874526, 0, -0.086, j * 0.41, 8.85, 0.17, 0.405)
  for (let i = 0; i < 16; i++)
    b.dome(0x584738, 4.24 * Math.sin(i * 2.4), -0.84, 4.5 * Math.cos(i * 2.4), 1.12, 1.38, 1.54)
  cabin(b, false)
  b.finish()
  const estate = new Build(scene, sim, 'Research bungalow', 13, -105.55, 0, 5.41)
  cabin(estate, true)
  // Follow the hillside without raising the floor or adding a lip to the doorway.
  const plank = (x: number, z: number): XYZ => [x, height(13 + x, -105.55 + z) - 5.41 + 0.03, z]
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 12; j++) {
      const x = -2.58 + 0.43 * i,
        z = -2.16 + 0.36 * j
      estate.face(
        j % 2 ? wood : 0x7a4224,
        plank(x, z),
        plank(x, z + 0.356),
        plank(x + 0.43, z + 0.356),
        plank(x + 0.43, z),
      )
    }
  for (const side of [-1, 1]) {
    const x = side * 2.63
    for (let i = 0; i < 5; i++) estate.box(0x245650, x * 0.97, 1.31 + 0.19 * i, 0.09, 0.18, 0.14, 1.92)
    estate.box(0x225344, side * 1.84, 1.43, 2.34, 1.05, 1.25, 0.095)
    for (let i = 0; i < 6; i++) estate.box(wood, side * 1.84, 1 + 0.18 * i, 2.41, 1.14, 0.052, 0.09)
  }
  estate.box(teak, 0, 0.56, -1.63, 3.84, 1.42, 0.67, true)
  for (let i = 0; i < 8; i++)
    estate.box(
      i % 2 ? 0xf1cd85 : 0xbda783,
      -0.19,
      1.29 + i * 0.023,
      -1.65,
      0.67,
      0.022,
      0.45,
      false,
      0.21 * Math.sin(i),
    )
  estate.box(0x413b2f, 1.37, 1.61, -1.65, 0.87, 0.69, 0.63)
  estate.dome(gold, 1.38, 1.57, -1.31, 0.27, 0.27, 0.11)
  estate.finish()
  const boat = new Build(scene, sim, 'Ravi’s canoe', 0, 0, 0, 0)
  hull(boat, 5.4, 1.4, 0x155b52, false, false)
  const canoe = boat.finish()
  const supplies: { mesh: { visible: boolean }; key: string }[] = []
  for (const [x, name] of [
    [-76, 'Coir'],
    [-70, 'Resin'],
  ] as const) {
    const cargo = new Build(scene, sim, name, x, -24)
    for (let i = 0; i < 5; i++)
      cargo.post(name === 'Coir' ? 0xd6a05e : 0x903a25, 0, 0.06 + i * 0.083, 0, 0.48 - i * 0.017, 0.079)
    cargo.post(teak, 0, 0.472, 0, 0.19, 0.06)
    supplies.push({ mesh: cargo.finish(), key: name.toLowerCase() })
  }
  const dock = new Build(scene, sim, 'West jetty', -80, -26, 0, height(-80, -26))
  for (let i = 0; i < 8; i++) dock.box(wood, 0, -0.057, -0.25 * i, 1.68, 0.12, 0.241)
  dock.finish()
  return (q?: Journey) => {
    const outbound = q?.scene === 'outbound',
      inbound = q?.scene === 'inbound'
    const distance = outbound || inbound ? Math.min(1, q!.elapsed / 4.6) : 0
    const t = inbound ? 1 - distance : outbound ? distance : q?.island ? 1 : 0
    for (const { mesh, key } of supplies) mesh.visible = !!q?.done.has('ravi') && !q.done.has(key)
    canoe.visible = !!q
    canoe.position.set(-80 - 5 * t, -0.04, -30.22 - t * 1.23)
    canoe.rotation.y = 1.57
    if (inbound || outbound) {
      canoe.rotation.y = Math.PI / 2 + 0.18 * Math.sin(distance * Math.PI * 2)
      canoe.position.z -= 0.34 * Math.sin(distance * Math.PI)
      canoe.position.y += 0.085 * Math.sin(distance * 17)
    }
    return canoe
  }
}
