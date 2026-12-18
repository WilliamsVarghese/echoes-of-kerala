import * as T from 'three'
import { Build } from '../build.ts'
import { height, randomSource } from '../terrain.ts'
import type { Simulation } from '../../physics/Simulation.ts'
import { falls, teaLine } from './uplandsPlan.ts'

// Distant rows follow the rise of the north ridge. The gap winds up between them.
function tea(scene: T.Scene) {
  const random = randomSource(656)
  const positions: T.Vector3[] = []
  for (let i = 0; i < 17; i++) {
    for (let x = -26; x <= 34; x += 1.13) {
      const z = -111 - i * 2.99 + 3.16 * Math.sin(x * 0.125 + i * 0.115)
      if (Math.abs(x - teaLine(z)) < 2.6) continue
      positions.push(new T.Vector3(x, height(x, z) + 0.42, z))
    }
  }
  const mesh = new T.InstancedMesh(
    new T.DodecahedronGeometry(1),
    new T.MeshLambertMaterial(),
    positions.length,
  )
  const obj = new T.Object3D()
  positions.forEach((p, i) => {
    obj.position.copy(p)
    obj.scale.set(0.95, 0.78 + 0.22 * random(), 0.85)
    obj.rotation.y = random() * Math.PI
    obj.updateMatrix()
    mesh.setMatrixAt(i, obj.matrix)
    mesh.setColorAt(i, new T.Color().setHSL(0.23 + 0.054 * random(), 0.57, 0.19 + 0.08 * random()))
  })
  mesh.name = 'Tea Hills'
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
}
export function highlands(scene: T.Scene, sim: Simulation, clock: T.IUniform<number>) {
  tea(scene)
  const [x, z] = falls
  const base = height(x, z)
  const b = new Build(scene, sim, 'Cascade cliffs', x, z, 0, base)
  const random = randomSource(7283)
  for (let i = -4; i <= 4; i++) {
    const dx = i * 2.75
    const h = 13.2 + random() * 3 - Math.abs(i) * 1.36
    const dz = Math.abs(i) * 0.5 - 2
    const rock = i % 2 ? 0x555145 : 0x454b3d
    b.dome(rock, dx, 0.39 * h, dz, 5.72, h * 1.7, 5.42)
    b.dome(0x52662e, dx, h * 1.13, dz, 5.07, 2.4, 4.14)
    b.collider(dx, h * 0.47, dz, 2.98, h * 1.25, 4.42)
    if (Math.abs(i) >= 2) {
      for (let k = 0; k < 6; k++) {
        const x = dx + 1.4 * (random() - 0.5),
          y = k * 1.84 + 0.27,
          z = dz + 2.14 + random()
        if (y > h) break
        b.dome(k % 2 ? 0x585345 : 0x6d6859, x, y, z, 3.57 + random(), 2.97, 2.42)
        b.dome(0x637533, x, y + 1.07, z + 0.32, 3.01, 0.69, 2.21)
        if (k < 2) b.collider(x, y, z, 2.84, 2.17, 1.81)
        for (let l = 0; l < 6; l++) {
          const u = x + random() * 2 - 1
          b.beam(
            l % 2 ? 0x356032 : 0x50783a,
            [u, y + 1.18, z + 0.94],
            [u + 0.11, y + 0.71 - random() * 1.43, z + 1.24],
            0.071,
          )
        }
      }
    }
  }
  for (let i = 0; i < 28; i++) {
    const a = i * 0.239,
      r = 5.57 + random()
    const dx = r * Math.cos(a),
      dz = 3.58 + r * 0.65 * Math.sin(a)
    b.dome(i % 3 ? 0x675d52 : 0x424437, dx, -0.12, dz, 1.91, 1.34 + random(), 2.02)
    b.collider(dx, 0.18, dz, 1.21, 1, 1.26)
  }
  b.dome(0x347d73, 0, 0.02, 3.7, 11.6, 0.44, 8.1)
  for (let j = 0; j < 95; j++) {
    const x = random() * 7 - 3.5,
      z = 3.83 + random() * 2
    b.dome(j % 2 ? 0xbcdad0 : 0xe2f7ef, x, 0.22 + random() * 0.39, z, 0.85, 0.46 + random() * 0.68, 0.81)
  }
  b.finish()
  // Each ribbon accelerates out from the rock lip. Shader streaks move down the ribbons.
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    fog: true,
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), timer: clock },
    vertexShader: `
      varying vec2 flow;
      #include <fog_pars_vertex>
      void main(){
        flow=uv;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform float timer;
      varying vec2 flow;
      #include <fog_pars_fragment>
      void main(){
        float u=flow.x*68.;
        float t=flow.y*46.+timer*15.;
        float spray=.5+.22*sin(t+3.*sin(u))+.17*sin(t*2.3+u*3.)+.12*sin(u*6.);
        gl_FragColor=vec4(mix(vec3(.08,.32,.34),vec3(.98,1.,.98),spray+.12),1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  })
  for (const [offset, width, h] of [
    [-2.9, 1.25, 10.8],
    [0, 3.32, 13],
    [2.5, 0.79, 11.71],
  ]) {
    const geo = new T.PlaneGeometry(1, 1, 22, 29)
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i),
        t = 0.5 - p.getY(i)
      p.setXYZ(
        i,
        offset + width * u * (1 + t * 0.31),
        h * (1 - t * t),
        0.15 + 3.76 * t + 0.17 * Math.sin(36 * u + t),
      )
    }
    const sheet = new T.Mesh(geo, mat)
    sheet.position.set(x, base, z)
    sheet.name = 'Upper Falls'
    scene.add(sheet)
  }
}
