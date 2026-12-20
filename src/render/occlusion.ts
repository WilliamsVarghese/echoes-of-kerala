import * as T from 'three'
import { plots } from '../world/plan.ts'
import { home } from '../world/regions/west.ts'

// World-space ambient occlusion for fixed objects. One byte per 25 cm
// sample. Soft falloff beyond the footprint also works with shadows off.
export const groundOcclusion = { value: true }
const data = new Uint8Array(1024 * 1280).fill(255)
export const contactMap = new T.DataTexture(data, 1024, 1280, T.RedFormat)
contactMap.magFilter = contactMap.minFilter = T.LinearFilter
contactMap.needsUpdate = true
export function contact(x: number, z: number, rx: number, rz: number, amount: number, yaw = 0) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    r = Math.ceil(4 * Math.max(rx, rz))
  x = 512 + x * 4
  z = 768 + z * 4
  for (let i = Math.floor(z) - r; i <= z + r; i++) {
    for (let j = Math.floor(x) - r; j <= x + r; j++) {
      const u = j + 0.5 - x,
        v = i + 0.5 - z
      const d = ((c * u - s * v) / (4 * rx)) ** 2 + ((s * u + c * v) / (4 * rz)) ** 2
      if (d >= 1) continue
      const k = i * 1024 + j
      data[k] = Math.min(data[k], 255 * (1 - amount * (1 - d) ** 2))
    }
  }
}
for (const p of plots) {
  contact(p.x, p.z, p.w, p.d * 1.3, 0.78, p.yaw)
  contact(p.x + 4 * Math.sin(p.yaw), p.z + 4 * Math.cos(p.yaw), p.w * 0.84, 3.25, 0.62, p.yaw)
}
for (let u = -6.6; u <= 5.5; u += 0.24) {
  if (u > -2.15 && u < 3.83) continue
  contact(
    home.x + u * Math.cos(home.yaw) + 9.5 * Math.sin(home.yaw),
    home.z - u * Math.sin(home.yaw) + 9.5 * Math.cos(home.yaw),
    1.24,
    1.65,
    0.75,
    home.yaw,
  )
}

// Near-contact shadows follow feet, even when the overhead roof would
// otherwise mask the shadow of a character from the directional light.
export function contactShadows(scene: T.Scene, count: number) {
  const mat = new T.ShaderMaterial({
    depthWrite: false,
    transparent: true,
    vertexShader: `varying vec2 p;void main(){
 p=uv*2.-1.;
 gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
 }`,
    fragmentShader: `varying vec2 p;void main(){
 float r=dot(p,p);gl_FragColor=vec4(.058,.029,.013,.53*exp(-r*4.6)*(1.-smoothstep(.75,1.,r)));
 }`,
  })
  const batch = new T.InstancedMesh(new T.PlaneGeometry(1.4, 1.08).rotateX(-Math.PI / 2), mat, count)
  batch.frustumCulled = false
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(batch)
  const m = new T.Matrix4()
  return (actors: T.Object3D[], grounded: boolean) => {
    batch.count = 0
    for (const [i, a] of actors.entries()) {
      if (!a.visible || (!i && !grounded)) continue
      const { x, y, z } = a.position
      batch.setMatrixAt(batch.count++, m.makeTranslation(x, y + 0.049, z))
    }
    batch.instanceMatrix.needsUpdate = true
  }
}
