import * as T from 'three'
import { coast } from './regions/coast.ts'
import { backwaters } from './regions/backwaters.ts'
import type { Simulation } from '../physics/Simulation.ts'
import { Build, wood, teak, gold, stone } from './build.ts'
import { edge, northEdge, groundHeight, randomSource } from './terrain.ts'
import { crossings, openWater, deck, waterLevel } from './plan.ts'

function surface(scene: T.Scene, clock: T.IUniform<number>, river: boolean) {
  // Trim the surface to wet cells. One continuous mesh joins ocean, estuary and canal.
  const geo = new T.BufferGeometry()
  const coords: number[] = [],
    indices: number[] = [],
    depths: number[] = []
  const xs = river
    ? [-480, -280, -190, -145, ...Array.from({ length: 2 * edge + 1 }, (_, i) => i - edge)]
    : Array.from({ length: 35 }, (_, i) => -51.5 + i * 0.5)
  const zs = river
    ? [-350, ...Array.from({ length: edge + northEdge + 1 }, (_, i) => i - northEdge), 350]
    : Array.from({ length: 27 }, (_, i) => -12.5 + i * 0.5)
  for (const [j, z] of zs.entries())
    for (const [i, x] of xs.entries()) {
      const k = depths.length
      coords.push(x, waterLevel, z)
      depths.push(x < -edge ? 3 : waterLevel - groundHeight(x, Math.max(-northEdge, Math.min(edge, z))))
      if (!i || !j) continue
      const a = k - xs.length - 1
      if (
        river &&
        x > -85 &&
        (!openWater(x - 0.5, z - (z - zs[j - 1]) * 0.5) ||
          Math.max(depths[k], depths[k - 1], depths[a], depths[a + 1]) < -0.08)
      )
        continue
      indices.push(a, k - 1, a + 1, k - 1, k, a + 1)
    }
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  geo.setAttribute('depthBelow', new T.Float32BufferAttribute(depths, 1))
  const mat = new T.MeshLambertMaterial({ side: T.DoubleSide })
  mat.customProgramCacheKey = () => (river ? 'flow' : 'pond')
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.timer = clock
    shader.vertexShader =
      'uniform float timer; attribute float depthBelow; varying vec3 stream;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      stream=vec3(position.xz,depthBelow);
      transformed.y+=.024*sin(position.x*2.2-timer*2.7+position.z)*sin(position.z*3.8+timer);
    `,
      )
    shader.fragmentShader =
      'uniform float timer; varying vec3 stream;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      vec2 q=stream.xy;
      q.x-=timer*${river ? '1.38' : '.09'};
      float wave=sin(q.y*10.+sin(q.x*2.1+q.y*.7)+timer*1.8);
      float ripple=cos(q.x*3.1+sin(q.y*11.+timer)+q.y*31.);
      float surf=(1.-smoothstep(-93.,-84.,stream.x))*(1.-smoothstep(.08,1.1,stream.z));
      float foam=smoothstep(.57,.96,cos(11.*stream.z-2.2*timer+.5*wave))*surf;
      float glint=smoothstep(1.68,1.96,wave+ripple);
      float shore=1.-smoothstep(.0,.19,stream.z+.06*ripple);
      float horizon=pow(1.-abs(normalize(vViewPosition).y),3.);
      vec3 pool=mix(vec3(.092,.43,.34),vec3(.016,.186,.203),smoothstep(.1,1.55,stream.z));
      pool=mix(pool,vec3(.009,.127,.22),smoothstep(1.4,3.,stream.z)*.55);
      float swell=sin(q.x*.43+sin(q.y*.73)+timer*.66);
      pool+=vec3(.19,.32,.39)*horizon + vec3(.015,.034,.043)*(wave+ripple+swell);
      diffuseColor.rgb=mix(pool,vec3(.79,.99,.89),clamp(.51*glint+.87*shore+.82*foam,0.,1.));
    `,
      )
  }
  const mesh = new T.Mesh(geo, mat)
  mesh.receiveShadow = true
  mesh.name = river ? 'Vellara River' : 'Lotus Pond'
  scene.add(mesh)
}

