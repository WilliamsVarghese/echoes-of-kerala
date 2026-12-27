import { graphics } from './graphics.ts'
import { contactMap, groundOcclusion } from './occlusion.ts'
import { palette, surfaceShader } from './palette.ts'
import { laneMask } from '../world/surfaces.ts'
import type { Climate } from '../world/Climate.ts'
import * as T from 'three'
import { coastalDistance } from '../world/regions/west.ts'
import { groundGeometry, randomSource, edge, northEdge } from '../world/terrain.ts'

import { landscapeNoise, groundMask, maskReady, growthUV } from './groundMask.ts'
export { landscapeNoise }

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
      uniforms: {
        grain: { value: landscapeNoise },
        time,
        dusk: { value: 0 },
        day: { value: 1 },
        clouds: { value: 0 },
        solar: { value: new T.Vector3() },
      },
      vertexShader: `
      varying vec3 ray;
      void main(){
        ray = position;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix)*position,1.);
      }`,
      fragmentShader: `
      varying vec3 ray;
      uniform float time;
      uniform float dusk, day, clouds;
      uniform vec3 solar;
      ${functions}
      void main(){
        vec3 d = normalize(ray);
        float h = max(d.y,0.);
        vec3 sun = normalize(solar);
        float light = max(0., dot(sun,d));
        vec3 color = mix(vec3(.99,.91,.69),vec3(.29,.57,.78),smoothstep(-.035,.23,h));
        color = mix(color,vec3(.058,.231,.46),smoothstep(.16,.73,h));
        color=mix(color,mix(vec3(1.0,.42,.17),vec3(.13,.105,.28),smoothstep(.0,.48,h)),dusk);
        color += vec3(1.,.81,.44)*(.30*pow(light,7.) + .63*pow(light,55.));
        vec3 midnight=mix(vec3(.036,.069,.119),vec3(.003,.007,.031),smoothstep(.0,.54,h));
        vec2 cell=d.xz/(h+.18)*112.;
        float star=step(.987,n(floor(cell)+.5))*(1.-smoothstep(.0,.14,length(fract(cell)-.5)));
        float moon=max(dot(d,-sun),0.);
        midnight+=vec3(.69,.84,1.)*(star*smoothstep(.0,.32,h)+.23*pow(moon,90.)+smoothstep(.9989,.9995,moon));
        color=mix(midnight,color,day);
        if(h>.005){
          vec2 uv = d.xz/(h+.055)*1.42 + vec2(time*.012,3.63);
          float base = fbm(uv);
          float cloud = .63*base + .24*fbm(uv*3.8+base*1.4)+.1*fbm(uv*11.)+.03*n(uv*43.);
          cloud+=.046;
          float mask = smoothstep(.51-clouds*.27,.62-clouds*.18,cloud)*smoothstep(.025,.14,h);
          float shade = smoothstep(.46,.69,fbm(uv*.999+vec2(.12,.28)));
          vec3 white = mix(vec3(1.16,1.09,.89),vec3(.67,.81,.92),shade*.83);
          white*=mix(vec3(.025,.046,.088),vec3(1.),day)*(1.-.6*clouds);
          color = mix(color, white*mix(vec3(1.),vec3(.82,.45,.38),dusk) + vec3(.55,.4,.2)*pow(light,8.)*day*(1.-clouds),mask);
        }
        color += vec3(5.,3.4,1.7)*smoothstep(.99965,.99986,light)*day*(1.-clouds);
        color += vec3(1.,.5,.18)*pow(light,24.)*dusk*.68;
        color=mix(color,vec3(.38,.48,.56)*(.14+.86*day),clouds*.71);
        gl_FragColor = vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -2
  scene.add(sky)
  return sky.material.uniforms
}

// A distant ring of shaded ridgelines keeps every camera heading continuous.
function backdrop(scene: T.Scene, air: T.FogExp2) {
  const tintMaterial = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false })
  // Keep the layered skyline visible on clear days. During mist or rain
  // blend into the same air colour as the trees in front of the ridge.
  const haze = { value: 0 }
  tintMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.ridgeHaze = haze
    shader.uniforms.grain = { value: landscapeNoise }
    shader.vertexShader =
      'varying vec3 peak;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n peak=position;')
    shader.uniforms.airTint = { value: air.color }
    shader.fragmentShader =
      functions +
      'varying vec3 peak; uniform vec3 airTint; uniform float ridgeHaze;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec2 uv=vec2(peak.x+peak.z*.37,peak.y-peak.z*.32);
        float striation=fbm(uv*vec2(.29,.089));
        float crest=fbm(uv*.064+striation*.46);
        float fold=smoothstep(.29,.7,crest*.58+striation*.42);
        float valley=1.-smoothstep(.0,28.,peak.y+14.*crest);
        diffuseColor.rgb*=.64+.55*fold+.19*n(uv*.81);
        diffuseColor.rgb=mix(diffuseColor.rgb,airTint,.12+.24*valley+.21*smoothstep(215.,410.,length(peak.xz)));
        diffuseColor.rgb=mix(diffuseColor.rgb,airTint,ridgeHaze);`,
      )
  }
  const rng = randomSource(21)
  const bands = [
    [405, 80, 0x9eb3c0, 0x65849d],
    [308, 48, 0x85a1ab, 0x446476],
    [212, 26, 0x719189, 0x354e51],
  ]
  for (const [i, [radius, rise, low, high]] of bands.entries()) {
    const points: number[] = [],
      colors: number[] = [],
      indices: number[] = []
    const steps = 624,
      layers = 11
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
        0.023 * Math.sin(119 * angle) +
        0.012 * Math.cos(158 * angle) +
        0.007 * Math.sin(276 * angle)
      for (let j = 0; j <= layers; j++) {
        const v = j / layers
        const r = Math.max(
          194,
          radius - (1 - v) * (40 + 17 * Math.cos(angle * 17 + v * 2)) + rng() * 1.5,
        )
        const westernSea = T.MathUtils.smoothstep(-Math.sin(a), 0.36, 0.74)
        const y =
          -32 +
          v *
            (32 +
              rise * ridge * (1 + 0.23 * Math.cos(a) + 0.25 * Math.max(0, Math.cos(a))) +
              1.2 * Math.sin(a * 76) +
              0.85 * Math.cos(a * 104)) +
          rng() * 2.4 -
          westernSea * (rise * 2 + 8)
        points.push(Math.sin(a) * r, y, -Math.cos(a) * r)
        const tint = new T.Color(low).lerp(new T.Color(high), v)
        tint.multiplyScalar(
          0.926 +
            0.031 * rng() +
            0.082 * Math.cos(37 * angle + v * 4) +
            0.052 * Math.cos(angle * 13) +
            0.053 * Math.sin(angle * 81 + v * 7),
        )
        tint.lerp(
          new T.Color(0xc7dbcf),
          0.16 * Math.exp(-(((v - 0.59) * 7 + Math.sin(a * 17) * 0.38) ** 2)),
        )
        colors.push(tint.r, tint.g, tint.b)
        const p = k * (layers + 1) + j
        if (k && j) indices.push(p - layers - 2, p - 1, p, p, p - layers - 1, p - layers - 2)
      }
    }
    // Close the ring with an identical seam instead of a new noise sample.
    for (let j = 0; j < 3 * (layers + 1); j++) {
      points[points.length - 3 * (layers + 1) + j] = points[j]
      colors[colors.length - 3 * (layers + 1) + j] = colors[j]
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setIndex(indices)
    scene.add(new T.Mesh(geo, tintMaterial))
  }
  return { color: tintMaterial.color, haze }
}

