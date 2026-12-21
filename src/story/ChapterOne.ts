import type { Journey } from './Journey.ts'
import { MathUtils, Vector3 } from 'three'
import type { VillageLife } from '../life/VillageLife.ts'
import type { Simulation } from '../physics/Simulation.ts'
import type { Bicycle } from '../vehicles/Bicycle.ts'
import { home } from '../world/regions/west.ts'
import { height } from '../world/terrain.ts'

const c = Math.cos(home.yaw),
  s = Math.sin(home.yaw)
export const floor = height(home.x, home.z)
export function indoors(x: number, y: number, z: number) {
  return new Vector3(home.x + x * c + z * s, floor + y, home.z - x * s + z * c)
}
export const bedside = indoors(-1.72, 0, -1.37)
export const door = indoors(0, 0, 3.4)
export const painting = indoors(0, 1.56, -2.44)
export const openingYaw = Math.PI - home.yaw - Math.atan2(1.72, 4.4)
export const fork = new Vector3(-53, height(-53, 39), 39)
const across = (p: Vector3) => (p.x - home.x) * c - (p.z - home.z) * s
const along = (p: Vector3) => (p.x - home.x) * s + (p.z - home.z) * c
const smooth = MathUtils.smoothstep

type Stage =
  | 'journey'
  | 'free'
  | 'wake'
  | 'rise'
  | 'move'
  | 'leave'
  | 'find'
  | 'mount'
  | 'ride'
  | 'elder'
  | 'return'
  | 'slide'
  | 'box'
  | 'opening'
  | 'letter'
  | 'complete'

