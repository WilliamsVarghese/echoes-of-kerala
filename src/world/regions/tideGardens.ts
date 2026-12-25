import * as T from 'three'
import type { Simulation } from '../../physics/Simulation.ts'
import type { Journey } from '../../story/Journey.ts'
import { Build, gold, stone, teak, wood } from '../build.ts'
import { randomSource } from '../terrain.ts'
import { arch, columns, paths, shrines, tideLevel } from './tidePlan.ts'
import { royalTreasure } from './kingdom.ts'
import { tideWater } from './tideWater.ts'
import { slopes } from '../../render/ripples.ts'

const tau = Math.PI * 2
const jade = 0x22776d

// The gardens are a memory of the collection. Only this scene is drawn while
// the seal is active. Its meshes are built once, on the first visit.
export function tideGardens(sim: Simulation) {
  const scene = new T.Scene()
  scene.name = 'Tide Gardens'
  scene.fog = new T.FogExp2(0x326e80, 0.027)
  scene.background = new T.Color(0x163650)
  const light = new T.DirectionalLight(0xffe1ad, 2.3)
  light.position.set(-18, tideLevel + 32, 14)
  light.target.position.y = tideLevel
  Object.assign(light.shadow.camera, { left: -29, right: 29, top: 29, bottom: -29, near: 0.5, far: 76 })
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.normalBias = 0.035
  light.shadow.bias = -0.0002
  light.shadow.mapSize.set(1024, 1024)
  scene.add(light, light.target, new T.HemisphereLight(0xaddfff, 0x508486, 1.24))
  const random = randomSource(138)
  const b = new Build(scene, sim, 'Tide Gardens', 0, 0, 0, tideLevel)
  const cliffs = new Build(scene, sim, 'Cascade cliffs', 0, 0, 0, tideLevel)
  const props = new Build(scene, sim, 'Treasures in the seal', 0, 0, 0, tideLevel)
  const root = new T.Group()
  root.position.y = tideLevel
  scene.add(root)
  function mesh(g: T.BufferGeometry, m: T.Material, x: number, y: number, z: number) {
    const o = new T.Mesh(g, m)
    o.position.set(x, y, z)
    root.add(o)
    return o
  }
  const amber = new T.MeshBasicMaterial({ color: new T.Color(4, 1.6, 0.26) })
  const mint = new T.MeshBasicMaterial({ color: new T.Color(0.28, 3, 2.35) })
  const halo = new T.TorusGeometry(1, 0.03, 6, 56)
  const globes: T.Vector3[] = []
  function lamp(x: number, y: number, z: number) {
    b.post(teak, x, y + 0.3, z, 0.14, 0.59)
    b.post(gold, x, y + 0.58, z, 0.34, 0.08)
    b.cone(teak, x, y + 0.99, z, 0.48, 0.32)
    globes.push(new T.Vector3(x, y + 0.73, z))
  }
  // Stone causeways divide the shallow pool. Leave the edges open for wading.
  b.box(0x1c554b, 0, -0.1, 0, 47, 0.2, 47)
  for (const [x, z, w, d] of paths) {
    b.tiles(10)
    const n = Math.ceil(w / 1.28),
      m = Math.ceil(d / 1.28)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++)
        b.box(
          [0x948473, 0xb6a488, 0x9f917f, 0xa79884][Math.floor(random() * 4)],
          x - w / 2 + ((i + 0.5) * w) / n,
          0.045,
          z - d / 2 + ((j + 0.5) * d) / m,
          w / n - 0.016,
          0.23,
          d / m - 0.016,
        )
    b.tiles(0)
    if (w === d) continue
    for (const sign of [-1, 1]) {
      const sx = w > d ? 0 : sign * (w / 2 - 0.13),
        sz = w > d ? sign * (d / 2 - 0.13) : 0
      b.box(gold, x + sx, 0.169, z + sz, sx ? 0.065 : w, 0.018, sz ? 0.065 : d)
      const count = Math.floor(Math.max(w, d) / 4)
      for (let j = 0; j < count; j++) {
        const t = (j + 0.5) / count - 0.5
        lamp(x + sx + (sx ? 0 : t * w), 0.16, z + sz + (sz ? 0 : t * d))
      }
    }
  }
  function post(x: number, z: number) {
    b.post(teak, x, 2, z, 0.42, 3.7)
    for (const h of [0.35, 0.64, 3.25, 3.56]) {
      b.box(wood, x, h, z, 0.63, 0.24, 0.63)
      b.post(gold, x, h + 0.14, z, 0.67, 0.07)
    }
  }
  function canopy(x: number, z: number, y: number, span: number, height: number) {
    b.box(teak, x, y - 0.09, z, span, 0.2, span)
    b.box(gold, x, y - 0.17, z, span + 0.04, 0.055, span + 0.04)
    const corner = (i: number, r: number, h: number): [number, number, number] => [
      x + Math.sign(Math.sin((i * Math.PI) / 2 + Math.PI / 4)) * r,
      h,
      z + Math.sign(Math.cos((i * Math.PI) / 2 + Math.PI / 4)) * r,
    ]
    for (let i = 0; i < 4; i++) {
      const a = corner(i, span / 2, y),
        c = corner(i + 1, span / 2, y)
      b.tiles(4)
      b.face(0xa64224, a, c, [x, y + height, z])
      b.tiles(0)
      b.beam(gold, a, [x, y + height, z], 0.12)
      for (let j = 1; j < 6; j++) {
        const radius = span * 0.5 * (1 - j / 6)
        b.beam(
          0x842d18,
          corner(i, radius, y + (height * j) / 6),
          corner(i + 1, radius, y + (height * j) / 6),
          0.085,
        )
      }
    }
  }
  const marks = shrines.map(({ at: { x, z } }, i) => {
    for (const [dx, dz] of columns) post(x + dx, z + dz)
    canopy(x, z, 3.94, 6.6, 1.64)
    canopy(x, z, 5.08, 3.8, 1.56)
    b.cone(gold, x, 6.94, z, 0.48, 1.1)
    b.box(stone, x, 0.62, z, 1.6, 0.92, 1.06)
    b.box(gold, x, 1.06, z, 1.7, 0.075, 1.15)
    b.box(jade, x, 1.1, z, 1.62, 0.04, 1.09)
    royalTreasure(props, i, x, 0.32, z)
    const disc = mesh(halo, amber, x, 2.99, z)
    disc.scale.setScalar(0.39)
    const ring = mesh(halo, amber, x, 0.18, z)
    ring.rotation.x = -Math.PI / 2
    ring.scale.setScalar(1.4)
    return { ring, disc }
  })
  // The arch, the four shrine seals and the great lotus share the same light.
  for (const s of [-1, 1]) post(s * 1.85, arch.z)
  b.box(teak, 0, 3.88, arch.z, 5.1, 0.46, 0.8)
  b.box(gold, 0, 4.1, arch.z, 5.3, 0.09, 0.9)
  const portal = mesh(halo, mint, 0, 1.96, arch.z)
  portal.scale.set(1.53, 1.78, 1)
  for (let i = 0; i < 4; i++) b.post(i % 2 ? gold : jade, 0, 0.25 + i * 0.23, 0, 4.5 - i * 0.5, 0.25)
  const petal = new T.SphereGeometry(1, 12, 8)
  const petals = new T.InstancedMesh(
    petal,
    new T.MeshStandardMaterial({ color: 0xff879c, emissive: 0x86102f }),
    20,
  )
  const dummy = new T.Object3D()
  for (let i = 0; i < 20; i++) {
    const a = (i * tau) / 10 + (i >= 10 ? 0.32 : 0),
      r = i >= 10 ? 0.6 : 1
    dummy.rotation.set(i >= 10 ? 0.38 : 1, a, 0, 'YXZ')
    dummy.position.set(r * Math.sin(a), i >= 10 ? 1.73 : 1.36, r * Math.cos(a))
    dummy.scale.set(0.37, 1.14, 0.21)
    dummy.updateMatrix()
    petals.setMatrixAt(i, dummy.matrix)
  }
  root.add(petals)
  const heart = mesh(new T.OctahedronGeometry(0.55), amber, 0, 3, 0)
  const sun = mesh(halo, amber, 0, 3, 0)
  sun.scale.setScalar(1.19)
  const glow = new T.PointLight(0xffad54, 35, 10)
  glow.position.set(0, 3, 0)
  root.add(glow)
  const beacon = new T.PointLight(0xffbd56, 19, 7)
  root.add(beacon)
  const lanterns = new T.InstancedMesh(petal, amber, globes.length)
  globes.forEach((p, i) =>
    lanterns.setMatrixAt(i, new T.Matrix4().makeScale(0.13, 0.18, 0.13).setPosition(p)),
  )
  root.add(lanterns)
  // A ring of weathered cliffs with hanging roots and broad-leaf plants.
  // Fold along the midrib, taper at both ends and droop toward the tip.
  const frond = new T.PlaneGeometry(1, 1, 2, 7)
  const vertices = frond.attributes.position
  for (let i = 0; i < vertices.count; i++) {
    const u = vertices.getX(i),
      v = vertices.getY(i) + 0.5
    vertices.setXYZ(i, u * Math.sin(Math.PI * v) ** 0.65, v * (1.65 - v), v * v - 0.19 * Math.abs(u))
  }
  frond.computeVertexNormals()
  const leaves = new T.InstancedMesh(
    frond,
    new T.MeshStandardMaterial({ roughness: 0.78, side: T.DoubleSide }),
    1600,
  )
  let index = 0
  for (let i = 0; i < 80; i++) {
    const sign = i % 4 < 2 ? -1 : 1,
      t = Math.floor(i / 4) * 2.4 - 23
    const x = i % 2 ? sign * 25 : t,
      z = i % 2 ? t : sign * 25,
      h = 5 + random() * 10
    cliffs.dome(0x455c55, x, h * 0.32, z, 6.9, h * 1.65, 6.9)
    cliffs.dome(0x193f46, x * 1.35, 6, z * 1.35, 14, 16 + random() * 33, 14)
    b.dome(0x276340, x, h, z, 7, 4, 7)
    for (let j = 0; j < 4; j++) {
      const u = x * 0.91 + random(),
        v = z * 0.91 + random()
      b.beam(0x437a38, [u, h, v], [u - 0.27, h * random(), v + 0.18], 0.065)
    }
    for (let j = 0; j < 20; j++) {
      const a = random() * tau
      dummy.position.set(x * 0.91, j < 12 ? 0 : h * 0.8, z * 0.91)
      dummy.rotation.set(random() * 0.65 - 0.55, a, 0, 'YXZ')
      dummy.scale.set(0.65 + random() * 0.45, 1.3 + random() * 2.2, 1.6 + random())
      dummy.updateMatrix()
      leaves.setMatrixAt(index, dummy.matrix)
      leaves.setColorAt(
        index++,
        new T.Color().setHSL(0.24 + 0.13 * random(), 0.55, 0.16 + 0.2 * random()),
      )
    }
  }
  root.add(leaves)
  // Notched pads and two tiers of cupped petals, batched across the pond.
  const pads = new T.InstancedMesh(
    new T.CircleGeometry(1, 28, 0.16, tau - 0.32),
    new T.MeshStandardMaterial({ roughness: 0.38 }),
    290,
  )
  const blossoms = new T.InstancedMesh(
    frond,
    new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.65 }),
    97 * 12,
  )
  pads.count = blossoms.count = 0
  root.add(pads, blossoms)
  for (let i = 0; i < 290; i++) {
    const x = random() * 41 - 20.5,
      z = random() * 41 - 20.5
    if (paths.some(([u, v, w, d]) => Math.abs(x - u) < w / 2 + 0.4 && Math.abs(z - v) < d / 2 + 0.4))
      continue
    const radius = 0.13 + random() * 0.28
    dummy.position.set(x, 0.1 + 0.002 * (i % 5), z)
    dummy.rotation.set(-Math.PI / 2, i * 2.4, 0, 'YXZ')
    dummy.scale.set(radius, radius * 0.87, 1)
    dummy.updateMatrix()
    pads.setMatrixAt(pads.count, dummy.matrix)
    pads.setColorAt(
      pads.count++,
      new T.Color().setHSL(0.24 + 0.034 * Math.sin(i), 0.5, 0.11 + radius * 0.16),
    )
    if (i % 3 === 0) {
      const tint = new T.Color(i % 2 ? 0xff86ac : 0xffe2b8)
      for (let j = 0; j < 12; j++) {
        if (j === 6) tint.lerp(new T.Color(0xfff4cf), 0.45)
        dummy.rotation.set(j < 6 ? -0.12 : -0.7, i + (j * tau) / 6 + (j < 6 ? 0 : 0.52), 0, 'YXZ')
        dummy.scale.set(0.09, 0.14, 0.13)
        dummy.updateMatrix()
        blossoms.setMatrixAt(blossoms.count, dummy.matrix)
        blossoms.setColorAt(blossoms.count++, tint)
      }
    }
  }
  cliffs.finish().castShadow = false
  b.finish()
  props.finish()
  const time = { value: 0 }
  const updateWater = tideWater(root, time)
  // Light from the opening above the northern rock face catches the falling water.
  const falls = new T.ShaderMaterial({
    uniforms: { time, slopes },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v; uniform float time; uniform sampler2D slopes;
    void main(){
      vec2 flow=texture2D(slopes,vec2(v.x*1.8,v.y*.31+time*.21)).rg;
      float strands=texture2D(slopes,vec2(v.x*4.+.027*flow.x,v.y*.19+time*.095)).r;
      float mist=exp(-v.y*9.);
      float a=.12+.41*flow.y+.27*strands+mist;
      gl_FragColor=vec4(mix(vec3(.19,.48,.55),vec3(.76,.95,1.),strands*.5+mist*.5),
        a*smoothstep(0.,.24,min(v.x,1.-v.x))*(1.-smoothstep(.68,1.,v.y)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
  for (const s of [-1, 1]) mesh(new T.PlaneGeometry(3.6, 10), falls, s * 6, 5, -21.45)
  const glowMap = new T.DataTexture(new Uint8Array(64 * 64 * 4), 64, 64)
  for (let i = 0; i < 4096; i++) {
    const r = Math.hypot((i % 64) - 31.5, Math.floor(i / 64) - 31.5) / 32
    glowMap.image.data.set([255, 255, 255, 255 * Math.max(0, 1 - r) ** 2], 4 * i)
  }
  glowMap.magFilter = T.LinearFilter
  glowMap.needsUpdate = true
  const glints = new T.BufferGeometry().setFromPoints(globes)
  root.add(
    new T.Points(
      glints,
      new T.PointsMaterial({
        map: glowMap,
        color: 0xffac43,
        transparent: true,
        opacity: 0.64,
        blending: T.AdditiveBlending,
        depthWrite: false,
        size: 2.8,
      }),
    ),
  )
  const motes = new T.BufferGeometry(),
    points = []
  for (let i = 0; i < 420; i++) points.push(40 * random() - 20, random() * 6, 40 * random() - 20)
  motes.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const fireflies = new T.Points(
    motes,
    new T.PointsMaterial({
      color: 0xffdf81,
      size: 0.16,
      map: glowMap,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  root.add(fireflies)
  const shadow = mesh(
    new T.PlaneGeometry(1.35, 1.35),
    new T.MeshBasicMaterial({
      map: glowMap,
      color: 0x0b1814,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
    0,
    0,
    0,
  )
  shadow.rotation.x = -Math.PI / 2
  return {
    scene,
    update(t: number, q: Journey, p: T.Vector3, shadows: number, quality: number) {
      updateWater(quality)
      light.castShadow = shadows > 0
      time.value = t
      fireflies.rotation.y = t * 0.019
      fireflies.position.y = 0.25 * Math.sin(t)
      shadow.position.set(p.x, p.y - tideLevel + 0.004, p.z)
      shadow.visible = sim.grounded
      heart.rotation.y = t
      heart.position.y = 3 + Math.sin(t * 2) * 0.15
      sun.rotation.y = t * 0.34
      heart.material = q.done.has('sculpture') ? mint : amber
      beacon.position.set(0, 2, arch.z)
      marks.forEach(({ disc, ring }, i) => {
        const { id, at } = shrines[i]
        disc.rotation.y = t
        ring.visible = disc.visible = q.done.has(id) || q.current.id === id
        ring.material = disc.material = q.done.has(id) ? mint : amber
        if (q.current.id === id) beacon.position.set(at.x, 2.7, at.z)
      })
    },
  }
}
