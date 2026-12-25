import RAPIER from '@dimforge/rapier3d-compat'
import * as T from 'three'
import type { Simulation } from '../../physics/Simulation.ts'
import type { Journey } from '../../story/Journey.ts'
import {
  inscriptions,
  inPalace,
  reflectors,
  pillars,
  pillarOrder,
  beamCount,
  camp,
  hideout,
  markers,
  exhibits,
  recorder,
} from '../../story/kingdom.ts'
import { ground } from '../../story/VillageTrade.ts'
import { Build, gold, stone, teak, wood, roof, type XYZ } from '../build.ts'

// Stretch the cloth between the ridge and the corner ties. Keep the old
// footprint so the recorder, approach path and interaction range stay put.
function canvasShelter(trail: Build, site: T.Vector3, side: number) {
  const { x, y, z } = site
  const cloth = site === camp ? 0xc6aa73 : 0x59644b
  const trim = site === camp ? 0x84613c : 0x313e35
  function point(u: number, v: number): XYZ {
    const loose = Math.sin(Math.PI * v)
    const crease = Math.sin(22 * u + 5 * v) * 0.018 + Math.sin(47 * u - 9 * v) * 0.009
    const bow = Math.sin(Math.PI * u) * (0.072 + 0.045 * loose + crease)
    return [x + side * (u * 1.3 - bow), y + 2.2 - u * 1.84 - bow - 0.09 * u * loose, z + 0.83 - 2.37 * v]
  }
  trail.tiles(8)
  const panels = [0, 0.021, 0.12, 0.24, 0.32, 0.33, 0.43, 0.57, 0.67, 0.68, 0.76, 0.88, 0.979, 1]
  for (let j = 1; j < panels.length; j++) {
    const a = panels[j - 1],
      b = panels[j]
    for (let i = 0; i < 28; i++) {
      const u = i / 28,
        next = (i + 1) / 28
      const shade = b - a < 0.03 || i === 27 ? trim : cloth
      trail.face(shade, point(u, a), point(next, a), point(next, b), point(u, b))
    }
  }
  trail.tiles(0)
  for (const v of [0, 0.5, 1]) {
    const anchor = point(1, v)
    const peg = x + side * 1.73,
      end = anchor[2] + 0.68 * (0.5 - v)
    trail.beam(0xd6bd88, anchor, [peg, y + 0.04, end], 0.016)
    trail.post(teak, peg, y, end, 0.052, 0.26)
    trail.post(gold, peg, y + 0.09, end, 0.064, 0.032)
  }
}

// Build the story set once on first discovery. Keep it out of the overworld
// bake and navigation mesh. The enclosed rooms have their own Rapier floor.
export function kingdomSites(scene: T.Scene, sim: Simulation) {
  let update: ReturnType<typeof createSites> | undefined
  return (q?: Journey) => {
    if (q?.assembled && !update) update = createSites(scene, sim)
    update?.(q?.assembled ? q : undefined)
  }
}

