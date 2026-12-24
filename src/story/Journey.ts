import type { Vector3 } from 'three'
import { chapters, journeyEnd, type Step } from './chapters.ts'
import { kingdom, beamCount, pillarOrder, endings } from './kingdom.ts'
import { VillageTrade, jobs, ground, goods, type Line } from './VillageTrade.ts'

export type SceneId = 'intro' | 'ending' | 'outbound' | 'inbound' | 'passage' | number
const fragmentSteps = chapters.filter((s) => s.fragment)
export const storySteps = [...chapters, ...kingdom]
export const shopBike = ground(7.85, -20.5)
export class Journey {
  trade = new VillageTrade()
  language: 0 | 1 = 0
  done = new Set<string>()
  slide = 0
  lid = 0
  plate = 0
  mirrors = 0
  pillars = 0
  choice?: number
  activate(i: number) {
    if (this.scene !== undefined || ![0, 1, 2].includes(i)) return false
    if (this.current.kind === 'mirror') {
      this.mirrors ^= 1 << i
      if (beamCount(this.mirrors) === 3) return this.finish('reflection')
      return i < beamCount(this.mirrors)
    }
    if (this.current.kind !== 'pillar') return false
    if (i !== pillarOrder[this.pillars]) {
      this.pillars = 0
      this.attempts++
      return false
    }
    if (++this.pillars === 3) return this.finish('pillars')
    return true
  }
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
    return storySteps[this.done.size] ?? journeyEnd
  }
  get chapter() {
    return this.current.chapter
  }
  get fragments() {
    return fragmentSteps.reduce((n, s) => n + Number(this.done.has(s.id)), 0)
  }
  get assembled() {
    return this.done.has('assemble')
  }
  get complete() {
    return this.done.has('legacy')
  }
  get memoryCount() {
    return this.fragments + Number(this.done.has('emblem')) + Number(this.done.has('records'))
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
    if (id === 'reflection' && beamCount(this.mirrors) !== 3) return false
    if (id === 'pillars' && this.pillars !== 3) return false
    if (id === 'light' && !this.trade.light) return false
    if (id === 'legacy') {
      if (answer?.length !== 1 || !Number.isInteger(answer[0]) || !endings[answer[0]]) return false
      this.choice = answer[0]
      this.trade.tracked = ''
    }
    if (step.lock && !this.matches(step, answer)) {
      this.attempts++
      return false
    }
    this.done.add(id)
    this.attempts = 0
    if (step.fragment) this.play(step.fragment)
    if (step.memory) this.play(step.memory)
    if (id === 'assemble') this.play('ending')
    return true
  }
  private matches(step: Step, answer?: number[]) {
    const code = step.lock!.answer
    return !!answer && code.length === answer.length && code.every((d, i) => d === answer[i])
  }
  play(scene: SceneId) {
    if (this.scene !== undefined) return
    if (typeof scene === 'number' && (!Number.isInteger(scene) || scene < 1 || scene > this.memoryCount))
      return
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
      mirrors: this.mirrors,
      pillars: this.pillars,
      ...(this.choice !== undefined ? { choice: this.choice } : {}),
      attempts: this.attempts,
    }
  }
  static from(s: ReturnType<Journey['checkpoint']>) {
    if (
      !s ||
      !Array.isArray(s.done) ||
      !s.done.every((id, i) => id === storySteps[i]?.id) ||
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
    if (q.complete) {
      if (s.choice === undefined || !Number.isInteger(s.choice) || !endings[s.choice]) return
      q.choice = s.choice
    } else if (s.choice !== undefined) return
    if (s.mirrors !== undefined) q.mirrors = s.mirrors
    if (s.pillars !== undefined) q.pillars = s.pillars
    if (
      !Number.isInteger(q.mirrors) ||
      q.mirrors < 0 ||
      q.mirrors > 7 ||
      ![0, 1, 2, 3].includes(q.pillars) ||
      (q.mirrors !== 0 && !q.done.has('gallery')) ||
      (beamCount(q.mirrors) === 3) !== q.done.has('reflection') ||
      (q.pillars !== 0 && !q.done.has('reflection')) ||
      (q.pillars === 3) !== q.done.has('pillars')
    )
      return
    const t = q.trade
    t.work = { ...s.work }
    t.bought = [...s.bought]
    t.borrowed = s.borrowed
    if (
      (q.chapter !== s.chapter && !(s.chapter === 6 && q.current.id === 'studyMap')) ||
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
