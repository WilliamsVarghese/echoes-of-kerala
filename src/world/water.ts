import { slopes } from '../render/ripples.ts'
import { palette } from '../render/palette.ts'
import { landscapeNoise } from '../render/landscape.ts'
import * as T from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { coast } from './regions/coast.ts'
import { backwaters } from './regions/backwaters.ts'
import type { Simulation } from '../physics/Simulation.ts'
import { Build, wood, teak, gold, stone } from './build.ts'
import { edge, northEdge, groundHeight, randomSource } from './terrain.ts'
import { crossings, openWater, deck, waterLevel, channel, riverRadius, roadMargin } from './plan.ts'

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
  const mat = new T.MeshPhysicalMaterial({
    side: T.DoubleSide,
    transparent: true,
    roughness: 0.17,
    envMapIntensity: 1.42,
    metalness: 0,
    ior: 1.333,
    forceSinglePass: true,
  })
  const mesh = new T.Mesh(geo, mat)
  const mirror = {
    waterMirror: { value: null as T.Texture | null },
    mirrorMatrix: { value: new T.Matrix4() },
    waterReflection: { value: false },
  }
  if (river) {
    // The winding mesh shares one level. Use a virtual plane just for
    // the reflected camera and project its image onto the rippling surface.
    const plane = new Reflector(new T.PlaneGeometry(1, 1), {
      textureWidth: 512,
      textureHeight: 320,
      multisample: 0,
      clipBias: 0.001,
    })
    plane.rotation.x = -Math.PI / 2
    plane.position.y = waterLevel
    plane.updateMatrixWorld()
    const local = plane.matrixWorld.clone().invert()
    const projection = (plane.material as T.ShaderMaterial).uniforms.textureMatrix
    const forward = new T.Vector3()
    mesh.onBeforeRender = (renderer, world, camera, geometry, material, group) => {
      mirror.waterReflection.value = false
      const { x, y, z } = camera.position
      if (
        palette.fidelity.value <= 2 ||
        y <= waterLevel ||
        y > 22 ||
        !renderer.extensions.has('EXT_color_buffer_float')
      )
        return
      camera.getWorldDirection(forward)
      let near = false
      for (let distance = 0; distance <= 32 && !near; distance += 4) {
        for (const side of [-0.7, 0, 0.7]) {
          const px = x + distance * (forward.x - side * forward.z),
            pz = z + distance * (forward.z + side * forward.x)
          if (openWater(px, pz)) {
            near = true
            break
          }
        }
      }
      if (!near) return
      mesh.visible = false
      try {
        plane.onBeforeRender(renderer, world, camera, geometry, material, group)
      } finally {
        mesh.visible = true
      }
      mirror.mirrorMatrix.value.multiplyMatrices(projection.value, local)
      mirror.waterMirror.value = plane.getRenderTarget().texture
      mirror.waterReflection.value = true
    }
    mat.addEventListener('dispose', () => {
      plane.dispose()
      plane.geometry.dispose()
    })
  }
  mat.customProgramCacheKey = () => (river ? 'flow' : 'pond')
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.waterQuality = palette.fidelity
    Object.assign(shader.uniforms, mirror)
    shader.uniforms.slopes = slopes
    shader.uniforms.timer = clock
    shader.uniforms.ripples = { value: landscapeNoise }
    shader.vertexShader =
      'uniform float timer; attribute float depthBelow; varying vec3 stream;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      stream=vec3(position.xz,depthBelow);
      transformed.y+=smoothstep(.06,1.,depthBelow)*(.033*sin(position.x*1.92-timer*1.92+position.z)*sin(position.z*2.38+timer)+.021*cos(position.x*.6+timer*1.3));
    `,
      )
    shader.fragmentShader =
      'uniform sampler2D ripples,slopes,waterMirror; uniform bool waterReflection; uniform mat4 mirrorMatrix; uniform float timer,waterQuality; varying vec3 stream;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      vec2 q=stream.xy;
      q.x-=timer*${river ? '1.38' : '.09'};
      vec2 motion=vec2(timer*.018,-timer*.008);
      float wind=texture2D(ripples,q*.019+motion).r;
      float wave=texture2D(ripples,q*vec2(.066,.191)+wind*.081+motion).r*2.-1.;
      float ripple=texture2D(ripples,q*vec2(.14,.47)-motion+wave*.09).r*2.-1.;
      float surf=(1.-smoothstep(-93.,-84.,stream.x))*(1.-smoothstep(.08,1.1,stream.z));
      float foam=smoothstep(.57,.96,cos(11.*stream.z-2.2*timer+.5*wave))*surf;
      float glint=smoothstep(1.08,1.72,wave+ripple);
      float shore=1.-smoothstep(.0,.19,stream.z+.06*ripple);
      vec2 flowA=texture2D(slopes,q*.082+motion*.51).rg-.5;
      vec2 flowB=waterQuality>=1.?texture2D(slopes,vec2(-q.y,q.x)*.136-motion).gr-.5:vec2(0.);
      if(waterQuality>=2.)flowB+=.51*(texture2D(slopes,stream.xy*.311+motion*.66).rg-.5);
      vec3 rippleN=normalize(vec3(.16*flowA.x+.106*flowB.x+.048*wave,1.,.21*flowA.y+.09*flowB.y+.038*ripple));
      float facing=abs(dot(normalize(vViewPosition),mat3(viewMatrix)*rippleN));
      float horizon=.02+.98*pow(clamp(1.-facing,0.,1.),5.);
      diffuseColor.a=mix(.36,.96,smoothstep(.0,1.11,stream.z))+horizon*.18;
      diffuseColor.a=clamp(diffuseColor.a,.0,1.);
      vec3 pool=mix(vec3(.054,.163,.102),vec3(.012,.057,.065),smoothstep(.1,1.55,stream.z));
      pool=mix(pool,vec3(.009,.104,.167),smoothstep(1.4,3.,stream.z)*.55);
      float swell=sin(q.x*.43+sin(q.y*.73)+timer*.66);
      pool+=vec3(.09,.165,.22)*horizon*(.6+.34*wind+.33*wave)+vec3(.018,.035,.045)*(wave+ripple+.26*swell);
      pool+=vec3(.34,.25,.128)*glint*.38;
      pool*=.72+.32*smoothstep(0.,1.55,stream.z);
      diffuseColor.rgb=mix(pool,vec3(.79,.99,.89),clamp(.28*glint+.87*shore+.82*foam,0.,1.));
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      // Distort the HDR environment with two independent ripple directions.

      normal=normalize(mix(normal,mat3(viewMatrix)*rippleN,.84));
    `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          'float roughnessFactor=(waterQuality<1.?.32:waterQuality<2.?.13:.075)+wind*.094+.25*shore;',
        )
        .replace(
          '#include <opaque_fragment>',
          `
          if(waterReflection){
            vec4 clip=mirrorMatrix*vec4(stream.x,${waterLevel},stream.y,1.);
            vec2 projected=clip.xy/max(.001,clip.w);
            vec2 uv=projected+vec2(.038,.095)*rippleN.xz;
            float bounds=1.-smoothstep(.44,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
            vec3 reflected=texture2D(waterMirror,clamp(uv,.001,.999)).rgb;
            outgoingLight=mix(outgoingLight,reflected*vec3(.82,.96,.97),bounds*(.25+.58*horizon)*(1.-shore));
          }
          #if NUM_DIR_LIGHTS > 0
            vec3 reflectedRay=reflect(-normalize(vViewPosition),normal);
            float sunPath=max(0.,dot(reflectedRay,directionalLights[0].direction));
            outgoingLight+=directionalLights[0].color*(.075*pow(sunPath,28.)+.58*pow(sunPath,320.))*(1.-shore);
          #endif
          #include <opaque_fragment>`,
        )
  }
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
  const bank = randomSource(411)
  for (let start = -78; start < 90; start += 28) {
    const stones = new Build(scene, sim, 'River stones', start, 0, 0, 0)
    for (let i = 0; i < 44; i++) {
      const x = start + bank() * 28
      const z = channel(x) + (i % 2 ? 1 : -1) * riverRadius(x) * (0.69 + bank() * 0.2)
      const y = groundHeight(x, z)
      if (roadMargin(x, z) < 1 || y > waterLevel + 0.56 || y < waterLevel - 0.45) continue
      const r = 0.18 + bank() * 0.53
      stones.tiles(10)
      stones.dome(i % 2 ? stone : 0x44483b, x - start, y + 0.04, z, r, 0.65 * r, r * 0.89)
      stones.tiles(0)
      if (y < waterLevel - 0.14)
        for (let k = 0; k < 5; k++)
          stones.post(
            0x51742c,
            x - start + 0.66 * bank(),
            waterLevel + 0.045,
            z + bank() - 0.5,
            0.115 + bank() * 0.182,
            0.013,
          )
    }
    stones.finish()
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