function createSites(scene: T.Scene, sim: Simulation) {
  const jade = 0x277362,
    bronze = 0xa16932
  const court = new T.Group(),
    hall = new T.Group()
  scene.add(court, hall)
  const stonework = new Build(scene, sim, 'Waterway inscriptions', 0, 0, 0, 0)
  const obstacles: RAPIER.Collider[] = []
  function obstacle(x: number, y: number, z: number, w: number, h: number, d: number) {
    obstacles.push(
      sim.world.createCollider(
        RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y + h / 2, z),
      ),
    )
  }
  inscriptions.forEach(({ x, y, z }, i) => {
    obstacle(x, y, z, 0.76, 1.14, 0.25)
    stonework.tiles(10)
    stonework.box(stone, x, y + 0.57, z, 0.76, 1.14, 0.25)
    stonework.box(0x664937, x, y + 1.15, z, 0.86, 0.13, 0.32)
    stonework.tiles(0)
    stonework.dome(bronze, x, y + 0.8, z + 0.13, 0.53, 0.53, 0.07)
    for (let j = 0; j <= i; j++)
      stonework.box(gold, x + (j - i / 2) * 0.12, y + 0.41, z + 0.14, 0.04, 0.15, 0.03)
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4
      const dx =
        i === 0 ? 0.13 * Math.sin(a) : i === 1 ? (k - 3.5) * 0.05 : 0.13 * Math.cos(a / 2 + 1.75)
      const dy =
        i === 0 ? 0.13 * Math.cos(a) : i === 1 ? 0.05 * Math.sin(k * 1.3) : 0.15 * Math.sin(a / 2 + 1.75)
      stonework.dome(0xffdd86, x + dx, y + 0.8 + dy, z + 0.18, 0.068, 0.074, 0.04)
    }
  })
  court.add(stonework.finish())
  const trail = new Build(scene, sim, 'Expedition trail', 0, 0, 0, 0)
  const red = 0xbb3823
  const caseLid = new Build(scene, sim, 'Recorder case lid', 0, 0, 0, 0)
  caseLid.box(teak, 0, 0, 0.27, 0.83, 0.095, 0.54)
  caseLid.box(red, 0, 0.04, 0.27, 0.086, 0.04, 0.56)
  const lid = caseLid.finish()
  lid.position.copy(hideout).add(new T.Vector3(0, 1.04, -0.27))
  court.add(lid)
  for (const site of [camp, hideout]) {
    const { x, y, z } = site
    for (const side of [-1, 1]) {
      const edge = x + side * 1.3
      canvasShelter(trail, site, side)
      trail.beam(teak, [edge, y + 0.32, z + 0.86], [x, y + 2.22, z + 0.86], 0.065)
      trail.beam(teak, [edge, y + 0.32, z - 1.54], [x, y + 2.22, z - 1.54], 0.065)
    }
    trail.beam(teak, [x, y + 2.2, z - 1.54], [x, y + 2.2, z + 1], 0.082)
    trail.box(wood, x, y + 0.35, z, 1.24, 0.7, 0.86)
    obstacle(x, y, z, 1.85, 1.42, 1.42)
    for (const dx of [-0.47, 0.47]) trail.box(bronze, x + dx, y + 0.36, z, 0.07, 0.74, 0.89)
    if (site === camp) {
      trail.box(0xffedc0, x + 0.27, y + 0.714, z, 0.31, 0.02, 0.45, false, -0.25)
      trail.box(0x782c18, x - 0.15, y + 0.764, z, 0.39, 0.13, 0.5, false, 0.12)
      trail.box(gold, x - 0.15, y + 0.834, z, 0.17, 0.014, 0.09)
    } else {
      trail.box(0x313533, x, y + 0.82, z, 0.74, 0.24, 0.48)
      for (const dx of [-0.17, 0.17]) trail.post(0xb7ae8e, x + dx, y + 0.96, z, 0.24, 0.04)
      trail.box(red, x, y + 0.82, z, 0.062, 0.34, 0.5)
    }
  }
  markers.forEach(({ x, y, z }, i) => {
    trail.post(teak, x, y + 0.68, z, 0.085, 1.6)
    for (let j = 0; j < i + 2; j++)
      trail.box(red, x + 0.16, y + 1.38 - j * 0.21, z, 0.42, 0.12, 0.1, false, -0.22 * j)
    obstacle(x, y, z, 0.1, 1.48, 0.1)
  })
  court.add(trail.finish())
  // Keep the temporary roofs out of the permanent camera BVH. The two
  // switchable Rapier volumes below provide camera and player collision.
  const refuge = new (class extends Build {
    override panel() {}
  })(scene, sim, 'Forest refuge', 0, 0, 0, 0)
  for (const { x, y, z } of [ground(37, -74), ground(43, -74)]) {
    refuge.box(stone, x, y - 0.22, z, 4.1, 0.88, 3.44)
    refuge.box(0xd1ae77, x, y + 1.25, z, 3.94, 2.25, 3.1)
    obstacle(x, y, z, 4.1, 3.16, 3.44)
    refuge.box(teak, x, y + 1.15, z + 1.56, 1.02, 1.92, 0.16)
    for (const d of [-1, 1]) {
      refuge.box(wood, x + d * 1.29, y + 1.45, z + 1.56, 0.79, 0.88, 0.1)
      for (let j = 0; j < 5; j++)
        refuge.box(jade, x + d * 1.29, y + 1.16 + j * 0.145, z + 1.63, 0.65, 0.088, 0.08)
      refuge.post(teak, x + d * 1.77, y + 1.12, z + 1.84, 0.12, 2.36)
    }
    roof(refuge, x, y + 2.32, z, 4.86, 4.45, 1.25)
  }
  court.add(refuge.finish())
  const b = new Build(scene, sim, 'Royal water palace', 0, 0, 0, 0)
  const volume = (x: number, y: number, z: number, w: number, h: number, d: number) => {
    b.box(stone, x, y, z, w, h, d, true)
  }
  b.tiles(10)
  volume(64, -6.2, -71, 12, 0.4, 28)
  volume(64, -1.8, -71, 12, 0.4, 28)
  for (const x of [58, 70]) volume(x, -4, -71, 0.4, 4, 28)
  for (const z of [-57, -85]) volume(64, -4, z, 12, 4, 0.4)
  b.tiles(0)
  for (let i = 0; i < 14; i++) {
    const z = -58 - i * 2
    b.box(0x70412b, 64, -2.06, z, 12, 0.18, 0.22)
    b.box(bronze, 64, -5.99, z, 2.3, 0.025, 0.042)
    for (const x of [62.85, 65.15]) b.box(gold, x, -5.99, z, 0.044, 0.025, 2)
    for (const x of [58.4, 69.6]) {
      b.post(teak, x, -4, z, 0.46, 4)
      for (const y of [-5.75, -2.3]) b.post(bronze, x, y, z, 0.58, 0.14)
      b.dome(jade, x, -4, z, 0.48, 0.64, 0.48)
    }
  }
  for (const z of [-67, -73, -79]) {
    for (const x of [60.36, 67.64]) volume(x, -4, z, 4.72, 4, 0.42)
    volume(64, -2.5, z, 2.6, 1, 0.42)
    for (const x of [62.7, 65.3]) b.box(gold, x, -4.4, z, 0.09, 3.2, 0.55)
  }
  b.post(teak, 64, -5.63, -62, 0.84, 0.74, true)
  b.post(gold, 64, -5.24, -62, 0.89, 0.05)
  b.box(jade, 64, -4.5, -57.24, 2.2, 3, 0.15)
  for (let i = 0; i < 4; i++) b.box(bronze, 64, -5.92 + i * 0.14, -57.95 + i * 0.18, 2.35, 0.14, 0.21)
  const mirrors = reflectors.map((p) => {
    b.post(bronze, p.x, -5.32, p.z, 0.23, 1.36, true)
    const m = new Build(scene, sim, 'Polished bronze', 0, 0, 0, 0)
    m.box(gold, 0, 0, 0, 1.03, 1.15, 0.08)
    m.box(0x96dbdb, 0, 0, 0, 0.92, 1.04, 0.1)
    const mirror = m.finish()
    mirror.position.copy(p).y += 1.4
    hall.add(mirror)
    return mirror
  })
  const caps = pillars.map((p, i) => {
    b.post(stone, p.x, -5, p.z, 0.68, 2, true)
    for (let j = 0; j <= i; j++) b.post(gold, p.x, -5.25 + j * 0.26, p.z, 0.75, 0.115)
    const lamp = new T.Mesh(
      new T.OctahedronGeometry(0.27),
      new T.MeshStandardMaterial({ color: jade, emissive: 0xffbc46 }),
    )
    lamp.position.copy(p).y += 2.21
    hall.add(lamp)
    return lamp
  })
  const key = new Build(scene, sim, 'Royal key case', 60, -59, 0, -6)
  key.box(wood, 0, 0.6, 0.41, 0.65, 0.45, 0.37)
  key.post(gold, 0, 0.85, 0.41, 0.18, 0.05)
  key.box(gold, 0.17, 0.85, 0.41, 0.29, 0.05, 0.049)
  const box = key.finish()
  hall.add(box)
  b.post(teak, 60, -5.35, -61.5, 0.58, 1.3, true)
  b.dome(gold, 60, -4.6, -61.5, 0.42, 0.42)
  b.dome(jade, 69.72, -4.6, -60.6, 0.31, 1.11, 1.11)
  const ray = new T.Line(
    new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(15), 3)),
    new T.LineBasicMaterial({ color: 0xffdc64, toneMapped: false }),
  )
  ray.frustumCulled = false
  hall.add(ray)
  let last = -1
  function reflect(bits: number) {
    if (bits === last) return
    last = bits
    const n = beamCount(bits),
      path = ray.geometry
    path.attributes.position.setXYZ(0, 60, -4.6, -61.5)
    mirrors.forEach((m, i) => {
      m.rotation.y = bits & (1 << i) ? -Math.PI / 4 : Math.PI / 4
      path.attributes.position.setXYZ(i + 1, ...m.position.toArray())
    })
    const [x, z] = [
      [58.3, -64.5],
      [62.8, -66.8],
      [58.3, -60.6],
      [69.65, -60.6],
    ][n]
    path.attributes.position.setXYZ(Math.min(n + 2, 4), x, -4.6, z)
    path.attributes.position.needsUpdate = true
    path.setDrawRange(0, Math.min(n + 3, 5))
  }
  for (const x of [60, 68]) {
    b.box(teak, x, -5.55, -70, 1.45, 0.9, 0.92, true)
    for (let i = 0; i < 7; i++) {
      b.box(
        x === 60 ? bronze : 0xdbc690,
        x,
        -5.08 + i * 0.038,
        -70,
        1.11,
        0.033,
        0.54,
        false,
        0.06 * Math.sin(i),
      )
      b.box(wood, x, -5.08 + i * 0.038, -69.72, 0.22, 0.02, 0.02)
    }
  }
  const objects = new Build(scene, sim, 'Royal collection', 0, 0, 0, 0)
  for (const [i, { x, z }] of exhibits.entries()) {
    b.box(teak, x, -5.6, z, 1.48, 0.8, 0.86, true)
    b.box(bronze, x, -5.21, z, 1.52, 0.06, 0.89)
    if (i < 4) royalTreasure(objects, i, x, -6, z)
    else {
      b.box(wood, x, -4.93, z, 0.82, 0.52, 0.48)
      b.box(teak, x, -4.83, z + 0.23, 0.85, 0.28, 0.09)
      b.box(gold, x, -4.9, z + 0.28, 0.11, 0.14, 0.05)
    }
  }
  const collection = objects.finish()
  hall.add(collection)
  b.box(wood, recorder.x, -5.53, recorder.z, 1.7, 0.94, 0.87, true)
  b.post(0x393733, recorder.x, -5, recorder.z, 0.51, 0.14)
  b.post(gold, recorder.x, -4.92, recorder.z, 0.15, 0.03)
  hall.add(b.finish())
  const emblem = new Build(scene, sim, 'Royal emblem', 64, -62, 0, -6)
  emblem.dome(jade, 0, 1, 0, 0.54, 0.54, 0.09)
  for (let i = 0; i < 8; i++)
    emblem.dome(
      gold,
      0.17 * Math.sin(i * 0.785),
      1 + 0.17 * Math.cos(i * 0.785),
      0.06,
      0.119,
      0.119,
      0.054,
    )
  const seal = emblem.finish()
  hall.add(seal)
  const doors = ['royalDoor', 'vaultDoor', 'secretDoor'].map((id, i) => {
    const z = -67 - 6 * i
    const door = new Build(scene, sim, id, 64, z, 0, -6)
    door.box(teak, 0, 1.5, 0, 2.56, 3, 0.34)
    for (const x of [-1, 0, 1]) door.box(bronze, x, 1.5, 0, 0.08, 3, 0.38)
    for (const y of [0.24, 2.76]) door.box(gold, 0, y, 0, 2.56, 0.075, 0.4)
    door.dome(jade, 0, 1.48, 0.21, 0.87, 0.87, 0.12)
    door.box(gold, 0, 1.48, 0.29, 0.32, 0.32, 0.056, false, 0.78)
    const mesh = door.finish()
    hall.add(mesh)
    const body = sim.world.createCollider(
      RAPIER.ColliderDesc.cuboid(1.28, 1.5, 0.17).setTranslation(64, -4.5, z),
    )
    return { id, mesh, body }
  })
  const sealPool = new T.Mesh(
    new T.RingGeometry(0.73, 0.93, 48),
    new T.MeshBasicMaterial({ color: 0x70ffe0 }),
  )
  sealPool.rotation.x = -Math.PI / 2
  sealPool.position.set(64, -5.975, -73)
  hall.add(sealPool)
  const glow = new T.PointLight(0xffc074, 14, 9)
  hall.add(glow)
  return (q?: Journey) => {
    const p = sim.feet
    const below = inPalace(p.x, p.y, p.z) || q?.scene === 6 || q?.scene === 7
    court.visible = !!q && !below
    lid.rotation.x = q?.done.has('case') ? -1.65 : 0
    collection.visible = q?.choice === undefined || q.choice === 0
    if (obstacles[0].isEnabled() !== !!q) for (const body of obstacles) body.setEnabled(!!q)
    hall.visible = !!q && below
    sealPool.visible = !!q?.done.has('vaultDoor')
    glow.position.set(64, -2.9, q?.scene === 6 || q?.scene === 7 ? -62 : p.z)
    seal.visible = !q?.done.has('emblem')
    reflect(q?.mirrors ?? 0)
    caps.forEach(
      (cap, i) =>
        (cap.material.emissiveIntensity = pillarOrder.indexOf(i) < (q?.pillars ?? 0) ? 1.6 : 0.04),
    )
    box.visible = !!q?.done.has('pillars') && !q.done.has('royalKey')
    for (const { id, mesh, body } of doors) {
      mesh.visible = !q?.done.has(id)
      if (body.isEnabled() !== mesh.visible) body.setEnabled(mesh.visible)
    }
  }
}

