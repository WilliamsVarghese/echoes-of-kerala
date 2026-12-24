import { beacon, coastalDistance } from '../world/regions/west.ts'
import { inGardens } from '../world/regions/tidePlan.ts'
import { tideMap } from './tideMap.ts'
import { edge, northEdge, groundHeight as height, randomSource } from '../world/terrain.ts'
import {
  openWater,
  fields,
  crossings,
  waterLevel,
  plots,
  shops,
  roadMargin,
  pond,
  paddy,
  temple,
  well,
  ruin,
} from '../world/plan.ts'
import type { Vector3 } from 'three'
import type { Bicycle } from '../vehicles/Bicycle.ts'
import type { Walker } from '../life/VillageLife.ts'

function relief() {
  const map = document.createElement('canvas')
  const unit = 3,
    size = 2 * edge * unit
  map.width = size
  map.height = (edge + northEdge) * unit
  const ctx = map.getContext('2d')!
  const pixels = ctx.createImageData(size, map.height),
    rng = randomSource(34)
  for (let j = 0; j < map.height; j++)
    for (let i = 0; i < size; i++) {
      const x = i / unit - edge,
        z = j / unit - northEdge
      const h = height(x, z)
      const shade = (height(x + 0.5, z + 0.5) - h) * 115 + h * 1.4 + rng() * 16
      const line = Math.abs(h - Math.round(h)) < 0.046 ? 22 : 0
      const v = shade + line
      const lane = roadMargin(x, z) < 0
      const water = h < waterLevel && (openWater(x, z) || pond(x, z) < 1.1)
      pixels.data.set(
        water
          ? [35, 114 + v * 0.24, 132 + v * 0.13, 255]
          : coastalDistance(x, z) < 7 && !lane
            ? [227, 202, 148, 255]
            : paddy(x, z) < 0
              ? [115 + v, 133 + v, 45, 255]
              : lane
                ? [201 + v, 169 + v, 106 + v, 255]
                : [38 + v, 79 + v, 56 + v * 0.54, 255],
        (j * size + i) * 4,
      )
    }
  ctx.putImageData(pixels, 0, 0)
  ctx.translate(size / 2, northEdge * unit)
  ctx.scale(unit, unit)
  function mark(x: number, z: number, w: number, d: number, yaw = 0, color = '#ae5633') {
    ctx.save()
    ctx.translate(x, z)
    ctx.rotate(-yaw)
    ctx.fillStyle = color
    ctx.strokeStyle = '#ffdb8d'
    ctx.lineWidth = 0.34
    ctx.fillRect(-w / 2, -d / 2, w, d)
    ctx.strokeRect(-w / 2, -d / 2, w, d)
    ctx.restore()
  }
  for (const p of plots) mark(p.x, p.z, p.w, p.d, p.yaw)
  for (const [x, z] of shops) mark(x, z, 5, 3.7)
  for (const b of crossings) mark(b.x, b.z, b.w * 2, b.l * 2, b.across ? Math.PI / 2 : 0, '#a87a43')
  mark(...beacon, 4, 4, 0, '#e5381f')
  mark(...temple, 14, 11, 0, '#df9632')
  mark(0, -62, 7, 4)
  mark(...well, 2.1, 2.1, 0, '#2d7e87')
  mark(...ruin, 8, 7, 0, '#615640')
  for (const [fx, fz] of fields)
    for (let i = -1; i <= 1; i++)
      for (const j of [-1, 1]) mark(fx + i * 8.47, fz + j * 4.47, 7.74, 8.16, 0, '#899639')
  return map
}

