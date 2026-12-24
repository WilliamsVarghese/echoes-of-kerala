import { preferences, defaults, type Overrides } from '../render/graphics.ts'
import { groundOcclusion } from '../render/occlusion.ts'
import { inGardens } from '../world/regions/tidePlan.ts'
import { Vector3 } from 'three'
import { edge, northEdge } from '../world/terrain.ts'
import type { Bicycle } from '../vehicles/Bicycle.ts'
import type { Input } from '../input.ts'
import type { FollowCamera } from '../render/FollowCamera.ts'
import { instruments } from './instruments.ts'
import type { Walker } from '../life/VillageLife.ts'
import { district } from '../world/plan.ts'
import './style.css'

export function createHud(
  input: Input,
  camera: FollowCamera,
  reset: () => void,
  quality: (v: number) => void,
) {
  document.body.insertAdjacentHTML(
    'beforeend',
    `
    <div id="hud">
      <header>
        <div class="brand"><img alt="" src="/crest.svg">
          <div><h1>Echoes of Kerala</h1><p>The Hidden Treasure</p></div>
        </div>
        <div class="actions">
          <button id="fullscreen" title="Toggle fullscreen" aria-label="Toggle fullscreen">
            <svg viewBox="0 0 24 24"><path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/></svg>
          </button>
          <button id="pause" title="Pause and settings (Esc)" aria-label="Pause and settings">
            <svg viewBox="0 0 24 24"><path fill="currentColor" d="M6 4h3v16H6zM15 4h3v16h-3z"/></svg>
          </button>
        </div>
      </header>
      <div id="heading"><canvas id="tape" width="800" height="120" aria-label="Compass"></canvas></div>
      <div class="location">
        <div class="dial"><canvas id="dial" width="300" height="300" aria-label="Trail map"></canvas></div>
        <div><div class="eyebrow" id="skyLabel">Western Ghats</div><h3>Vellara Hills</h3></div>
      </div>
      <div id="cycleMarker" hidden aria-label="Bicycle">
        <svg viewBox="0 0 28 24"><circle cx="6" cy="16" r="4.6"/><circle cx="22" cy="16" r="4.6"/><path d="M6 16l5-9 4 9H6m9 0 5-9 2 9M10 8h10l-1-5h-4M8 6h5"/></svg>
        <small></small>
      </div>
      <div id="mount" hidden><kbd>E</kbd> Ride bicycle</div>
      <div id="speed" hidden><b>0</b> km/h</div>
      <div class="keys" id="rideKeys" hidden>
        <span><kbd>W</kbd><i>Pedal</i></span><span><kbd>A</kbd><kbd>D</kbd><i>Steer</i></span>
        <span><kbd>S</kbd><i>Back up</i></span><span><kbd>Space</kbd><i>Brake</i></span>
        <span><kbd>Shift</kbd><i>Sprint</i></span><span><kbd>E</kbd><i>Dismount</i></span>
      </div>
      <div class="keys" id="walkKeys">
        <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><i>Move</i></span>
        <span><kbd>Shift</kbd><i>Run</i></span>
        <span><kbd>Space</kbd><i>Jump</i></span>
        <span><svg viewBox="0 0 24 28"><rect x="4.5" y="2" width="15" height="24" rx="7.5"/><path d="M12 2v10M5 12h14"/><path fill="currentColor" d="M6 10Q6 4 11 4v6Z"/></svg><i id="look">Drag to look</i></span>
        <span><svg viewBox="0 0 24 28"><rect x="4.5" y="2" width="15" height="24" rx="7.5"/><path d="M12 7v6" stroke-width="3"/></svg>Zoom</span>
      </div>
      <div id="notice" role="status" hidden></div>
    </div>
    <dialog id="settings" aria-labelledby="title">
      <div id="settingsPage">
      <div class="menuTitle"><img alt="" src="/crest.svg"><h2 id="title">Paused</h2>
        <button id="pauseCredits">Credits</button></div>
      <section class="preferences"><div><h4>Controls &amp; graphics</h4>
      <label class="row">Look sensitivity <input type="range" min="0.25" max="2.5" step="0.05" value="1"></label>
      <label class="row">Render quality
        <select><option value="0.75">Low</option><option value="1.4" selected>Medium</option><option value="2">High</option><option value="2.5">Ultra</option></select>
      </label>
      <label class="row">Ground ambient occlusion <input type="checkbox" id="groundAO" checked></label>
      <details class="advanced"><summary>Advanced graphics</summary>
      <label class="row">Resolution<select data-render="resolution"><option value="0">Preset</option><option value="0.65">65%</option><option value="0.85">85%</option><option value="1">100%</option><option value="1.25">125%</option></select></label>
      <label class="row">Shadows<select data-render="shadows"><option value="-1">Preset</option><option value="0">Off</option><option value="768">Low</option><option value="1280">Medium</option><option value="2048">High</option><option value="3072">Ultra</option></select></label>
      <label class="row">Surface textures<select data-render="textures"><option value="0">Preset</option><option value="256">256 px</option><option value="512">512 px</option></select></label>
      <label class="row">Vegetation<select data-render="vegetation"><option value="0">Preset</option><option value="0.75">Sparse</option><option value="1.4">Normal</option><option value="2">Dense</option><option value="2.5">Maximum</option></select></label>
      <label class="row">Anti-aliasing<select data-render="antialias"><option value="-1">Preset</option><option value="0">Off</option><option value="1">MSAA</option></select></label>
      <label class="row">Screen-space AO<select data-render="occlusion"><option value="-1">Preset</option><option value="0">Off</option><option value="1">SSAO</option></select></label>
      </details>
      <h4>Audio</h4>
      <label class="row">Music <input id="music" type="range" min="0" max="100" value="28"></label>
      <label class="row">Sound effects <input id="effects" type="range" min="0" max="100" value="62"></label>
      </div><div><h4>World</h4>
      <label class="row">Weather <select id="weather"><option>Auto</option><option>Clear</option><option>Mist</option><option>Rain</option></select></label>
      <label class="row">Time of day <select id="hour"><option value="">Current</option><option value="6.3">Sunrise</option><option value="12">Noon</option><option value="17.7">Sunset</option><option value="22">Night</option></select></label>
      <h4>Progress</h4><div class="saveActions"><button id="saveGame">Save game</button><button id="loadGame">Load save</button></div>
      <div class="saveActions">
        <button id="exportSave">Export save</button><button id="importSave">Import save</button>
        <button id="backupSave" hidden>Restore backup</button>
        <input hidden type="file" id="saveFile" accept=".json,application/json">
      </div>
      <small id="saveInfo" role="status"></small>
      </div></section>
      <details><summary>How to play</summary>
      <p>Move with WASD, hold Shift to run and press Space to jump. Drag or use the arrow keys to look. Press C to centre the camera behind Arjun. Click to capture the mouse, scroll to zoom and press Esc to release and pause.</p>
      <p>In The Forgotten Past, buy the optional bicycle from Nikhil at the spice market. Press E to mount or dismount. W pedals, A and D steer, Shift sprints and Space brakes. Hold S to brake and back up.</p>
      <p>Mint dots on the map mark villagers. Walk close and press F to talk. Use 1 or 2 to ask a question and F or Esc to leave.</p>
      <p>Follow the gold diamond for the chapter objective. Press F to talk or investigate, J for jobs and memories, I for inventory and M for the map. Use L for light. Return to the title screen to continue or start a new game.</p>
      <p>I opens the inventory, J the journal and M the world map. Press F at a clue. Use Esc to put away your notes.</p>
      </details><button id="resume" autofocus>Resume</button>
      <button id="reset">Return to title</button>
      </div>
      <section id="creditsPage" hidden></section>
    </dialog>
  `,
  )
  const get = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!
  const menu = get<HTMLDialogElement>('dialog')
  const keys = get('#walkKeys')
  const rideKeys = get('#rideKeys')
  const speed = get('#speed')
  const number = get('#speed b')
  const marker = get('#cycleMarker')
  const metres = get('#cycleMarker small')
  const mount = get('#mount')
  const projection = new Vector3()
  let lastMode = 'parked'
  const sensitivity = get<HTMLInputElement>('input')
  const ao = get<HTMLInputElement>('#groundAO')
  const level = get<HTMLSelectElement>('select')
  const notice = get('#notice')
  const update = instruments(get('#dial'), get('#tape'))
  let hideAt = Infinity,
    messageUntil = 0

  const controls = Array.from(menu.querySelectorAll<HTMLSelectElement>('[data-render]'))
  function restoreOptions(options: Partial<Overrides> = {}) {
    for (const control of controls) {
      const key = control.dataset.render as keyof Overrides
      const choice = Array.from(control.options).find((opt) => Number(opt.value) === options[key])
      control.value = choice?.value ?? String(defaults[key])
    }
  }
  function settings() {
    for (const control of controls)
      preferences[control.dataset.render as keyof Overrides] = Number(control.value)
    camera.sensitivity = Number(sensitivity.value)
    groundOcclusion.value = ao.checked
    quality(Number(level.value))
    try {
      localStorage.setItem(
        'kerala.camera.v1',
        JSON.stringify([sensitivity.value, level.value, ao.checked, preferences]),
      )
    } catch {
      /* Session only. */
    }
  }
  try {
    const stored = JSON.parse(localStorage.getItem('kerala.camera.v1') || 'null')
    if (Array.isArray(stored) && Array.from(level.options).some((o) => o.value === stored[1])) {
      sensitivity.value = stored[0]
      level.value = stored[1]
      ao.checked = stored[2] !== false
      restoreOptions(stored[3] ?? {})
      settings()
    }
  } catch {
    /* Use defaults if browser storage is unavailable. */
  }
  sensitivity.oninput = () => (camera.sensitivity = Number(sensitivity.value))
  sensitivity.onchange = ao.onchange = settings
  for (const c of controls) c.onchange = settings
  level.onchange = () => {
    restoreOptions()
    settings()
  }
  input.onPause = (paused) => {
    if (paused && !menu.open) menu.showModal()
    if (!paused && menu.open) {
      menu.close()
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      keys.classList.remove('quiet')
      hideAt = Infinity
    }
  }
  input.onLock = (locked) => {
    get('#look').textContent = locked ? 'Look' : 'Drag to look'
  }
  input.onActivity = () => {
    if (hideAt === Infinity) hideAt = performance.now() + 7700
  }
  get('#pause').onclick = () => input.pause(true)
  get('#resume').onclick = () => input.pause(false)
  get('#reset').onclick = () => {
    reset()
    input.pause(false)
  }
  menu.oncancel = (e) => {
    e.preventDefault()
    input.pause(false)
  }
  const full = get('#fullscreen')
  if (!document.fullscreenEnabled) full.style.display = 'none'
  full.onclick = async () => {
    full.blur()
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      messageUntil = performance.now() + 3000
    }
  }

  const label = get('.location h3')
  return (pos: Vector3, yaw: number, recovery: number, bike: Bicycle, walkers: Walker[]) => {
    const place = inGardens(pos.y) ? 'Tide Gardens' : district(pos.x, pos.z)
    if (label.textContent !== place) label.textContent = place
    update(pos, yaw, bike, walkers)
    if (lastMode !== bike.mode) {
      lastMode = bike.mode
      keys.hidden = bike.mode !== 'parked'
      rideKeys.hidden = speed.hidden = bike.mode !== 'riding' && bike.mode !== 'stopping'
      if (!keys.hidden) hideAt = performance.now() + 5500
    }
    if (!speed.hidden) {
      const n = String(Math.round(3.6 * Math.abs(bike.speed)))
      if (number.textContent !== n) number.textContent = n
    }
    mount.hidden = !bike.canMount
    marker.hidden = !bike.owned || !mount.hidden || bike.mode !== 'parked' || bike.distance > 32
    if (!marker.hidden) {
      camera.camera.updateMatrixWorld()
      projection.copy(bike.position)
      projection.y += 1.65
      projection.project(camera.camera)
      marker.hidden =
        Math.abs(projection.x) > 0.93 ||
        Math.abs(projection.y) > 0.73 ||
        Math.abs(projection.z) > 1 ||
        !bike.visibleFrom(camera.camera.position)
      marker.style.left = (projection.x + 1) * 50 + '%'
      marker.style.top = (1 - projection.y) * 50 + '%'
      const distance = Math.ceil(bike.distance) + ' m'
      if (metres.textContent !== distance) metres.textContent = distance
    }
    keys.classList.toggle('quiet', performance.now() > hideAt)
    const text =
      bike.message ||
      (bike.mode === 'stopping'
        ? 'Stopping to dismount'
        : recovery > 0
          ? 'Deep water · Use the village bridge'
          : performance.now() < messageUntil
            ? 'Fullscreen is unavailable in this browser.'
            : Math.max(Math.abs(pos.x), pos.z) > edge - 6 || pos.z < 6 - northEdge
              ? 'Edge of the exploration area'
              : '')
    if (notice.textContent !== text) {
      notice.hidden = !text
      notice.textContent = text
    }
  }
}