export function landscape(scene: T.Scene, time: T.IUniform<number>) {
  scene.fog = new T.FogExp2(0xbecfdb, 0.0079)
  const sky = addSky(scene, time)
  const ridges = backdrop(scene, scene.fog)
  const wet = { value: 0 }
  const roadAtlas = { value: laneMask() }
  const traveller = { value: new T.Vector3() }
  const soil = new T.MeshStandardMaterial({ roughness: 0.87 })
  soil.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, palette)
    shader.uniforms.grain = { value: landscapeNoise }
    shader.uniforms.wet = wet
    shader.uniforms.groundMask = groundMask
    shader.uniforms.maskReady = maskReady
    shader.uniforms.traveller = traveller
    shader.uniforms.roadAtlas = roadAtlas
    shader.uniforms.useAO = groundOcclusion
    shader.uniforms.groundAO = { value: contactMap }
    shader.vertexShader =
      'varying float vWorldY; varying float incline; attribute float road; attribute float beach; varying float sand; varying float margin; varying vec2 field;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n incline=1.-normal.y;vWorldY=position.y;field=position.xz; margin=road; sand=beach;',
      )
    shader.fragmentShader =
      surfaceShader +
      functions +
      'uniform sampler2D groundMask; uniform bool maskReady;\n' +
      'uniform bool useAO; uniform sampler2D groundAO; varying float incline; uniform float wet; uniform vec3 traveller; uniform sampler2D roadAtlas; varying float vWorldY;\nvarying float sand; varying float margin; varying vec2 field;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        vec2 p = field;
        float patchiness = fbm(p*.53);
        // Warp the periodic mask with broad terrain variation to hide repeats.
        float detail=maskReady ? texture2D(groundMask,p*.087+patchiness*.047).r : fbm(p*6.);
        float lane = margin+(patchiness-.5)*1.2+(detail-.5)*.7;
        float border = smoothstep(-.56,.39,lane+.29*(n(p*14.)-.5));
        vec3 soil = mix(vec3(.34,.143,.056),vec3(.83,.485,.217),patchiness);
        soil += .078 * smoothstep(.54,.72,detail);
        soil *= .83+.25*n(p*2.)+.12*n(p*53.);
        vec3 green = mix(vec3(.045,.126,.020),vec3(.43,.54,.084),smoothstep(.21,.85,fbm(p*.23)));
        green *= .68 + detail*.52 + .18*n(p*48.);
        diffuseColor.rgb = mix(soil,green,border);
        vec3 beachTone=mix(vec3(.36,.213,.11),vec3(.94,.69,.397),smoothstep(1.,4.,sand+detail));
        beachTone*=.75+.25*detail+.13*n(p*67.);
        diffuseColor.rgb=mix(beachTone,diffuseColor.rgb,smoothstep(6.,10.,sand+2.*patchiness));
        vec2 uvSoil=p*.48+.049*vec2(patchiness,detail);
        vec3 soilNormal=vec3(.5,.5,.84);
        if(mapped){
          float grit=smoothstep(.51,.64,patchiness+wet*.11);
          float slope=smoothstep(.08,.29,incline+.08*(patchiness-.5));
          vec3 turf=sampleColor(uvSoil,0.)*vec3(1.36,1.51,1.16);
          vec3 trail=mix(sampleColor(uvSoil,1.)*1.65,sampleColor(uvSoil,2.)*1.52,grit);
          // Project rock up the steep shrine bank to avoid vertical smearing.
          float bank=smoothstep(.1,.38,incline)*(1.-smoothstep(8.,12.,length(p-vec2(43.,-121.))));
          vec2 rockUV=uvSoil*.64+bank*vec2(.032*(p.y+121.),-.21*(vWorldY-14.));
          vec3 stone=sampleColor(rockUV,10.)*vec3(1.3,1.34,1.38);
          stone*=mix(vec3(1.),vec3(.46,.61,.34),bank*smoothstep(.35,.73,patchiness+.23*detail));
          float rut=1.-smoothstep(.095,.26,abs(lane+.79+.06*(detail-.5)));
          trail*=.91+.22*detail-.19*rut+.24*(sampleColor(uvSoil*2.8,3.).r-.15);
          float growth=maskReady ? texture2D(groundMask,${growthUV}*p).r : fbm(p*.17);
          turf*=.78+.44*smoothstep(.24,.74,growth);
          if(maskReady) turf=mix(turf,trail,.28*smoothstep(.56,.82,detail+.32*(.5-growth)));
          vec3 bed=mix(trail,turf,border);
          bed=mix(bed,stone,slope);
          // A second, oblique projection breaks up the regular repeats.
          vec2 macro=mat2(.72,.68,-.68,.72)*uvSoil*.45;
          bed*=.64+.46*patchiness+1.33*sampleColor(macro,0.).g;
          diffuseColor.rgb=mix(diffuseColor.rgb,bed,smoothstep(5.,9.,sand)*.92);
          if(fidelity>=1.){
            soilNormal=mix(sampleDetail(uvSoil,mix(1.,2.,step(.5,grit))),sampleDetail(uvSoil,0.),border);
            soilNormal=mix(soilNormal,sampleDetail(rockUV,10.),slope);
          }
        }
        float chamber=smoothstep(85.,90.,-p.y);
        float hollow=1.-smoothstep(4.1,5.1,abs(p.x-51.4)-chamber*1.8);
        hollow*=smoothstep(75.6,80.,-p.y+.62*(detail-.5))*(1.-smoothstep(96.,99.,-p.y));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.125,.082)*(.5+patchiness+.27*detail),hollow);
        diffuseColor.rgb*=1.-wet*(.19+.24*patchiness);
        vec2 route=texture2D(roadAtlas,(p+vec2(70.,64.))/vec2(76.,130.)).rg;
        float strand=route.x*2.55;
        float aa=min(.13,fwidth(strand)*.55);
        float tar=1.-smoothstep(1.69,1.84,strand+.16*(detail-.5));
        // Feather the asphalt into the garden track and the two bridge ramps.
        float ramp=min(min(58.-p.y,p.y+59.),abs(p.y+38.)-9.);
        float apron=smoothstep(-.35,1.45,ramp+.8*(detail-.5));
        tar*=apron;
        float worn=.8+.18*patchiness+.23*detail+.05*n(p*59.);
        vec3 asphalt=vec3(.119,.102,.089)*worn*(1.-wet*.46);
        if(mapped && tar>.001){
          asphalt*=.51+3.6*sampleColor(uvSoil*1.6,3.).g;
          soilNormal=mix(soilNormal,sampleDetail(uvSoil*1.6,3.),tar*.52);
        }
        float edgePaint=1.-smoothstep(.027,.061+aa,abs(strand-1.52));
        float dash=(1.-smoothstep(.021,.05+aa,strand))*smoothstep(.48,.62,route.y);
        float striping=apron*max(edgePaint,dash)*(1.-smoothstep(.045,.3,aa))*smoothstep(.14,.4,detail);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(asphalt,vec3(.8,.687,.47),striping*.81),tar);
        vec2 courtyard=abs(p-vec2(0.,-75.));
        if(max(courtyard.x-9.4,courtyard.y-13.)<0.){
          soilNormal=vec3(.5,.5,.9); vec2 slabs=p*vec2(1.12,1.85);
          slabs.x+=mod(floor(slabs.y),2.)*.5;
          vec2 joint=abs(fract(slabs)-.5);
          float grain=.68+.22*n(floor(slabs)+.5)+.22*detail;
          float mortar=smoothstep(.457,.499,max(joint.x,joint.y));
          diffuseColor.rgb=vec3(.40,.32,.227)*grain*(1.-.46*mortar);
        }
        if(fidelity>=1.){
          vec4 gritMap=texture2D(micro,p*.97+patchiness*.17);
          float nearDetail=(1.-smoothstep(4.,24.,length(p-cameraPosition.xz)))*(1.-.7*border);
          diffuseColor.rgb*=1.+(gritMap.a-.53)*.54*nearDetail;
          soilNormal.rg+=(gritMap.rg-.5)*.41*nearDetail;
          soilNormal.b=mix(soilNormal.b,gritMap.b,.53*nearDetail);
        }
        float puddle=smoothstep(.54,.71,patchiness+.08*detail)*max(tar,1.-border)*(1.-smoothstep(.01,.1,incline));
        soilNormal.rg=mix(soilNormal.rg,vec2(.5),.8*wet*puddle);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.27,.30),wet*puddle*.57);
        vec2 offset=p-traveller.xz;
        if(useAO) diffuseColor.rgb*=texture2D(groundAO,(p+vec2(128.,192.))/vec2(256.,320.)).r;
        diffuseColor.rgb*=1.-.48*exp(-dot(offset,offset)*5.)*(1.-smoothstep(.18,1.1,abs(traveller.y-vWorldY)));
      `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          'if(fidelity>=1.)normal=surfaceNormal(normal,-vViewPosition,uvSoil,soilNormal.rg,.92);',
        )
        .replace(
          '#include <fog_fragment>',
          `#ifdef USE_FOG
          float airPath=vFogDepth*(1.-.29*smoothstep(9.,41.,vWorldY));
          float mist=1.-exp(-fogDensity*fogDensity*airPath*airPath);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,mist);
          #endif`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          'float roughnessFactor=clamp(max(.62,soilNormal.b)-.26*wet-.49*puddle*wet,.12,.97);',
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
  // Shared vertex buffers, independent index ranges for frustum culling.
  // Tile bounds must reflect the indexed subset rather than the whole map.
  const stride = edge * 2
  for (let z = 0; z < northEdge + edge; z += 72)
    for (let x = 0; x < stride; x += 56) {
      const part = new T.BufferGeometry()
      for (const [name, attr] of Object.entries(terrain.attributes)) part.setAttribute(name, attr)
      const indices = new Uint16Array(56 * 72 * 6)
      for (let row = 0; row < 72; row++) {
        const start = ((z + row) * stride + x) * 6
        indices.set(terrain.index!.array.subarray(start, start + 56 * 6), row * 56 * 6)
      }
      part.setIndex(new T.BufferAttribute(indices, 1))
      const bounds = new T.Box3(),
        point = new T.Vector3()
      for (let row = 0; row <= 72; row++)
        for (let col = 0; col <= 56; col++)
          bounds.expandByPoint(point.fromBufferAttribute(a, (row + z) * (stride + 1) + x + col))
      part.boundingBox = bounds
      part.boundingSphere = bounds.getBoundingSphere(new T.Sphere())
      part.boundingSphere.radius += 0.001
      const ground = new T.Mesh(part, soil)
      ground.receiveShadow = true
      scene.add(ground)
    }

  const ambient = new T.HemisphereLight(0xfffafa, 0xb8c0da, 1.58)
  scene.add(ambient)
  const sun = new T.DirectionalLight(0xffe5b3, 2.06)
  sun.castShadow = true
  sun.shadow.mapSize.set(1536, 1536)
  Object.assign(sun.shadow.camera, { left: -23, right: 23, top: 23, bottom: -23, near: 1, far: 115 })
  sun.shadow.normalBias = 0.019
  sun.shadow.bias = -0.00022
  scene.add(sun, sun.target)
  const moon = new T.Color(0x9abefa),
    day = new T.Color(0xffe5bd),
    gold = new T.Color(0xffa462)
  const night = new T.Color(0x233858),
    mist = scene.fog.color.clone(),
    haze = new T.Color(0xe39b7d),
    storm = new T.Color(0x94abba)
  const lantern = new T.PointLight(0xffb662, 0, 7, 1.85)
  scene.add(lantern)
  function update(center: T.Vector3, climate: Climate, low: boolean, speaker?: T.Vector3, fill = 0) {
    const { angle, daylight, twilight, mist: fog, rain } = climate
    const overcast = Math.max(rain, fog * 0.52)
    const lowSun = 1 - T.MathUtils.smoothstep(Math.sin(angle), 0.12, 0.82)
    const warm = Math.max(twilight, 0.68 * lowSun * daylight) * (1 - overcast)
    sky.dusk.value = warm
    sky.day.value = daylight
    sky.clouds.value = overcast
    ridges.haze.value = Math.min(0.96, 0.94 * fog + 0.68 * rain)
    const vector = sky.solar.value
      .set(Math.cos(angle), Math.sin(angle), -0.32 * Math.sin(angle))
      .normalize()
    ridges.color
      .setRGB(0.08 + 0.92 * daylight, 0.13 + 0.87 * daylight, 0.23 + 0.77 * daylight)
      .lerp(haze, warm * 0.45)
    scene.environmentIntensity = (0.03 + daylight * 0.39) * (1 - 0.44 * overcast)
    wet.value = rain
    traveller.value.copy(center)
    sun.color
      .copy(day)
      .lerp(gold, warm)
      .lerp(moon, 1 - daylight)
    sun.intensity = (0.31 + 3.22 * daylight) * (1 - 0.72 * overcast)
    ambient.intensity = (0.41 + 0.52 * daylight - 0.32 * warm) * (1 - 0.16 * overcast)
    ambient.color.setRGB(0.49 + 0.27 * daylight, 0.65 + 0.25 * daylight, 1 - 0.12 * warm)
    lantern.position.copy(center)
    lantern.position.y += 2.35
    lantern.position.z += 0.45
    lantern.intensity = (1 - daylight) * 5.3
    // Reuse the travelling light as warm reflected daylight between the
    // speakers. The night lantern keeps its normal colour and falloff.
    const bounce = fill * daylight
    if (speaker) {
      lantern.position.x += (speaker.x - center.x) * 0.5 * bounce
      lantern.position.z += ((speaker.z - center.z) * 0.5 - 0.45) * bounce
    }
    lantern.position.y -= 0.29 * bounce
    lantern.intensity += 1.65 * bounce
    const air = scene.fog as T.FogExp2
    air.color
      .copy(mist)
      .lerp(haze, warm)
      .lerp(storm, overcast)
      .lerp(night, 1 - daylight)
    air.density = 0.0086 + 0.017 * fog + 0.007 * rain + 0.003 * (1 - daylight)
    const shadowSize = graphics(palette.fidelity.value).shadows || 1280
    if (sun.shadow.mapSize.width !== shadowSize) {
      sun.shadow.mapSize.setScalar(shadowSize)
      sun.shadow.map?.dispose()
      sun.shadow.map = null
      sun.shadow.needsUpdate = true
    }
    const unit = 46 / sun.shadow.mapSize.width
    const focus = sun.target.position.copy(center).divideScalar(unit).round().multiplyScalar(unit)
    sun.position.copy(vector).multiplyScalar(vector.y < 0 ? -1 : 1)
    sun.position.y = Math.max(0.17, sun.position.y)
    sun.position.multiplyScalar(57).add(focus)
    sun.castShadow = !low
  }
  return Object.assign(update, { sun, sky })
}