let baseMap: HTMLCanvasElement | undefined
export function worldMap() {
  return (baseMap ??= relief())
}
export function instruments(dial: HTMLCanvasElement, tape: HTMLCanvasElement) {
  const map = worldMap()
  const ctx = dial.getContext('2d')!,
    compass = tape.getContext('2d')!
  let lastX = Infinity,
    lastZ = Infinity,
    lastYaw = Infinity
  const bearings = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  let wasParked = false
  let lastCrowd = 0
  return (pos: Vector3, yaw: number, bike: Bicycle, walkers: Walker[]) => {
    const now = performance.now()
    const parked = bike.mode === 'parked'
    if (
      now - lastCrowd < 125 &&
      wasParked === parked &&
      lastYaw === yaw &&
      Math.abs(pos.x - lastX) + Math.abs(pos.z - lastZ) < 0.035
    )
      return
    wasParked = parked
    lastCrowd = now
    lastX = pos.x
    lastZ = pos.z
    lastYaw = yaw
    ctx.fillStyle = '#132720'
    ctx.fillRect(0, 0, 300, 300)
    const garden = inGardens(pos.y)
    if (garden) tideMap(ctx, pos)
    else
      ctx.drawImage(map, 3 * (pos.x + edge) - 81, 3 * (pos.z + northEdge) - 81, 162, 162, 0, 0, 300, 300)
    ctx.save()
    ctx.translate(150, 150)
    if (!garden)
      for (const w of walkers) {
        if (!w.body.isEnabled()) continue
        const x = ((w.position.x - pos.x) * 300) / 54,
          z = ((w.position.z - pos.z) * 300) / 54
        if (x * x + z * z > 136 ** 2) continue
        ctx.fillStyle = '#92ffe1'
        ctx.strokeStyle = '#0a352e'
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.arc(x, z, 7, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      }
    if (!garden && bike.owned && parked && bike.distance > 2) {
      const scale = Math.min(300 / 54, 125 / bike.distance)
      ctx.save()
      ctx.translate((bike.position.x - pos.x) * scale, (bike.position.z - pos.z) * scale)
      ctx.strokeStyle = '#ffdf94'
      ctx.lineWidth = 3.6
      ctx.fillStyle = '#183229'
      ctx.beginPath()
      ctx.arc(0, 0, 19, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.lineWidth = 2.4
      for (const x of [-8, 8]) {
        ctx.beginPath()
        ctx.arc(x, 4, 5.2, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.stroke(new Path2D('M-8 4 L-3 -5 L1 4 H-8 M1 4 L6 -4 L8 4 M6 -4 L5 -9 H1 M-6 -6 H-1 M-3 -4 H6'))
      ctx.restore()
    }
    ctx.rotate(yaw)
    const glow = ctx.createRadialGradient(0, 0, 12, 0, 0, 141)
    glow.addColorStop(0, '#fff1b875')
    glow.addColorStop(1, '#fff1b800')
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.arc(0, 0, 145, -2.19, -0.95)
    ctx.fill()
    ctx.shadowColor = '#101912'
    ctx.shadowBlur = 8
    ctx.fillStyle = '#fff9dc'
    ctx.strokeStyle = '#332a15'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(0, -24)
    ctx.lineTo(17, 19)
    ctx.lineTo(0, 11)
    ctx.lineTo(-17, 19)
    ctx.closePath()
    ctx.stroke()
    ctx.fill()
    ctx.restore()
    compass.clearRect(0, 0, 800, 120)
    compass.textAlign = 'center'
    const deg = (yaw * 180) / Math.PI
    const start = Math.floor(deg / 5)
    for (let k = start - 16; k <= start + 16; k++) {
      const x = 400 + (k * 5 - deg) * 5.2
      const index = (((k / 9) % 8) + 8) % 8
      const major = k % 9 === 0
      if (major) {
        compass.fillStyle = index === 0 ? '#ffdb87' : '#fff9df'
        compass.font = index % 2 ? 'bold 23px Georgia' : 'bold 33px Georgia'
        compass.fillText(bearings[index], x, 51)
      }
      compass.fillStyle = major ? '#ffe29b' : '#fff8dcbd'
      compass.fillRect(x - 1, 65, major ? 3 : 2, major ? 17 : k % 3 === 0 ? 12 : 6)
    }
  }
}
