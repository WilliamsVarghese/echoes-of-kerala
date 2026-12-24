import * as T from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import { devanAt, fatherPoint } from './kingdom.ts'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { Journey } from './Journey.ts'
import type { Simulation } from '../physics/Simulation.ts'
import { home } from '../world/regions/west.ts'
import { indoors } from './ChapterOne.ts'
import { Build, gold, teak } from '../world/build.ts'

// A story actor occupies one spot only during a live encounter. Flashbacks
// share the rig but never move the village resident or its crowd agent.
function encounter(sim: Simulation, root: T.Object3D) {
  let body: RAPIER.Collider | undefined, last: T.Vector3 | undefined
  const arm = root.getObjectByName('armL')!,
    head = root.getObjectByName('head')!
  return (point?: T.Vector3) => {
    root.visible = !!point
    if (point !== last) {
      body ??= sim.world.createCollider(RAPIER.ColliderDesc.capsule(0.55, 0.285))
      body.setEnabled(!!point)
      if (point) body.setTranslation({ x: point.x, y: point.y + 0.85, z: point.z })
      last = point
    }
    if (!point) return
    root.position.copy(point)
    root.rotation.y = Math.atan2(point.x - sim.feet.x, point.z - sim.feet.z)
    const sway = Math.sin(performance.now() * 0.002)
    arm.rotation.set(0.29 + 0.1 * sway, 0, 0.11)
    head.rotation.set(0.045 * sway, 0, 0)
  }
}
export function recollections(
  scene: T.Scene,
  sim: Simulation,
  camera: T.PerspectiveCamera,
  player: T.Group,
  actor: T.Group,
  rival: T.Group,
) {
  const devan = clone(rival)
  devan.name = 'Devan'
  devan.traverse((o) => {
    if (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial) {
      o.material = o.material.clone()
      o.material.color.multiplyScalar(0.68)
    }
  })
  scene.add(devan)
  const showRival = encounter(sim, devan)
  const father = clone(actor)
  father.name = 'Krishnan'
  father.scale.setScalar(1.02)
  scene.add(father)
  const showFather = encounter(sim, father)
  const joint = (id: string) => father.getObjectByName(id)!
  const desk = new Build(scene, sim, 'Field chart', home.x, home.z, home.yaw)
  desk.box(0xffdd95, 2.76, 1.248, -1.99, 0.85, 0.018, 0.49, false, -0.04)
  for (let i = 0; i < 9; i++)
    desk.box(
      0x994c2b,
      2.46 + i * 0.075,
      1.26,
      -2 + 0.075 * Math.sin(i),
      0.064,
      0.008,
      0.02,
      false,
      -0.41,
    )
  const chart = desk.finish()
  const light = new T.PointLight(0xffc577, 0, 5)
  scene.add(light)
  const child = clone(player)
  child.scale.setScalar(0.67)
  scene.add(child)
  const cage = new Build(scene, sim, 'Storm lantern', 0, 0, 0, 0)
  cage.post(teak, 0, 0, 0, 0.21, 0.06)
  cage.post(0xffce74, 0, 0.14, 0, 0.165, 0.24)
  cage.post(gold, 0, 0.29, 0, 0.23, 0.05)
  for (const x of [-0.09, 0.09]) cage.box(teak, x, 0.17, 0, 0.02, 0.41, 0.022)
  cage.box(teak, 0, 0.38, 0, 0.21, 0.025, 0.025)
  const lantern = cage.finish()
  const debris = new T.InstancedMesh(
    new T.DodecahedronGeometry(0.25),
    new T.MeshStandardMaterial({ color: 0x665442 }),
    28,
  )
  debris.frustumCulled = false
  const rock = new T.Object3D()
  scene.add(debris)
  const eye = new T.Vector3()
  return (q: Journey | undefined, boat: T.Object3D) => {
    const id = q?.scene,
      t = Math.min(1, (q?.elapsed ?? 0) / 7.4)
    showRival(q && id === undefined ? devanAt(q) : undefined)
    debris.visible = id === 5
    lantern.visible = id === 4
    if (id === 'ending') {
      player.visible = true
      player.position.set(71, 4.86, -107)
      player.rotation.set(0, 0.7, 0)
      camera.position.set(74.2 - t * 1.5, 6.1 + t * 1.7, -103.3 - t * 0.37)
      camera.lookAt(69.5, 6.17 + t * 2, -108)
    }
    if (id === 'passage') {
      camera.position.set(71, 6.3, -111 - t * 6.2)
      camera.lookAt(71, 6.37, -119)
      player.visible = false
    }
    chart.visible = id === 1
    child.visible = id === 2 || id === 6
    father.visible = typeof id === 'number'
    light.visible = father.visible
    if (id === 'intro') {
      if (t < 0.43) {
        camera.position.copy(indoors(3 + 5 * t, 6.5 - t * 5, 14 - 9 * t))
        camera.lookAt(indoors(0, 1.7, 2))
      } else {
        camera.position.copy(indoors(0.49, 1.68, 1.96 - 1.1 * t))
        camera.lookAt(indoors(-1.72, 1.54, -1.37))
      }
    }
    if (id === 'outbound' || id === 'inbound') {
      player.visible = true
      player.position.copy(boat.position).y += 0.14
      player.rotation.set(0, boat.rotation.y, 0)
      camera.position.copy(boat.position).add(eye.set(3.6, 2.75, 5.25))
      camera.lookAt(boat.position)
    }
    const reunion = id === undefined && q?.done.has('confront')
    if (!father.visible && !reunion) {
      showFather()
      return
    }
    const seated = id === 1
    father.rotation.y = home.yaw
    for (const side of ['L', 'R']) {
      joint('hip' + side).rotation.x = seated ? 1.52 : 0
      joint('knee' + side).rotation.x = seated ? -1.52 : 0
      joint('arm' + side).rotation.set(seated ? 0.98 : 0.16, 0, 0)
      joint('elbow' + side).rotation.x = seated ? 0.51 : 0.08
    }
    joint('chest').rotation.x = seated ? -0.22 : 0
    if (reunion) {
      showFather(fatherPoint)
      joint('armR').rotation.set(0.45, 0, -0.16)
      return
    }
    player.visible = false
    joint('head').rotation.x = (seated ? -0.33 : 0) + 0.079 * Math.sin(t * 7)
    light.intensity = 1.55
    if (id === 6 || id === 7) {
      father.position.set(63.3, -6, -63)
      father.rotation.y = -2.22
      child.position.set(65 - t * 0.9, -6, -62.5)
      child.rotation.y = 1.13
      child.getObjectByName('armR')!.rotation.z = -0.45 - 0.3 * Math.sin(7 * t)
      joint('armL').rotation.x = 0.8 + 0.27 * Math.sin(t * 5)
      light.position.set(64, -4, -62)
      camera.position.set(65 - t * 1.6, -4.56, -59.8 - t)
      camera.lookAt(63.8, -4.92, -63)
    }
    if (id === 5) {
      father.position.set(52, 1.45, -93.9)
      father.rotation.y = Math.PI
      joint('armR').rotation.x = 1.4 + t * 0.55
      joint('armL').rotation.x = 1.5
      light.position.set(52.55, 2.93, -92.66)
      for (let i = 0; i < debris.count; i++) {
        rock.position.set(
          52 + 1.41 * Math.sin(i * 21),
          5.61 - 4.34 * ((t * 1.63 + i * 0.318) % 1) ** 2,
          -93.5 + 0.71 * Math.cos(i * 2),
        )
        rock.rotation.set(i, t * 12, i * 2)
        rock.scale.setScalar(0.24 + (i % 6) * 0.17)
        rock.updateMatrix()
        debris.setMatrixAt(i, rock.matrix)
      }
      debris.instanceMatrix.needsUpdate = true
      camera.position.set(
        52 + 0.038 * Math.sin(144 * t),
        2.96 - 0.48 * t,
        -92.38 + 0.07 * Math.cos(t * 167),
      )
      camera.lookAt(52, 2.76, -94)
    }
    if (id === 4) {
      father.position.set(12.8, 4.92, -102.7)
      father.rotation.y = 2.2 + 0.91 * t
      joint('armR').rotation.x = 1.12
      joint('elbowR').localToWorld(lantern.position.set(0, -0.29, 0))
      lantern.position.y -= 0.38
      light.position.copy(lantern.position).y += 0.21
      light.intensity = 1.05 + 0.18 * Math.sin(31 * t)
      camera.position.set(10.77 + t, 6.41, -100.4)
      camera.lookAt(12.7, 6, -102.7)
    }
    if (id === 3) {
      father.position.copy(boat.position).y += 0.15
      father.rotation.y = -1.6
      joint('armR').rotation.x = 1.27
      light.position.copy(father.position).add(eye.set(0.65, 1.56, 0))
      camera.position.copy(boat.position).add(eye.set(3 - t, 1.51, 2 + t * 2))
      camera.lookAt(eye.copy(father.position).add(new T.Vector3(0, 1, 0)))
    }
    if (id === 2) {
      father.position.set(-0.41, 4.84, -72)
      father.rotation.y = -0.14
      child.position.set(0.4, 4.84, -71.9)
      child.rotation.y = 0.22
      joint('armL').rotation.z = 0.42
      child.getObjectByName('armR')!.rotation.z = -0.75
      light.position.set(0.2, 6, -70.9)
      camera.position.set(1.77 - t * 2.3, 6.5, -68.24)
      camera.lookAt(0, 5.49, -72.5)
    }
    if (id === 1) {
      father.position.copy(indoors(2.59, -0.28, -1.22))
      light.position.copy(indoors(3.4, 1.56, -2))
      camera.position.copy(indoors(1.02 + t * 0.44, 2.12, -2.32 + t * 0.46))
      camera.lookAt(eye.copy(indoors(2.73, 0.94, -1.52)))
    }
  }
}
