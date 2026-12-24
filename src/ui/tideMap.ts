import type { Vector3 } from 'three'
import { arch, paths, shrines } from '../world/regions/tidePlan.ts'
import type { Journey } from '../story/Journey.ts'

// North up in the book and on the compass. Both use the physical causeways.
export function tideMap(ctx: CanvasRenderingContext2D, pos: Vector3, q?: Journey) {
  ctx.save()
  const size = ctx.canvas.width
  const scale = size / (q ? 50 : 54)
  ctx.translate(size / 2, size / 2)
  ctx.scale(scale, scale)
  if (!q) ctx.translate(-pos.x, -pos.z)
  ctx.fillStyle = '#0c2824'
  ctx.fillRect(-60, -60, 120, 120)
  ctx.fillStyle = '#18555b'
  ctx.fillRect(-21.5, -21.5, 43, 43)
  ctx.fillStyle = '#b89c63'
  for (const [x, z, w, d] of paths) ctx.fillRect(x - w / 2, z - d / 2, w, d)
  for (const {
    id,
    name,
    at: { x, z },
  } of shrines) {
    ctx.fillStyle = q?.done.has(id) ? '#78ebcc' : q?.current.id === id ? '#ffd168' : '#773827'
    ctx.fillRect(x - 2.45, z - 2.45, 4.9, 4.9)
    if (q) label(name, x, z + Math.sign(z) * 5.8)
  }
  function label(name: string, x: number, z: number) {
    ctx.font = 'bold 1.7px Georgia'
    ctx.textAlign = 'center'
    ctx.fillStyle = '#ffefcb'
    ctx.fillText(name, x, z + 0.55)
  }
  ctx.fillStyle = '#ffe2a1'
  ctx.fillRect(-2, arch.z - 0.7, 4, 1.4)
  ctx.fillStyle = '#ff96ad'
  ctx.beginPath()
  ctx.arc(0, 0, 2.2, 0, Math.PI * 2)
  ctx.fill()
  if (q) {
    label('Palace gate', 0, 23)
    label('↑  N', 0, -23)
    ctx.fillStyle = '#fffbe5'
    ctx.strokeStyle = '#0a2421'
    ctx.lineWidth = 0.25
    ctx.beginPath()
    ctx.arc(pos.x, pos.z, 0.79, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()
}