export function royalTreasure(objects: Build, i: number, x: number, y: number, z: number) {
  const bronze = 0xa16932,
    jade = 0x277362,
    red = 0xbb3823
  if (i === 0) {
    for (let j = 0; j < 24; j++)
      objects.post(
        j % 3 ? bronze : gold,
        x + 0.16 * ((j % 7) - 3),
        y + 0.84 + 0.04 * Math.floor(j / 7),
        z + 0.21 * Math.sin(j * 0.89),
        0.18,
        0.048,
      )
  } else if (i === 1) {
    objects.dome(jade, x, y + 1.19, z, 0.99, 0.95, 0.54)
    for (let j = -8; j <= 8; j++)
      objects.dome(gold, x + 0.047 * j, y + 1 + 0.006 * j * j, z + 0.25, 0.085, 0.089)
    objects.dome(gold, x, y + 0.92, z + 0.25, 0.14, 0.16)
  } else if (i === 2) {
    for (let j = 0; j < 10; j++)
      objects.box(0xe7c47b, x, y + 0.85 + j * 0.042, z, 1.12, 0.035, 0.43, false, 0.08 * Math.sin(j))
    for (const dx of [-0.36, 0.36]) objects.box(red, x + dx, y + 1.05, z, 0.063, 0.47, 0.51)
  } else if (i === 3) {
    objects.cone(stone, x, y + 1.36, z, 0.72, 1.32)
    objects.dome(stone, x, y + 2, z, 0.43, 0.48)
    objects.cone(gold, x, y + 2.35, z, 0.49, 0.39)
    for (const dx of [-0.45, 0.45]) {
      objects.beam(stone, [x, y + 1.64, z], [x + dx, y + 1.59, z], 0.19)
      objects.post(gold, x + dx, y + 1.71, z, 0.26, 0.09)
    }
  }
}
