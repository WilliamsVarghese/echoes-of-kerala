import * as T from 'three'
import { coastalDistance } from '../world/regions/west.ts'
import { groundGeometry, randomSource } from '../world/terrain.ts'

// Periodic value noise shared by sky, soil, grass and atmospheric layers.
function makeNoise() {
  const rng = randomSource(497)
  const pixels = new Uint8Array(256 * 256)
  for (let i = 0; i < pixels.length; i++) pixels[i] = rng() * 256
  const tex = new T.DataTexture(pixels, 256, 256, T.RedFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}
const noise = makeNoise()
const functions = `
uniform sampler2D grain;
float n(vec2 p) {return texture2D(grain,p/256.).r;}
float fbm(vec2 p) {
  return .53*n(p)+.26*n(p*2.14)+.13*n(p*4.32)+.08*n(p*9.67);
}`

function addSky(scene: T.Scene, time: T.IUniform<number>) {
  const sky = new T.Mesh(
    new T.SphereGeometry(600, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { grain: { value: noise }, time, dusk: { value: 0 } },
      vertexShader: `
      varying vec3 ray;
      void main(){
        ray = position;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix)*position,1.);
      }`,
      fragmentShader: `
      varying vec3 ray;
      uniform float time;
      uniform float dusk;
      ${functions}
      void main(){
        vec3 d = normalize(ray);
        float h = max(d.y,0.);
        vec3 sun = normalize(mix(vec3(-.59,.48,-.83),vec3(-1.,.14,0.),dusk));
        float light = max(0., dot(sun,d));
        vec3 color = mix(vec3(.99,.91,.69),vec3(.19,.61,.86),smoothstep(-.035,.23,h));
        color = mix(color,vec3(.027,.22,.56),smoothstep(.16,.73,h));
        color=mix(color,mix(vec3(1.0,.42,.17),vec3(.13,.105,.28),smoothstep(.0,.48,h)),dusk);
        color += vec3(1.,.81,.44)*(.30*pow(light,7.) + .63*pow(light,55.));
        if(h>.005){
          vec2 uv = d.xz/(h+.055)*1.42 + vec2(time*.012,3.63);
          float base = fbm(uv);
          float cloud = .79*base + .16*fbm(uv*3.8)+.05*n(uv*43.);
          float mask = smoothstep(.51,.62,cloud)*smoothstep(.025,.14,h);
          float shade = smoothstep(.46,.69,fbm(uv*.999+vec2(.12,.28)));
          vec3 white = mix(vec3(1.16,1.09,.89),vec3(.67,.81,.92),shade*.83);
          color = mix(color, white*mix(vec3(1.),vec3(.82,.45,.38),dusk) + vec3(.55,.4,.2)*pow(light,8.),mask);
        }
        color += vec3(1.,.84,.5)*smoothstep(.99915,.9995,light);
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -2
  scene.add(sky)
  return sky.material.uniforms.dusk
}

// A distant ring of shaded ridgelines keeps every camera heading continuous.
function backdrop(scene: T.Scene) {
  const rng = randomSource(21)
  const bands = [
    [405, 80, 0xb4cdd0, 0x87b0c7],
    [308, 48, 0x91b8b2, 0x6194aa],
    [212, 26, 0x729e78, 0x467c83],
  ]
  for (const [i, [radius, rise, low, high]] of bands.entries()) {
    const points: number[] = [],
      colors: number[] = [],
      indices: number[] = []
    const steps = 700,
      layers = 14
    for (let k = 0; k <= steps; k++) {
      const a = ((k % steps) * Math.PI * 2) / steps
      const angle = a + i * 3.27
      const ridge =
        0.87 +
        0.21 * Math.sin(5 * angle) +
        0.17 * Math.sin(9 * angle + 4) +
        0.18 * Math.sin(14 * angle) +
        0.08 * Math.cos(23 * angle) +
        0.047 * Math.cos(54 * angle) +
        0.023 * Math.sin(119 * angle)
      for (let j = 0; j <= layers; j++) {
        const v = j / layers
        const r = Math.max(
          194,
          radius - (1 - v) * (40 + 17 * Math.cos(angle * 17 + v * 2)) + rng() * 1.5,
        )
        const westernSea = T.MathUtils.smoothstep(-Math.sin(a), 0.36, 0.74)
        const y =
          -32 +
          v * (32 + rise * ridge * (1 + 0.23 * Math.cos(a))) +
          rng() * 2.4 -
          westernSea * (rise * 2 + 8)
        points.push(Math.sin(a) * r, y, -Math.cos(a) * r)
        const tint = new T.Color(low).lerp(new T.Color(high), v)
        tint.multiplyScalar(
          0.94 + 0.06 * rng() + 0.06 * Math.cos(37 * angle + v * 4) + 0.05 * Math.cos(angle * 13),
        )
        colors.push(tint.r, tint.g, tint.b)
        const p = k * (layers + 1) + j
        if (k && j) indices.push(p - layers - 2, p - 1, p, p, p - layers - 1, p - layers - 2)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setIndex(indices)
    scene.add(
      new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false })),
    )
  }
}

export function landscape(scene: T.Scene, time: T.IUniform<number>) {
  scene.fog = new T.FogExp2(0xc0dcce, 0.0079)
  const dusk = addSky(scene, time)
  backdrop(scene)
  const soil = new T.MeshLambertMaterial()
  soil.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: noise }
    shader.vertexShader =
      'attribute float road; attribute float beach; varying float sand; varying float margin; varying vec2 field;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n field=position.xz; margin=road; sand=beach;',
      )
    shader.fragmentShader =
      functions +
      '\nvarying float sand; varying float margin; varying vec2 field;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        vec2 p = field;
        float patchiness = fbm(p*.53);
        float detail=fbm(p*6.);
        float lane = margin+(patchiness-.5)*1.2+(detail-.5)*.7;
        float border = smoothstep(-.55,.46,lane);
        vec3 soil = mix(vec3(.34,.143,.056),vec3(.83,.485,.217),patchiness);
        soil += .078 * smoothstep(.54,.72,detail);
        soil *= .83+.25*n(p*2.)+.12*n(p*53.);
        vec3 green = mix(vec3(.045,.126,.020),vec3(.43,.54,.084),smoothstep(.21,.85,fbm(p*.23)));
        green *= .68 + detail*.52 + .18*n(p*48.);
        diffuseColor.rgb = mix(soil,green,border);
        vec3 beachTone=mix(vec3(.36,.213,.11),vec3(.94,.69,.397),smoothstep(1.,4.,sand+detail));
        beachTone*=.75+.25*detail+.13*n(p*67.);
        diffuseColor.rgb=mix(beachTone,diffuseColor.rgb,smoothstep(6.,10.,sand+2.*patchiness));
        float hollow=1.-smoothstep(3.4,4.4,abs(p.x-52.));
        hollow*=smoothstep(77.,81.,-p.y)*(1.-smoothstep(96.,99.,-p.y));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.125,.082)*(.5+patchiness+.27*detail),hollow);
      `,
      )
  }
  const terrain = groundGeometry()
  const a = terrain.attributes.position
  terrain.setAttribute(
    'beach',
    new T.BufferAttribute(
      Float32Array.from({ length: a.count }, (_, i) => coastalDistance(a.getX(i), a.getZ(i))),
      1,
    ),
  )
  const ground = new T.Mesh(terrain, soil)
  ground.receiveShadow = true
  scene.add(ground)

  const ambient = new T.HemisphereLight(0xfffafa, 0xb8c0da, 1.58)
  scene.add(ambient)
  const sun = new T.DirectionalLight(0xffebbb, 2.06)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -23, right: 23, top: 23, bottom: -23, near: 1, far: 115 })
  sun.shadow.normalBias = 0.027
  sun.shadow.bias = -0.00022
  scene.add(sun, sun.target)
  const vector = new T.Vector3(-36, 45, -31)
  const evening = new T.Vector3(-53, 10, 0)
  const day = new T.Color(0xffebbb),
    lastLight = new T.Color(0xffae64)
  const mist = scene.fog.color.clone(),
    haze = new T.Color(0xe39b7d)
  return (center: T.Vector3, twilight = false, dt = 0) => {
    // A story cue, independent of wall time. No waiting for a real sunset.
    const t = (dusk.value = T.MathUtils.damp(dusk.value, Number(twilight), 0.9, dt))
    sun.color.lerpColors(day, lastLight, t)
    ambient.intensity = 1.58 - t * 0.39
    scene.fog?.color.lerpColors(mist, haze, t)
    // Quantize the light's motion to shadow texels as the camera follows the player.
    const unit = 46 / sun.shadow.mapSize.width
    const focus = sun.target.position.copy(center).divideScalar(unit).round().multiplyScalar(unit)
    sun.position.lerpVectors(vector, evening, t).add(focus)
  }
}
