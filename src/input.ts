import type { FollowCamera } from './render/FollowCamera.ts'

export class Input {
  readonly held = new Set<string>()
  private jump = false
  private interact = false
  private dragging = false
  private travel = 0
  paused = false
  reading = false
  bookKey = (_code: string) => false
  talking = false
  private cinematic = false
  storyKey = (_code: string) => false
  dialogueKey = (_code: string) => false
  onPause = (_paused: boolean) => {}
  onActivity = () => {}
  onLock = (_locked: boolean) => {}

  constructor(
    private canvas: HTMLCanvasElement,
    camera: FollowCamera,
  ) {
    window.addEventListener('keydown', (e) => {
      if (
        !this.paused &&
        !this.talking &&
        !this.cinematic &&
        !e.altKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.repeat &&
        this.bookKey(e.code)
      ) {
        e.preventDefault()
        return
      }
      if (this.reading) return
      if (!this.paused && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && this.storyKey(e.code)) {
        e.preventDefault()
        return
      }
      if (!this.paused && !e.ctrlKey && !e.metaKey && !e.altKey && (this.talking || e.code === 'KeyF')) {
        if (e.repeat || this.dialogueKey(e.code)) e.preventDefault()
        return
      }
      if (e.key === 'Escape' && !e.repeat) {
        e.preventDefault()
        if (document.pointerLockElement) this.pause(true)
        else this.pause(!this.paused)
        return
      }
      if (this.paused || e.ctrlKey || e.metaKey || e.altKey) return
      if (
        [
          'Space',
          'KeyW',
          'KeyA',
          'KeyS',
          'KeyD',
          'KeyE',
          'KeyC',
          'ShiftLeft',
          'ShiftRight',
          'ArrowLeft',
          'ArrowRight',
          'ArrowUp',
          'ArrowDown',
        ].includes(e.code)
      ) {
        if (e.target instanceof HTMLButtonElement && e.code === 'Space') return
        e.preventDefault()
        if (e.repeat) return
        this.held.add(e.code)
        if (e.code === 'Space') this.jump = true
        if (e.code === 'KeyE') this.interact = true
        if (e.code === 'KeyC') camera.recenter()
        this.onActivity()
      }
    })
    window.addEventListener('keyup', (e) => this.held.delete(e.code))
    canvas.addEventListener('pointerdown', (e) => {
      if (this.paused || this.reading || this.cinematic || document.pointerLockElement || e.button !== 0)
        return
      this.dragging = true
      this.travel = 0
      canvas.setPointerCapture(e.pointerId)
    })
    window.addEventListener('mousemove', (e) => {
      if (
        this.paused ||
        this.reading ||
        this.cinematic ||
        (!this.dragging && !document.pointerLockElement)
      )
        return
      this.travel += Math.abs(e.movementX) + Math.abs(e.movementY)
      camera.orbit(e.movementX, e.movementY)
    })
    canvas.addEventListener('pointerup', () => (this.dragging = false))
    canvas.addEventListener('click', (e) => {
      if (
        !this.talking &&
        !this.reading &&
        !this.cinematic &&
        !this.paused &&
        !document.pointerLockElement &&
        this.travel < 5 &&
        e.button === 0
      )
        this.lock()
    })
    canvas.addEventListener('lostpointercapture', () => (this.dragging = false))
    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === canvas
      this.onLock(locked)
      if (!locked && !this.talking && !this.cinematic && !this.reading) this.pause(true)
      else if (locked && (this.paused || this.talking || this.cinematic || this.reading))
        document.exitPointerLock()
    })
    document.addEventListener('pointerlockerror', () => this.onLock(false))
    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault()
        if (!this.paused && !this.cinematic && !this.reading)
          camera.scroll(e.deltaY * (e.deltaMode ? 20 : 1))
      },
      { passive: false },
    )
    window.addEventListener('blur', () => this.clear())
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && !this.reading) this.pause(true)
    })
  }

  private async lock() {
    try {
      await this.canvas.requestPointerLock?.()
    } catch {
      this.onLock(false)
    }
  }

  dialogue(active: boolean) {
    this.clear()
    this.talking = active
    if (active && document.pointerLockElement) document.exitPointerLock()
  }

  book(active: boolean) {
    this.clear()
    this.reading = active
    if (active && document.pointerLockElement) document.exitPointerLock()
  }

  storyScene(active: boolean) {
    if (this.cinematic === active) return
    this.clear()
    this.cinematic = active
    if (active && document.pointerLockElement) document.exitPointerLock()
  }

  private clear() {
    this.held.clear()
    this.dragging = this.jump = false
    this.interact = false
  }

  pause(value: boolean) {
    this.clear()
    this.paused = value
    if (value && document.pointerLockElement) document.exitPointerLock()
    this.onPause(value)
  }

  axis(plus: string, minus: string) {
    return Number(this.held.has(plus)) - Number(this.held.has(minus))
  }

  consumeJump() {
    const queued = this.jump
    this.jump = false
    return queued
  }

  consumeInteract() {
    const queued = this.interact
    this.interact = false
    return queued
  }
}
