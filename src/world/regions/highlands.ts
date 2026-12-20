import { canopyMaterial } from '../canopy.ts'
import * as T from 'three'
import { landscapeNoise } from '../../render/landscape.ts'
import { Build } from '../build.ts'
import { height, randomSource } from '../terrain.ts'
import type { Simulation } from '../../physics/Simulation.ts'
import { falls, teaLine, teaRow } from './uplandsPlan.ts'

// Distant rows follow the rise of the north ridge. The gap winds up between them.
function tea(scene: T.Scene) {
  const random = randomSource(656)
  // Pruned tea forms long contour hedges with a darker skirt, sunlit
  // picking surface and a clear central route up the mountain.
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const profile = [
    [-0.88, -0.12, 0.36],
    [-0.96, 0.58, 0.54],
    [-0.69, 0.96, 0.96],
    [0, 1.07, 1.09],
    [0.7, 0.95, 0.92],
    [0.95, 0.66, 0.64],
    [0.89, -0.12, 0.31],
  ]
  function cap(first: number, end: boolean) {
    for (let j = 1; j < profile.length - 1; j++)
      indices.push(first, first + j + Number(!end), first + j + Number(end))
  }
  for (let row = 0; row < 17; row++) {
    const hue = 0.214 + 0.034 * random()
    let connected = false
    for (let x = -26; x <= 34; x += 0.65) {
      const z = teaRow(row, x)
      if (Math.abs(x - teaLine(z)) < 2.55) {
        if (connected) cap(positions.length / 3 - profile.length, true)
        connected = false
        continue
      }
      if (!connected) cap(positions.length / 3, false)
      const h = height(x, z) + 0.19 * random() - 0.11 + 0.086 * Math.sin(4.71 * x + row * 3.8),
        tint = new T.Color().setHSL(hue, 0.54, 0.27 + 0.043 * random())
      for (const [j, [offset, y, shade]] of profile.entries()) {
        const p = positions.length / 3
        const oz = z + offset * (0.91 + 0.09 * Math.cos(x * 4 + row)) + 0.27 * (random() - 0.5)
        positions.push(x, y < 0 ? Math.min(h, height(x, oz)) - 0.12 : h + y + 0.084 * random(), oz)
        colors.push(tint.r * shade, tint.g * shade, tint.b * shade)
        if (j && connected) {
          const a = p - profile.length
          indices.push(a - 1, a, p, p, p - 1, a - 1)
        }
      }
      connected = true
    }
    if (connected) cap(positions.length / 3 - profile.length, true)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo, canopyMaterial(true))
  mesh.name = 'Tea Hills'
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
}
export function highlands(scene: T.Scene, sim: Simulation, clock: T.IUniform<number>) {
  tea(scene)
  const [x, z] = falls
  const base = height(x, z)
  const b = new Build(scene, sim, 'Cascade cliffs', x, z, 0, base)
  const random = randomSource(7283),
    stone = randomSource(987)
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
        const hRock = 2.22 + stone() * 1.95
        b.dome(k % 2 ? 0x585345 : 0x6d6859, x, y, z, 3.57 + random(), hRock, 2.23 + stone() * 0.74)
        if (stone() < 0.76)
          b.dome(
            0x637533,
            x + stone() - 0.5,
            y + hRock * 0.34,
            z + 0.32,
            1.63 + stone() * 1.47,
            0.37 + stone() * 0.41,
            1.88,
          )
        b.dome(
          0x665d48,
          x + 1.1 * stone() - 0.67,
          y - 0.56,
          z + 1.01,
          0.78 + stone(),
          0.92 + 1.23 * stone(),
          0.74 + stone() * 0.55,
        )
        if (k < 2) b.collider(x, y, z, 2.84, 2.17, 1.81)
        for (let l = 0; l < 6; l++) {
          const u = x + random() * 2 - 1
          const length = random() * 1.43
          if (stone() < 0.71) continue
          b.beam(
            l % 2 ? 0x356032 : 0x50783a,
            [u, y + 1.18, z + 0.94],
            [u + 0.11, y + 0.71 - length, z + 1.24],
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
  b.finish()
  // Continuous churning plunge pool. Foam travels out from the impact zone.
  const pool = new T.Mesh(
    new T.CircleGeometry(1, 64).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ roughness: 0.28, side: T.DoubleSide }),
  )
  pool.position.set(x, base + 0.19, z + 3.7)
  pool.scale.set(5.77, 1, 4.01)
  pool.material.onBeforeCompile = (s) => {
    s.uniforms.foamTime = clock
    s.uniforms.churn = { value: landscapeNoise }
    s.vertexShader =
      'varying vec2 basin; uniform float foamTime;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n basin=position.xz;')
    s.fragmentShader =
      'varying vec2 basin; uniform float foamTime;uniform sampler2D churn;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
    vec2 centre=basin-vec2(0.,.07);
    float r=length(centre*vec2(.8,1.5));
    vec2 direction=centre/max(.01,r);
    vec2 q=vec2(atan(centre.y,centre.x)*.159155,r*.31-foamTime*.076);
    float turbulence=texture2D(churn,basin*.087+vec2(.0,-.08)*foamTime).r;
    float froth=texture2D(churn,q+vec2(.0,turbulence*.024)).r;
    float veil=1.-smoothstep(.31,.96,r-.16*turbulence);
    float bubbles=veil*smoothstep(.19,.64,.41*turbulence+froth*.65+.31*veil-.17*r);
    diffuseColor.rgb=mix(vec3(.021,.115,.104),vec3(.83,.96,.93),bubbles);
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          'normal=normalize(normal+mat3(viewMatrix)*vec3(direction.x,0.,direction.y)*(.15*sin(r*64.-foamTime*8.)+.24*(froth-.5)));',
        )
  }
  scene.add(pool)
  // Mist above the plunge pool. All droplets share one draw call.
  const mist = new T.BufferGeometry()
  const seeds = Float32Array.from({ length: 480 }, () => random())
  mist.setAttribute('position', new T.BufferAttribute(seeds, 3))
  const spray = new T.Points(
    mist,
    new T.ShaderMaterial({
      uniforms: { time: clock },
      depthWrite: false,
      transparent: true,
      vertexShader: `
     uniform float time;
     varying float fade;
     void main(){
       float t=fract(position.y+time*(.32+.27*position.z));
       vec3 p=vec3((position.x-.5)*(6.+4.*t),.35+2.7*t,3.8+1.92*position.z+1.4*t);
       vec4 mv=modelViewMatrix*vec4(p,1.);
       fade=.39*sin(3.14159*t)*(1.-smoothstep(22.,60.,-mv.z));
       gl_Position=projectionMatrix*mv;
       gl_PointSize=clamp((260.+680.*t)/max(1.,-mv.z),1.,96.);
     }`,
      fragmentShader: `varying float fade; void main(){
      float v=1.-smoothstep(.0,.5,length(gl_PointCoord-.5));
      gl_FragColor=vec4(.83,.96,.97,v*v*fade);
    }`,
    }),
  )
  spray.position.set(x, base, z)
  mist.boundingSphere = new T.Sphere(new T.Vector3(0, 2, 5), 7)
  scene.add(spray)
  // Each ribbon accelerates out from the rock lip. Shader streaks move down the ribbons.
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    fog: true,
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      timer: clock,
      noiseMap: { value: landscapeNoise },
    },
    vertexShader: `
      uniform float timer;
      varying vec2 flow;
      #include <fog_pars_vertex>
      void main(){
        flow=uv;
        vec3 sheet=position;
        sheet.z+=.07*sin(uv.x*16.+uv.y*13.+timer*8.);
        vec4 mvPosition=modelViewMatrix*vec4(sheet,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform sampler2D noiseMap;
      uniform float timer;
      varying vec2 flow;
      #include <fog_pars_fragment>
      void main(){
        float t=flow.y+timer*.67;
        vec2 uv=vec2(flow.x*.122+.0016*sin(flow.y*22.+timer),t*.065);
        float r=texture2D(noiseMap,uv).r;
        float fine=texture2D(noiseMap,uv*vec2(3.15,1.6)+.005*r).r;
        float froth=1.-smoothstep(0.,.24,flow.y);
        float rim=min(flow.x,1.-flow.x);
        float streak=texture2D(noiseMap,vec2(flow.x*.174,t*.009)).r;
        if(rim<(.04+.19*(1.-flow.y))*(1.-.62*streak-.38*fine))discard;
        float spray=smoothstep(.17,.89,.53*r+.38*fine+.47*froth);
        gl_FragColor=vec4(mix(vec3(.083,.295,.315),vec3(.74,.89,.92),spray),1.);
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
