import * as T from 'three'
import type { Simulation } from '../../physics/Simulation.ts'
import type { Journey } from '../../story/Journey.ts'
import { Build, gold, stone, teak, wood } from '../build.ts'
import { randomSource } from '../terrain.ts'
import { arch, columns, paths, shrines, tideLevel } from './tidePlan.ts'
import { royalTreasure } from './kingdom.ts'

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
  for (let i = 0; i < 290; i++) {
    const x = random() * 41 - 20.5,
      z = random() * 41 - 20.5
    if (paths.some(([u, v, w, d]) => Math.abs(x - u) < w / 2 + 0.4 && Math.abs(z - v) < d / 2 + 0.4))
      continue
    b.post(0x459554, x, 0.097, z, 0.25 + random() * 0.57, 0.022)
    if (i % 3 === 0) b.dome(i % 2 ? 0xff9fba : 0xffdea6, x, 0.19, z, 0.23, 0.21)
  }
  cliffs.finish().castShadow = false
  b.finish()
  props.finish()
  const time = { value: 0 }
  const water = mesh(
    new T.PlaneGeometry(46, 46),
    new T.ShaderMaterial({
      uniforms: { time },
      vertexShader: `varying vec3 p; void main(){p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 p; uniform float time;
   void main(){
     vec2 q=p.xz;
     float r=length(q);
     vec2 p2=q+vec2(.09*sin(q.y*4.+time),.12*sin(q.x*4.-time));
     float ripples=sin(8.*r-time*1.6+sin(q.x*3.))+sin(p2.y*17.+time+sin(p2.x*7.+time))+.45*sin(dot(p2,vec2(19.,8.))+time);
     float fresnel=pow(1.-abs(normalize(cameraPosition-p).y),3.);
     vec3 col=mix(vec3(.003,.045,.055),vec3(.025,.16,.185),.3+.11*ripples+.48*fresnel);
     col+=vec3(.14,.28,.27)*smoothstep(1.91,2.45,ripples);
     col+=vec3(.83,.33,.07)*exp(-.32*r)*(.98+ripples*.24);
     float pier=length(abs(q)-vec2(13.,10.));
     col*=.67+.33*smoothstep(3.6,7.,pier+.23*ripples);
     gl_FragColor=vec4(col,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,
    }),
    0,
    0.082,
    0,
  )
  water.rotation.x = -Math.PI / 2
  // Light from the opening above the northern rock face catches the falling water.
  const falls = new T.ShaderMaterial({
    uniforms: { time },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v; uniform float time;
    void main(){
      float x=v.x*46.+.35*sin(v.y*9.+time);
      float streaks=sin(x)*sin(x*.6+1.)+.35*sin(x*4.);
      float flow=sin(19.*v.y+time*4.+7.*sin(x));
      float mist=exp(-v.y*9.);
      float a=.38+.18*streaks+.09*flow+mist;
      gl_FragColor=vec4(.45,.87,1.,a*smoothstep(0.,.18,min(v.x,1.-v.x))*(1.-smoothstep(.68,1.,v.y)));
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
      size: 0.056,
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
    update(t: number, q: Journey, p: T.Vector3, shadows: number) {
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
