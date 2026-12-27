import type { Input } from '../input.ts'
import type { FollowCamera } from '../render/FollowCamera.ts'
import type { QuestRuntime } from '../story/QuestRuntime.ts'
import type { Bicycle } from '../vehicles/Bicycle.ts'
import './mobile.css'

export const touchDevice =
  typeof window !== 'undefined' &&
  (matchMedia('(pointer: coarse)').matches ||
    (navigator.maxTouchPoints > 0 && matchMedia('(hover: none)').matches))

export function deviceHint(text: string) {
  if (!touchDevice) return text
  return text
    .replace('W A S D to walk', 'Drag the stick')
    .replace(/ · F$/, ' · Tap the prompt')
    .replace('F at the island landing', 'Tap the prompt at the landing')
    .replace('or press R', 'or tap Return')
    .replace('J for', 'Journal for')
}

// Both APIs are optional. Physical rotation and ordinary browser play work
// even on platforms which don't allow an HTML game to take over the screen.
export async function enterLandscape() {
  if (!document.fullscreenElement && document.fullscreenEnabled)
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
  const orientation = screen.orientation as ScreenOrientation & {
    lock?(mode: 'landscape'): Promise<void>
  }
  try {
    await orientation?.lock?.('landscape')
  } catch {
    // The portrait screen keeps the physical rotation instructions visible.
  }
}

export function mobileControls(
  input: Input,
  rig: FollowCamera,
  canvas: HTMLCanvasElement,
  bike: Bicycle,
  route: QuestRuntime,
) {
  if (!touchDevice) return { portrait: () => false, update() {} }
  document.documentElement.classList.add('touch')
  const hud = document.querySelector<HTMLElement>('#hud')!
  document.body.insertAdjacentHTML(
    'beforeend',
    `
    <section id="turnPhone" hidden>
      <img src="/crest.svg" width="66" alt="">
      <h2>Echoes of Kerala</h2>
      <svg viewBox="0 0 80 68" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><rect x="9" y="17" width="62" height="34" rx="6"/><path d="M63 29v10M15 10Q39-8 62 10m-11 0h11l-2-8M65 58Q41 76 18 58m11 0H18l2 8"/></svg>
      <strong>Turn your phone sideways</strong>
      <p>Enable auto-rotate to play in landscape.</p>
      <button>Enter fullscreen</button>
    </section>`,
  )
  hud.insertAdjacentHTML(
    'beforeend',
    `
    <div id="touchPad" hidden>
      <div id="stick" aria-label="Drag to move, push farther to run"><i></i></div>
      <button id="touchJump">Jump</button>
      <button id="touchRide" hidden>Ride</button>
      <button id="touchReturn" hidden>Return</button>
      <button id="touchCentre" aria-label="Centre camera"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="7"/><path d="M12 1v7m0 8v7M1 12h7m8 0h7"/></svg></button>
    </div>`,
  )
  const get = (selector: string) => document.querySelector<HTMLElement>(selector)!
  const turn = get('#turnPhone'),
    full = get('#turnPhone button')
  const portrait = matchMedia('(orientation: portrait)')
  const rotate = () => {
    turn.hidden = !portrait.matches
    full.hidden = !document.fullscreenEnabled || !!document.fullscreenElement
    input.clear()
  }
  rotate()
  portrait.addEventListener('change', rotate)
  document.addEventListener('fullscreenchange', rotate)
  full.onclick = () =>
    void enterLandscape().catch(() => {
      full.hidden = true
      get('#turnPhone p').textContent = 'Fullscreen unavailable. Rotate your phone to play here.'
    })
  const stick = get('#stick'),
    knob = get('#stick i'),
    pad = get('#touchPad')
  const jump = get('#touchJump'),
    ride = get('#touchRide'),
    back = get('#touchReturn')
  const { touch } = input
  let driver: number | undefined, pedal: number | undefined
  const fingers = new Map<number, { x: number; y: number }>()
  function center() {
    driver = undefined
    touch.forward = touch.right = 0
    touch.run = false
    knob.style.transform = ''
    stick.classList.remove('fast')
  }
  input.resetTouch = () => {
    center()
    fingers.clear()
    pedal = undefined
    touch.brake = false
  }
  function move(e: PointerEvent) {
    if (e.pointerId !== driver) return
    const box = stick.getBoundingClientRect()
    const x = e.clientX - box.left - box.width / 2,
      y = e.clientY - box.top - box.height / 2
    const length = Math.hypot(x, y),
      radius = box.width * 0.34,
      scale = Math.min(1, radius / Math.max(1, length))
    knob.style.transform = 'translate(' + x * scale + 'px,' + y * scale + 'px)'
    const strength = Math.max(0, Math.min(1, (length / radius - 0.16) / 0.56)) / Math.max(1, length)
    touch.right = x * strength
    touch.forward = -y * strength
    touch.run = length > radius * 0.94
    stick.classList.toggle('fast', touch.run)
  }
  stick.onpointerdown = (e) => {
    if (!input.canMove || driver !== undefined) return
    driver = e.pointerId
    stick.setPointerCapture(driver)
    move(e)
  }
  stick.onpointermove = move
  stick.onlostpointercapture = (e) => {
    if (e.pointerId === driver) center()
  }
  jump.onpointerdown = (e) => {
    if (!input.canMove || pedal !== undefined) return
    pedal = e.pointerId
    jump.setPointerCapture(pedal)
    if (bike.mode === 'parked') input.touchJump()
    else touch.brake = true
  }
  jump.onlostpointercapture = (e) => {
    if (e.pointerId === pedal) {
      pedal = undefined
      touch.brake = false
    }
  }
  ride.onclick = () => input.touchBicycle()
  back.onclick = () => input.bookKey('KeyR')
  get('#touchCentre').onclick = () => rig.recenter()
  canvas.addEventListener('pointerdown', (e) => {
    if (!input.canMove || e.pointerType !== 'touch' || fingers.size >= 2) return
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove', (e) => {
    const p = fingers.get(e.pointerId)
    if (!p || !input.canMove) return
    const other = fingers.size === 2 ? [...fingers.values()].find((v) => v !== p) : undefined
    if (other)
      rig.scroll(
        (Math.hypot(p.x - other.x, p.y - other.y) -
          Math.hypot(e.clientX - other.x, e.clientY - other.y)) *
          4,
      )
    else rig.orbit((e.clientX - p.x) * 1.65, (e.clientY - p.y) * 1.65)
    p.x = e.clientX
    p.y = e.clientY
  })
  canvas.addEventListener('lostpointercapture', (e) => fingers.delete(e.pointerId))
  return {
    portrait: () => portrait.matches,
    update() {
      if (pad.hidden === input.canMove) pad.hidden = !input.canMove
      if (pad.hidden) return
      const riding = bike.mode !== 'parked'
      const canRide = riding || bike.canMount
      const canReturn = route.garden || route.underground || route.palace
      if (ride.hidden === canRide) ride.hidden = !canRide
      if (back.hidden === canReturn) back.hidden = !canReturn
      const label = riding ? 'Brake' : 'Jump'
      if (jump.textContent !== label) {
        jump.textContent = label
        ride.textContent = riding ? 'Get off' : 'Ride'
      }
    },
  }
}
