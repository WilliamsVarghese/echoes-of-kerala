import { paved } from '../world/surfaces.ts'
import { falls, ridge } from '../world/regions/uplandsPlan.ts'
import * as T from 'three'
import { modelLoader, propParts } from './models.ts'
import { home } from '../world/regions/west.ts'
import { height, randomSource } from '../world/terrain.ts'
import { plots } from '../world/plan.ts'
import { palette } from '../render/palette.ts'

type Pose = [number, number, number, number, number]
const models = ['periwinkle_plant', 'fern_02', 'bananas'] as const
type Source = (typeof models)[number]

export async function planting(scene: T.Scene, time: T.IUniform<number>) {
  const rand = randomSource(132)
  const sites: Record<Source, Pose[]> = { periwinkle_plant: [], fern_02: [], bananas: [] }
  function place(type: Source, p: typeof home, u: number, v: number, size: number, up = 0) {
    const x = p.x + Math.cos(p.yaw) * u + Math.sin(p.yaw) * v
    const z = p.z + Math.cos(p.yaw) * v - Math.sin(p.yaw) * u
    sites[type].push([x, height(x, z) + up, z, rand() * 6.28, size])
  }
  for (const side of [-1, 1]) {
    const start = side < 0 ? 2.46 : 4.07,
      end = side < 0 ? 6.5 : 5.65
    for (let x = start; x < end; x += 0.38) {
      place('periwinkle_plant', home, x * side, 9.59 + rand() * 0.24, 2.6 + rand() * 1.65)
      place('fern_02', home, x * side, 9.95 + rand() * 0.29, 1.12 + rand() * 0.42)
    }
    for (let x = 1.97; x < 4.6; x += 0.55) {
      place('fern_02', home, x * side, 5.45 + rand() * 0.38, 1.13 + rand() * 0.75)
      place('periwinkle_plant', home, x * side, 5.52, 1.32 + rand() * 1.35)
    }
  }
  for (const p of plots) {
    place('bananas', p, p.w / 2 - 1.98, 1 - p.d / 2, 1.32, 0.91)
    for (let i = 0; i < 7; i++)
      place('fern_02', p, -p.w / 2 - 0.39, rand() * p.d - p.d / 2, 1.3 + rand() * 1.55)
  }
  for (const [x, z] of [
    [-41.925, 45.735],
    [-47, 52],
    [-67, 49],
    [-65, 58],
    [-58, 48],
    [-61, 63],
    [-57, 47],
    [-50, 46],
  ]) {
    for (let k = 0; k < 5; k++) {
      const px = x + Math.cos(k * 2.4) * (0.41 + rand() * 0.54),
        pz = z + Math.sin(k * 2.4) * (0.41 + rand() * 0.54)
      sites.fern_02.push([px, height(px, pz), pz, rand() * 6.28, 1.24 + rand() * 1.43])
    }
  }
  // Keep the full planting sequence deterministic before masking the painted bends.
  sites.fern_02 = sites.fern_02.filter(([x, , z]) => !paved(x, z))
  // Place ferns in damp crevices on both sides of the cascade.
  for (const side of [-1, 1])
    for (let i = 0; i < 35; i++) {
      const x = 4.7 + rand() * 5.7
      const y = rand() * (10 - x * 0.51)
      sites.fern_02.push([
        falls[0] + side * x,
        height(...falls) + y,
        falls[1] + 1.91 + x * 0.195,
        rand() * 6.28,
        1.95 + rand() * 2.27,
      ])
    }
  // Use the existing fern batch for colonies rooted in the earthen seams
  // around the shrine. Leave the recessed entrance and approach bare.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 54; i++) {
      const u = side * (2.1 + rand() * 6.8)
      const seam = u * 0.14 + 3.1 * T.MathUtils.smoothstep(Math.abs(u), 3.1, 8.6)
      const v = seam + (i < 24 ? 0.55 + rand() * 1.8 : -2.9 + rand() * 2.85)
      const x = ridge[0] + u,
        z = ridge[1] + v
      sites.fern_02.push([x, height(x, z) - 0.06, z, rand() * 6.28, 1.25 + rand() * 2.6])
    }
  }
  const batches = await Promise.all(
    models.map(async (type) => {
      try {
        const asset = await modelLoader().loadAsync('/assets/props/' + type + '.glb')
        const list = sites[type].map(([x, y, z, yaw, size]) =>
          new T.Matrix4()
            .makeRotationY(yaw)
            .scale(new T.Vector3(size, size, size))
            .setPosition(x, y, z),
        )
        const parts = propParts(
          asset.scene,
          { fern_02: 0.29, periwinkle_plant: 0.21, bananas: 0.18 }[type],
        )
        return parts.map((part) => {
          const geometry = part.geometry
          const mat = part.material
          for (const material of Array.isArray(mat) ? mat : [mat]) {
            if (!(material instanceof T.MeshStandardMaterial)) continue
            if (material.alphaTest > 0) material.alphaTest = 0.34
            if (type !== 'bananas')
              material.onBeforeCompile = (shader) => {
                shader.uniforms.gardenWind = time
                shader.vertexShader =
                  'uniform float gardenWind;\n' +
                  shader.vertexShader.replace(
                    '#include <begin_vertex>',
                    `
       #include <begin_vertex>
       transformed.x+=.325*position.y*position.y*sin(1.64*gardenWind+instanceMatrix[3].x*5.+position.y*4.);
       `,
                  )
              }
          }
          const mesh = new T.InstancedMesh(geometry, mat, list.length)
          geometry.computeBoundingSphere()
          mesh.name = type
          mesh.receiveShadow = true
          mesh.frustumCulled = false
          mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
          scene.add(mesh)
          return { list, mesh }
        })
      } catch (e) {
        console.warn('Garden prop unavailable', type, e)
        return []
      }
    }),
  )
  const instances = batches.flat()
  const v = new T.Vector3(),
    last = new T.Vector3(Infinity, 0, 0)
  const previous = new T.Matrix4(),
    clip = new T.Matrix4(),
    frustum = new T.Frustum(),
    sphere = new T.Sphere()
  let lastQuality = 0
  return (player: T.Vector3, camera: T.Camera) => {
    const quality = palette.fidelity.value
    camera.updateMatrixWorld()
    const next = clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    if (last.distanceToSquared(player) < 0.04 && quality === lastQuality && previous.equals(next)) return
    previous.copy(next)
    frustum.setFromProjectionMatrix(next)
    last.copy(player)
    lastQuality = quality
    for (const batch of instances)
      if (batch) {
        const { list, mesh } = batch
        mesh.count = 0
        for (const pose of list)
          if (
            v.setFromMatrixPosition(pose).distanceToSquared(player) <
              (quality < 1 ? 11 : quality < 2 ? 18 : 26) ** 2 &&
            frustum.intersectsSphere(sphere.copy(mesh.geometry.boundingSphere!).applyMatrix4(pose))
          )
            mesh.setMatrixAt(mesh.count++, pose)
        mesh.visible = mesh.count > 0
        mesh.instanceMatrix.needsUpdate = true
      }
  }
}