// Only observed events and world positions advance a chapter. The view can be
// recreated from this state, including after cancelling an inspection.
export class ChapterOne {
  journey?: Journey
  stage: Stage = 'wake'
  elapsed = 0
  chapter = 1
  private revealed = false
  private eye = new Vector3()
  constructor(
    private sim: Simulation,
    private bike: Bicycle,
    private life: VillageLife,
  ) {}
  reset() {
    this.life.elder.waitForStory = false
    this.revealed = false
    this.chapter = 1
    this.enter('wake')
  }
  checkpoint() {
    const stage = this.stage === 'slide' ? 'return' : this.stage === 'opening' ? 'box' : this.stage
    return { stage, revealed: this.revealed || this.stage === 'slide' }
  }
  restore(stage: Stage, revealed: boolean) {
    this.enter(stage)
    this.revealed = revealed
    this.chapter = stage === 'complete' || stage === 'letter' ? 2 : 1
    this.life.elder.waitForStory = stage === 'ride' || stage === 'elder'
  }
  private enter(stage: Stage) {
    this.elapsed = 0
    this.stage = stage
  }
  get intro() {
    return this.stage === 'wake' || this.stage === 'rise'
  }
  get inspecting() {
    return ['slide', 'box', 'opening', 'letter'].includes(this.stage)
  }
  get locked() {
    return this.intro || this.inspecting || this.journey?.scene !== undefined
  }
  get rise() {
    return this.stage === 'wake' ? 0 : this.stage === 'rise' ? this.elapsed / 1.95 : 1
  }
  get slide() {
    if (this.journey) return this.journey.slide
    return this.stage === 'slide' ? smooth(this.elapsed, 0, 0.95) : Number(this.revealed)
  }
  get lid() {
    if (this.journey) return this.journey.lid
    return this.stage === 'opening'
      ? smooth(this.elapsed, 0, 0.86)
      : Number(this.chapter === 2 || this.stage === 'letter')
  }
  get home() {
    return Math.abs(across(this.sim.feet)) < home.w / 2 && Math.abs(along(this.sim.feet)) < home.d / 2
  }
  get canInspect() {
    if (
      !['return', 'complete'].includes(this.stage) ||
      !this.home ||
      !this.sim.grounded ||
      this.bike.mode !== 'parked' ||
      this.life.speaker
    )
      return false
    const eye = this.eye.copy(this.sim.feet)
    eye.y += 1.4
    return eye.distanceToSquared(painting) < 2.1 ** 2 && !this.sim.structures.occluded(eye, painting)
  }
  get canAsk() {
    return this.stage === 'elder' && this.life.speaker === this.life.elder
  }
  ask() {
    if (!this.canAsk) return false
    this.life.elder.waitForStory = false
    this.enter('return')
    return true
  }
  interact() {
    if (this.stage === 'wake') this.enter('rise')
    else if (this.canInspect) this.enter(this.chapter === 2 ? 'letter' : this.revealed ? 'box' : 'slide')
    else if (this.stage === 'box') this.enter('opening')
    else if (this.stage === 'letter') this.enter('complete')
    else return false
    return true
  }
  dismiss() {
    if (this.stage === 'box') this.enter('return')
    else if (this.stage === 'letter') this.enter('complete')
  }
  tick(dt: number) {
    this.elapsed += dt
    const { sim, bike } = this
    switch (this.stage) {
      case 'rise':
        if (this.rise >= 1) {
          this.enter(this.journey ? 'journey' : 'move')
          this.journey?.play('intro')
        }
        break
      case 'move':
        if (sim.speed > 0.1 && sim.feet.distanceToSquared(bedside) > 0.85 ** 2) this.enter('leave')
        break
      case 'leave':
        if (along(sim.feet) > home.d / 2 + 0.22) this.enter('find')
        break
      case 'find':
        if (bike.canMount || bike.mode !== 'parked') this.enter('mount')
        break
      case 'mount':
        if (bike.mode === 'riding') {
          this.life.elder.waitForStory = true
          this.enter('ride')
        }
        break
      case 'ride':
        // The village has several entrances. Accept the coast and inland lanes.
        if (
          bike.mode === 'riding' &&
          Math.abs(bike.speed) > 0.1 &&
          bike.position.z <= 43 &&
          bike.position.x >= -82
        )
          this.enter('elder')
        break
      case 'slide':
        if (this.slide === 1) {
          this.revealed = true
          this.enter('box')
        }
        break
      case 'opening':
        if (this.elapsed >= 1.35) {
          this.chapter = 2
          this.enter('letter')
        }
        break
    }
  }
  get target() {
    switch (this.stage) {
      case 'move':
      case 'leave':
        return door
      case 'find':
      case 'mount':
        return this.bike.position
      case 'ride':
        return this.bike.mode === 'parked' ? this.bike.position : fork
      case 'elder':
        return this.life.elder.position
      case 'return':
        return this.home ? painting : door
    }
  }
  get trackingBike() {
    return this.target === this.bike.position
  }
  get objective() {
    const mounted = this.bike.mode !== 'parked'
    switch (this.stage) {
      case 'move':
        return ['Walk across the room', 'W A S D to move · Drag to look around']
      case 'leave':
        return ['Step onto the veranda', 'Walk through the open doors']
      case 'find':
      case 'mount':
        if (this.bike.canMount) return ['Mount the bicycle', 'Press E beside the bicycle']
        return mounted
          ? ['Mount the bicycle', 'Get ready to pedal']
          : ['Find your bicycle', 'Look beside the veranda']
      case 'ride':
        return mounted
          ? ['Ride into the village', 'W to pedal · A / D to steer · Space to brake']
          : ['Get back on the bicycle', 'Press E beside the bicycle']
      case 'elder':
        return [
          'Speak with Madhavan',
          mounted ? 'Press E to stop and dismount' : 'Walk close · Press F to talk',
        ]
      case 'return':
        return [
          this.home ? 'Search the sunset painting' : 'Return to your room',
          mounted
            ? 'Press E to dismount near home'
            : this.home
              ? 'Look on the wall beside the bed'
              : 'Find Grandfather’s sunset painting',
        ]
      case 'complete':
        return this.elapsed < 7 ? ['Chapter 2 unlocked', 'A forgotten treasure awaits.'] : undefined
    }
  }
}
