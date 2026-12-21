import * as T from 'three'
import { plates } from '../../story/chapters.ts'
import { plateOrder } from '../../story/Journey.ts'
import type { QuestRuntime } from '../../story/QuestRuntime.ts'
import { Build, teak, gold, wood, lamp } from '../build.ts'
import type { Simulation } from '../../physics/Simulation.ts'

export function underfall(scene: T.Scene, sim: Simulation) {
  const stones = plates.map((p, i) => {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#544a3e'
    ctx.fillRect(0, 0, 256, 256)
    ctx.lineWidth = 7
    ctx.strokeStyle = '#cea463'
    ctx.strokeRect(10, 10, 236, 236)
    ctx.fillStyle = '#ffe4a5'
    ctx.textAlign = 'center'
    ctx.font = '112px Georgia'
    ctx.fillText(['❀', '≋', '☾'][i], 128, 143)
    ctx.font = 'bold 32px Georgia'
    ctx.fillText(['LOTUS', 'WAVE', 'MOON'][i], 128, 208)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    const stone = new T.Mesh(
      new T.BoxGeometry(1.11, 0.09, 1.09),
      new T.MeshStandardMaterial({ map, roughness: 0.92, emissiveMap: map, emissive: 0xffffff }),
    )
    stone.rotation.x = -Math.atan(0.5)
    stone.position.copy(p)
    stone.castShadow = stone.receiveShadow = true
    scene.add(stone)
    return stone
  })
  const gear = new Build(scene, sim, 'Krishnan’s equipment', 52, -94.58)
  gear.box(wood, 0, 0.3, 0, 0.74, 0.59, 0.34)
  for (const s of [-1, 1]) gear.box(teak, s * 0.22, 0.34, 0.18, 0.082, 0.45, 0.054)
  gear.post(gold, 0, 0.636, 0, 0.28, 0.087)
  gear.box(0xb13526, 0, 0.69, 0, 0.03, 0.02, 0.22, false, 0.5)
  gear.beam(wood, [-0.7, 0, 0.28], [-0.3, 1.12, -0.02], 0.07)
  const kit = gear.finish()
  const spare = new Build(scene, sim, 'Portable oil lamp', 71, -109)
  lamp(spare, 0, 0.7, 0, 0.74)
  const oil = spare.finish()
  const lantern = new T.PointLight(0xffcb79, 0, 7, 1.7)
  const torch = new T.SpotLight(0xfff7d9, 0, 13, 0.51, 0.6, 1.3)
  scene.add(lantern, torch, torch.target)
  return (route: QuestRuntime, camera: T.PerspectiveCamera) => {
    const q = route.game,
      feet = route.sim.feet
    const active = q?.lit && q.scene === undefined
    torch.visible = !!active && q.trade.owns('torch')
    lantern.visible = !!active && !torch.visible
    kit.visible = !!q?.done.has('stone')
    oil.visible = !!q?.done.has('spray') && !q.trade.light
    if (active) {
      lantern.position.copy(feet).y += 1.32
      lantern.position.x -= 0.42
      lantern.position.z -= 0.56
      lantern.intensity = 2.1
      torch.position.copy(lantern.position)
      torch.intensity = 29
      camera.getWorldDirection(torch.target.position).multiplyScalar(4).add(torch.position)
    }
    stones.forEach((s, i) => {
      s.visible = !!q?.done.has('enter')
      const pressed = !!q && plateOrder.indexOf(i) < q.plate
      s.material.emissiveIntensity = pressed ? 1.32 : 0.19
      s.position.y = plates[i].y + (pressed ? 0.008 : 0.058)
    })
  }
}
