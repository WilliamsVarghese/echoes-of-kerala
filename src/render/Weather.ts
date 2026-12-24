import * as T from 'three'
import { studySite, plots, shops, cave, temple, ruin } from '../world/plan.ts'
import { edge, northEdge, randomSource, height } from '../world/terrain.ts'
import type { Climate } from '../world/Climate.ts'

// One half-metre mask keeps rain outside roofs, including when viewed through
// a doorway. Rasterize the known footprints once, without per-drop raycasts.
export function roofMask() {
  const w = 4 * edge,
    d = 2 * (edge + northEdge),
    bytes = new Uint8Array(w * d)
  function cover(x: number, z: number, width: number, depth: number, yaw = 0) {
    const r = Math.ceil(Math.hypot(width, depth)),
      c = Math.cos(yaw),
      s = Math.sin(yaw)
    for (let i = -r; i <= r; i++)
      for (let j = -r; j <= r; j++) {
        if (Math.abs(i * c - j * s) > width || Math.abs(i * s + j * c) > depth) continue
        bytes[(Math.floor((z + northEdge) * 2) + j) * w + Math.floor((x + edge) * 2) + i] = 255
      }
  }
  for (const p of plots) cover(p.x, p.z, p.w + 1, p.d + 1, p.yaw)
  for (const [x, z] of shops) cover(x, z, 5.6, 4.8)
  cover(studySite.x, studySite.z - 0.5, 8.6, 8.2)
  cover(cave[0] - 0.7, cave[1] - 7.5, 12, 19)
  cover(temple[0], temple[1], 14, 11)
  cover(ruin[0], ruin[1] - 5.4, 4, 5)
  const mask = new T.DataTexture(bytes, w, d, T.RedFormat)
  mask.needsUpdate = true
  return mask
}

export function weather(scene: T.Scene, time: T.IUniform<number>) {
  const random = randomSource(421),
    count = 4400
  const drops = new T.BufferGeometry()
  const vertices = new Float32Array(count * 6),
    tail = new Float32Array(count * 2)
  for (let i = 0; i < count; i++) {
    const x = random() * 32,
      y = random() * 16,
      z = random() * 32
    vertices.set([x, y, z, x, y, z], i * 6)
    tail[i * 2 + 1] = 0.28 + random() * 0.19
  }
  drops.setAttribute('tail', new T.BufferAttribute(tail, 1))
  drops.setAttribute('position', new T.BufferAttribute(vertices, 3))
  const power = { value: 0 },
    center = { value: new T.Vector3() }
  const rain = new T.LineSegments(
    drops,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        time,
        power,
        center,
        cover: { value: roofMask() },
        mapBounds: { value: new T.Vector4(edge, northEdge, edge * 2, edge + northEdge) },
      },
      vertexShader: `
    attribute float tail;
    uniform vec4 mapBounds;
    uniform vec3 center;
    uniform float time,power;
    uniform sampler2D cover;
    varying float alpha;
    void main(){
      vec3 p=position;
      p.x+=time*1.45-.1*position.y;
      p.y-=time*14.5;
      p=mod(p-center+vec3(16.,4.,16.),vec3(32.,16.,32.))-vec3(16.,4.,16.);
      alpha=power*(1.-smoothstep(6.,16.,length(p.xz)))*(1.-smoothstep(10.,11.9,p.y))*smoothstep(-3.8,-2.,p.y);
      p+=center+vec3(-.1,1.,0.)*tail;
      alpha*=1.-texture2D(cover,(p.xz+mapBounds.xy)/mapBounds.zw).r;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
      fragmentShader: `varying float alpha;void main(){gl_FragColor=vec4(.71,.86,1.,alpha);}`,
    }),
  )
  rain.frustumCulled = false
  rain.name = 'Monsoon'
  scene.add(rain)
  const points = []
  for (let i = 0; i < 2400; i++) {
    const x = random() * 210 - 105,
      z = random() * 218 - 137,
      y = height(x, z)
    if (y > 0.05) points.push(x, y + 0.55 + random() * 1.45, z)
  }
  const glow = { value: 0 }
  const lights = new T.Points(
    new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(points, 3)),
    new T.ShaderMaterial({
      uniforms: { time, glow },
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
    uniform float time,glow;
    varying float intensity;
    void main(){
      vec3 p=position;
      float phase=time*1.4+p.x*14.+p.z;
      p+=vec3(.56*cos(phase*.4),.27*sin(phase),.48*sin(phase*.5));
      float d=length(cameraPosition-p);
      intensity=glow*(.55+.45*sin(phase*1.2))*(1.-smoothstep(9.,27.,d));
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      gl_PointSize=clamp(105./max(1.,d),2.,18.);
    }`,
      fragmentShader: `varying float intensity;void main(){
   float r=2.*length(gl_PointCoord-.5);
   gl_FragColor=vec4(1.,.89,.36,intensity*(1.-smoothstep(0.,.23,r)+.42*pow(max(0.,1.-r),2.)));
  }`,
    }),
  )
  lights.name = 'Fireflies'
  scene.add(lights)
  return (pos: T.Vector3, climate: Climate, quality: number) => {
    center.value.copy(pos)
    rain.visible = climate.rain > 0.016
    power.value = climate.rain * (0.13 + 0.1 * climate.daylight)
    drops.setDrawRange(0, quality < 1 ? 2600 : quality < 2 ? 5900 : count * 2)
    glow.value = Math.max(1 - climate.daylight, climate.twilight) * (1 - climate.rain)
    lights.visible = glow.value > 0.04
  }
}
