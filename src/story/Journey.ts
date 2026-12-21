import type { Vector3 } from 'three'
import { chapters, journeyEnd, type Step } from './chapters.ts'
import { VillageTrade, jobs, ground, goods, type Line } from './VillageTrade.ts'

export type SceneId = 'intro' | 'ending' | 'outbound' | 'inbound' | 'passage' | number
const fragmentSteps = chapters.filter((s) => s.fragment)
export const shopBike = ground(7.85, -20.5)
export class Journey {
  trade = new VillageTrade()
  language: 0 | 1 = 0
  done = new Set<string>()
  slide = 0
  lid = 0
  plate = 0
  press(id: number) {
    if (this.current.id !== 'plates' || this.scene !== undefined) return false
    if (id !== plateOrder[this.plate]) {
      this.plate = 0
      return false
    }
    if (++this.plate === 3) this.finish('plates')
    return true
  }
  lit = false
  island = false
  attempts = 0
  scene?: SceneId
  elapsed = 0
  get current() {
    return chapters[this.done.size] ?? journeyEnd
  }
  get chapter() {
    return this.current.chapter
  }
  get fragments() {
    return fragmentSteps.reduce((n, s) => n + Number(this.done.has(s.id)), 0)
  }
  get complete() {
    return this.done.has('assemble')
  }
  get tracked() {
    return jobs.find((j) => j.id === this.trade.tracked)
  }
  get side() {
    return this.tracked ? this.trade.target(this.tracked) : undefined
  }
  line(line: Line) {
    return line[this.language]
  }
  finish(id: string, answer?: number[]) {
    const step = this.current
    if (step === journeyEnd || this.scene !== undefined || step.id !== id) return false
    if (id === 'plates' && this.plate !== 3) return false
    if (id === 'light' && !this.trade.light) return false
    if (step.lock && !this.matches(step, answer)) {
      this.attempts++
      return false
    }
    this.done.add(id)
    this.attempts = 0
    if (step.fragment) this.play(step.fragment)
    if (id === 'assemble') this.play('ending')
    return true
  }
  private matches(step: Step, answer?: number[]) {
    const code = step.lock!.answer
    return !!answer && code.length === answer.length && code.every((d, i) => d === answer[i])
  }
  play(scene: SceneId) {
    if (this.scene !== undefined) return
    if (typeof scene === 'number' && (scene < 1 || scene > this.fragments)) return
    this.scene = scene
    this.elapsed = 0
  }
  endScene() {
    this.scene = undefined
    this.elapsed = 0
  }
  // Objectives form one ordered prefix. Derive inventory, unlocks, memories
  // and wallet from that prefix and the one-time trade ledger on every load.
  checkpoint() {
    const t = this.trade
    return {
      done: [...this.done],
      chapter: this.chapter,
      work: { ...t.work },
      bought: [...t.bought],
      money: t.money,
      eaten: t.eaten,
      borrowed: t.borrowed,
      tracked: t.tracked,
      language: this.language,
      lit: this.lit,
      island: this.island,
      plate: this.plate,
      attempts: this.attempts,
    }
  }
  static from(s: ReturnType<Journey['checkpoint']>) {
    if (
      !s ||
      !Array.isArray(s.done) ||
      !s.done.every((id, i) => id === chapters[i]?.id) ||
      !s.work ||
      typeof s.work !== 'object' ||
      Array.isArray(s.work) ||
      !Object.entries(s.work).every(
        ([id, state]) =>
          jobs.some((j) => j.id === id) && ['accepted', 'carrying', 'paid'].includes(state!),
      ) ||
      !Array.isArray(s.bought) ||
      new Set(s.bought).size !== s.bought.length ||
      !s.bought.every((id) => goods.some((g) => g[0] === id)) ||
      ![s.lit, s.island, s.borrowed, s.eaten].every((v) => typeof v === 'boolean') ||
      ![0, 1].includes(s.language) ||
      ![0, 1, 2, 3].includes(s.plate) ||
      !Number.isSafeInteger(s.attempts) ||
      s.attempts < 0 ||
      (s.tracked !== '' && (!jobs.some((j) => j.id === s.tracked) || s.work[s.tracked] === 'paid'))
    )
      return
    const q = new Journey()
    q.done = new Set(s.done)
    const t = q.trade
    t.work = { ...s.work }
    t.bought = [...s.bought]
    t.borrowed = s.borrowed
    if (
      q.chapter !== s.chapter ||
      s.money !== t.money ||
      t.money < 0 ||
      (s.eaten && !t.owns('food')) ||
      (s.borrowed && (t.bought.includes('lantern') || !q.done.has('light'))) ||
      ((s.lit || q.done.has('light')) && !t.light) ||
      (s.island && !q.done.has('sail')) ||
      (s.plate === 3) !== q.done.has('plates') ||
      (s.plate > 0 && !q.done.has('mural'))
    )
      return
    t.eaten = s.eaten
    t.tracked = s.tracked
    q.language = s.language
    q.lit = s.lit
    q.island = s.island
    q.plate = s.plate
    q.attempts = s.attempts
    q.lid = Number(q.done.has('chest'))
    q.slide = Number(q.done.has('panel'))
    return q
  }
  within(feet: Vector3, target: Vector3, r = 2) {
    return Math.hypot(feet.x - target.x, feet.z - target.z) < r && Math.abs(feet.y - target.y) < 2.3
  }
}

export const plateOrder = [2, 0, 1]