export function waterside(scene: T.Scene, sim: Simulation, clock: T.IUniform<number>) {
  coast(scene, sim)
  backwaters(scene, sim)
  surface(scene, clock, true)
  surface(scene, clock, false)
  for (const { x, z, w, l, name, across } of crossings) {
    const b = new Build(scene, sim, name, x, z, across ? Math.PI / 2 : 0, deck)
    b.box(teak, 0, -0.26, 0, 2 * w, 0.36, 2 * l)
    for (let i = 0; i < 6 * l; i++)
      b.box(
        [0x99512d, 0xb76a39, 0x9f5e38, 0xa35a32][i % 4],
        0,
        -0.042,
        (i + 0.5) / 3 - l,
        w * 2,
        0.102,
        0.322,
      )
    for (const s of [-1, 1]) {
      const x = s * (w - 0.15)
      b.box(wood, x, 1.076, 0, 0.2, 0.15, 2 * l)
      b.box(0xc67935, x, 1.16, 0, 0.21, 0.036, 2 * l)
      b.box(wood, x, 0.26, 0, 0.15, 0.11, 2 * l)
      for (let j = 0; j <= 8; j++) {
        const z = -l + (2 * l * j) / 8
        b.box(teak, x, 0.49, z, 0.215, 1.54, 0.215)
        b.box(gold, x, 1.22, z, 0.253, 0.074, 0.253)
        b.cone(0xb67e33, x, 1.36, z, 0.3, 0.2)
        if (j === 8) continue
        for (const t of [-1, 1])
          b.beam(wood, [x, 0.66 + 0.35 * t, z], [x, 0.66 - 0.35 * t, z + (2 * l) / 8], 0.088)
        if (j % 2 === 1) {
          b.post(stone, x, -1.67, z, 0.58, 3.18, true)
          b.beam(teak, [x, -1.56, z], [x, -0.37, z + 1.6], 0.22)
        }
      }
      for (const t of [-1, 1]) {
        const z = t * (l + 0.65)
        b.box(stone, x, 0.4, z, 0.57, 0.8, 0.57, true)
        b.post(teak, x, 1.84, z, 0.18, 2.21, true)
        b.box(0xffcf6b, x, 3.13, z, 0.38, 0.59, 0.38)
        for (const u of [-1, 1]) {
          b.box(wood, x, 3.13 + 0.32 * u, z, 0.56, 0.08, 0.56)
          for (const v of [-1, 1]) b.box(teak, x + 0.19 * u, 3.13, z + 0.19 * v, 0.043, 0.59, 0.043)
        }
        b.cone(0x834320, x, 3.67, z, 0.88, 0.43)
        b.dome(gold, x, 3.92, z, 0.14, 0.2)
      }
    }
    b.finish()
  }
  const pond = new Build(scene, sim, 'Water lilies', -43, -6, 0, waterLevel + 0.048)
  const rng = randomSource(629)
  for (let i = 0; i < 34; i++) {
    const a = rng() * Math.PI * 2,
      r = 0.23 + rng() * 0.48,
      x = Math.sin(a) * r * 8,
      z = Math.cos(a) * r * 6
    pond.post(i % 2 ? 0x5e892d : 0x478345, x, (0.006 * i) / 34, z, 0.33 + rng() * 0.34, 0.027)
    if (i % 4 === 0)
      for (let k = 0; k < 6; k++)
        pond.dome(
          k % 2 ? 0xff7795 : 0xffd0cf,
          x + 0.086 * Math.sin(k * 1.047),
          0.1,
          z + 0.086 * Math.cos(k * 1.047),
          0.108,
          0.183,
        )
  }
  pond.finish()
}
