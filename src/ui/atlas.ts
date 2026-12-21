import { coastRoad } from '../world/regions/west.ts'
import { teaApproach, fallsPath } from '../world/regions/uplandsPlan.ts'
import { Vector3 } from 'three'
import { edge, northEdge, height } from '../world/terrain.ts'
import type { TreasureHunt } from '../story/TreasureHunt.ts'
import type { Bicycle } from '../vehicles/Bicycle.ts'
import { worldMap } from './instruments.ts'

const landmarks: [string, number, number][] = [
  ['Home', -61, 54],
  ['Beach', -82, 22],
  ['Backwaters', -65, -31],
  ['Lighthouse', -87, -63],
  ['Market', 0, -19],
  ['Lotus Temple', 0, -72],
  ['Rice fields', 39, 2],
  ['Tea Hills', 3, -136],
  ['Upper Falls', 71, -109],
  ['Stone Hollow', 52, -82],
  ['Old Courtyard', 64, -65],
  ['Lotus Pond', -43, -5],
]

// The minimap and atlas sample the exact same canvas. Clicks use its
// displayed bounds so the inverse transform also works when zoomed.
export function drawAtlas(
  container: HTMLElement,
  hunt: TreasureHunt,
  feet: Vector3,
  bike: Bicycle,
  objective: string,
  goal?: Vector3,
  progress?: number,
) {
  const width = edge * 2,
    depth = edge + northEdge
  container.innerHTML = `
 <div class="atlas">
  <div class="viewport"><div class="sheet"><canvas aria-label="North-up map of Vellara"></canvas></div></div>
  <aside><div class="chapterLabel">Vellara</div><h3>World map</h3>
   <p>Select a point to guide Arjun there. The mint marker clears when you arrive.</p>
   <div class="legend"><span>▲ Arjun</span><span>◆ Objective</span><span>● Bicycle</span></div>
   <strong class="distance" aria-live="polite"></strong>
   <div class="zoom"><button title="Zoom out">−</button><button title="Zoom in">+</button></div>
   <button class="clearPin">Clear marker</button>
   <p class="mapGoal"></p>
  </aside>
 </div>`
  const canvas = container.querySelector('canvas')!
  const source = worldMap()
  canvas.width = source.width
  canvas.height = source.height
  const ctx = canvas.getContext('2d')!
  const sheet = container.querySelector<HTMLElement>('.sheet')!
  const viewport = container.querySelector<HTMLElement>('.viewport')!
  const clear = container.querySelector<HTMLButtonElement>('.clearPin')!
  const label = container.querySelector<HTMLElement>('.distance')!
  container.querySelector('.mapGoal')!.textContent = objective
  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.drawImage(source, 0, 0)
    const scale = source.width / width
    ctx.setTransform(scale, 0, 0, scale, edge * scale, northEdge * scale)
    if (hunt.finished) {
      ctx.beginPath()
      for (const [x, z] of [
        [-61, 54],
        ...coastRoad.slice(0, 10),
        [-53, -15],
        [-44, -18],
        [-31, -19],
        [0, -19],
        [0, -72],
        ...teaApproach,
        ...fallsPath,
        [71, -109],
        [52, -93],
        [52, -73],
        [51, -64],
        [57, -57],
        [64, -57],
        [64, -71],
      ])
        ctx.lineTo(x, z)
      ctx.lineWidth = 1.9
      ctx.strokeStyle = '#613b19'
      ctx.stroke()
      ctx.lineWidth = 1.3
      ctx.setLineDash([2, 1])
      ctx.strokeStyle = '#ffe090'
      ctx.stroke()
      ctx.setLineDash([])
    }
    ctx.font = 'bold 6px Georgia'
    ctx.textBaseline = 'middle'
    const visible = landmarks.filter(([name]) => progress === undefined || name !== 'Market')
    if (progress !== undefined) {
      visible.push(['Market shop', 6, -21])
      if (progress >= 2) visible.push(['Fishing island', -85, -38])
      if (progress >= 3) visible.push(['Bungalow', 13, -106])
      if (progress >= 6) visible.push(['Lost kingdom', 64, -65])
    }
    for (const [name, x, z] of visible) {
      if (
        progress !== undefined &&
        (['Old Courtyard', 'Stone Hollow'].includes(name) ||
          (progress < 1 && name === 'Lotus Temple') ||
          (progress < 3 && name === 'Tea Hills') ||
          (progress < 4 && name === 'Upper Falls'))
      )
        continue
      const tx = Math.max(-width / 2 + ctx.measureText(name).width / 2 + 3, x)
      ctx.textAlign = 'center'
      ctx.strokeStyle = '#10251d'
      ctx.lineWidth = 1.9
      ctx.fillStyle = '#fff6ce'
      ctx.strokeText(name, tx, z - 6)
      ctx.fillText(name, tx, z - 6)
    }
    ctx.font = 'bold 8px Georgia'
    ctx.fillText('N', 91, -157)
    ctx.beginPath()
    ctx.moveTo(91, -170)
    ctx.lineTo(88, -162)
    ctx.lineTo(94, -162)
    ctx.fill()
    function symbol(p: Vector3, color: string, shape: string) {
      ctx.save()
      ctx.translate(p.x, p.z)
      const path = new Path2D(shape)
      ctx.strokeStyle = '#132e23'
      ctx.lineWidth = 1.5
      ctx.stroke(path)
      ctx.fillStyle = color
      ctx.fill(path)
      ctx.restore()
    }
    if (bike.owned && bike.mode === 'parked')
      symbol(bike.position, '#ffa384', 'M-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0')
    if (goal) symbol(goal, '#ffcc5c', 'M0 -4L4 0 0 4 -4 0Z')
    symbol(feet, '#fffce0', 'M0 -4L3 3 0 2 -3 3Z')
    if (hunt.pin) symbol(hunt.pin, '#65ffda', 'M0 0Q-8 -9 0 -9Q8 -9 0 0')
    clear.disabled = !hunt.pin
    label.textContent = hunt.pin
      ? Math.round(Math.hypot(hunt.pin.x - feet.x, hunt.pin.z - feet.z)) + ' m to marker'
      : 'No marker set'
  }
  canvas.onclick = (e) => {
    const rect = canvas.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * width - edge,
      z = ((e.clientY - rect.top) / rect.height) * depth - northEdge
    hunt.pin = new Vector3(x, height(x, z), z)
    draw()
  }
  clear.onclick = () => {
    hunt.pin = undefined
    draw()
  }
  let zoom = 1
  container.querySelectorAll<HTMLButtonElement>('.zoom button').forEach((button, i) => {
    button.onclick = () => {
      zoom = Math.min(3, Math.max(1, zoom + (i ? 0.5 : -0.5)))
      sheet.style.width = 100 * zoom + '%'
      viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2
      viewport.scrollTop = (viewport.scrollHeight - viewport.clientHeight) / 2
    }
  })
  draw()
}
