import { MathUtils, Vector3 } from 'three'
import type { Climate } from '../world/Climate.ts'
import { channel, pond } from '../world/plan.ts'
import { coastalDistance, inletDistance } from '../world/regions/west.ts'
import { falls } from '../world/regions/uplandsPlan.ts'
import type { Simulation } from '../physics/Simulation.ts'
import type { Bicycle } from '../vehicles/Bicycle.ts'
import type { ChapterOne } from '../story/ChapterOne.ts'
import type { TreasureHunt } from '../story/TreasureHunt.ts'

// An original pentatonic flute line over a quiet tonic, fifth and drum pulse.
// All voices use oscillators or filtered noise, with no network audio files.
const melody = [
  0,
  2,
  4,
  null,
  7,
  9,
  7,
  null,
  4,
  2,
  0,
  null,
  null,
  null,
  null,
  null,
  7,
  9,
  12,
  14,
  12,
  null,
  9,
  7,
  4,
  null,
  7,
  2,
  0,
  null,
  null,
  null,
]
const up = new Vector3(0, 1, 0)

export function ambience(x: number, z: number) {
  const near = (d: number, range: number) => 1 - MathUtils.smoothstep(d, 0, range)
  return {
    water: Math.max(
      near(Math.abs(z - channel(x)), 24),
      near(pond(x, z), 2.4),
      near(coastalDistance(x, z), 19),
      near(inletDistance(x, z), 22),
      near(Math.hypot(x - falls[0], z - falls[1]), 28),
    ),
    village: Math.max(near(Math.hypot(x + 56, z - 17), 48), near(Math.hypot(x, z + 19), 35)),
  }
}

export class Soundscape {
  music = 0.28
  effects = 0.62
  private ctx?: AudioContext
  private score!: GainNode
  private fx!: GainNode
  private noise!: AudioBuffer
  private layers: GainNode[] = []
  private nextBeat = 0
  private beat = 0
  private nextBird = 0
  private nextVillage = 0
  private wheelPhase = 0
  private mounted = false
  private opened = false
  private lid = false
  private notes = 0
  private mixAt = 0
  private ear = new Vector3()
  private playing = true
  unavailable = false
  enable() {
    if (this.unavailable) return
    try {
      if (!this.ctx) {
        const ctx = (this.ctx = new AudioContext())
        this.score = ctx.createGain()
        this.fx = ctx.createGain()
        this.score.gain.value = this.fx.gain.value = 0
        this.score.connect(ctx.destination)
        this.fx.connect(ctx.destination)
        this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
        const samples = this.noise.getChannelData(0)
        for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1
        for (const freq of [280, 1050, 4300, 2200]) {
          const g = ctx.createGain()
          g.gain.value = 0
          this.layers.push(g)
          this.hiss(freq, g)
        }
        this.volume()
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => (this.unavailable = true))
    } catch {
      this.unavailable = true
    }
  }
  morningBell() {
    if (!this.ctx || this.unavailable) return
    for (const at of [0, 0.39]) {
      this.tone(1320, 1320, 0.76, 0.068, at)
      this.tone(1981, 1981, 0.4, 0.031, at + 0.01)
    }
  }
  volume(active = this.playing) {
    this.playing = active
    if (!this.ctx || this.unavailable) return
    const t = this.ctx.currentTime
    this.score.gain.setTargetAtTime(active ? this.music : 0, t, 0.065)
    this.fx.gain.setTargetAtTime(active ? this.effects : 0, t, 0.05)
  }
  private hiss(freq: number, g: GainNode, duration?: number) {
    const c = this.ctx!,
      source = c.createBufferSource(),
      filter = c.createBiquadFilter()
    source.buffer = this.noise
    source.loop = !duration
    filter.type = 'bandpass'
    filter.frequency.value = freq
    filter.Q.value = 0.84
    source.connect(filter).connect(g).connect(this.fx)
    source.start(0, Math.random() * 2)
    if (duration) source.stop(c.currentTime + duration)
  }
  private tap(freq: number, level: number, duration: number) {
    const c = this.ctx!,
      g = c.createGain()
    g.gain.setValueAtTime(level, c.currentTime)
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + duration)
    this.hiss(freq, g, duration)
  }
  private drip = 0
  mechanism(open: boolean) {
    if (!this.ctx) return
    this.tone(195, 76, 0.15, 0.08)
    if (open) {
      this.tone(440, 440, 0.51, 0.08, 0.17)
      this.tone(660, 660, 0.72, 0.07, 0.35)
    }
  }
  private tone(start: number, end: number, duration: number, level: number, delay = 0, music = false) {
    const c = this.ctx!,
      t = c.currentTime + delay,
      g = c.createGain(),
      o = c.createOscillator()
    o.frequency.setValueAtTime(start, t)
    o.frequency.exponentialRampToValueAtTime(end, t + duration * 0.64)
    g.gain.setValueAtTime(0.00001, t)
    g.gain.exponentialRampToValueAtTime(level, t + Math.min(duration * 0.15, 0.065))
    g.gain.exponentialRampToValueAtTime(0.00001, t + duration)
    o.connect(g).connect(music ? this.score : this.fx)
    o.start(t)
    o.stop(t + duration)
  }
  private phrase(t: number) {
    if (t < this.nextBeat || !this.music) return
    this.nextBeat = t + 0.49
    const note = melody[this.beat]
    if (note !== null) {
      const hz = 392 * 2 ** (note / 12)
      this.tone(hz * 0.983, hz, 1.34, 0.106, 0, true)
      this.tone(hz * 2.002, hz * 2, 0.83, 0.019, 0, true)
    }
    if (this.beat % 8 === 0) {
      this.tone(98, 98, 5, 0.095, 0, true)
      this.tone(147, 147, 4, 0.055, 0.22, true)
    }
    if ([0, 3, 6].includes(this.beat % 8)) this.tone(174, 86, 0.35, 0.13, 0, true)
    this.beat = (this.beat + 1) % melody.length
  }
  tick(
    dt: number,
    sky: Climate,
    sim: Simulation,
    bike: Bicycle,
    story: ChapterOne,
    hunt: TreasureHunt,
    footstep: boolean,
  ) {
    if (!this.ctx || this.unavailable || !this.playing || this.ctx.state !== 'running') return
    const t = this.ctx.currentTime
    this.phrase(t)
    const riding = bike.mode !== 'parked'
    if (t >= this.mixAt) {
      if (
        story.journey &&
        Math.abs(sim.feet.x - 52) < 4 &&
        sim.feet.z < -78 &&
        sim.feet.z > -96 &&
        t >= this.drip
      ) {
        this.drip = t + 1.7 + Math.sin(t) * 0.63
        this.tone(554, 227, 0.28, 0.033)
        this.tone(440, 182, 0.64, 0.017, 0.28)
        this.tone(68, 53, 2.8, 0.04)
      }
      this.mixAt = t + 0.18
      const { water, village } = ambience(sim.feet.x, sim.feet.z)
      const indoors = sim.structures.pick(this.ear.copy(sim.feet).addScaledVector(up, 1.35), up, 11)
      const outside = indoors ? 0.3 : 1
      const gains = [
        (0.105 + 0.085 * sky.rain + 0.02 * Math.sin(t)) * outside,
        0.21 * water * outside,
        0.15 * sky.rain * (0.42 + 0.58 * outside),
        Math.min(0.044, Math.abs(bike.speed) * 0.006),
      ]
      this.layers.forEach((g, i) => g.gain.setTargetAtTime(gains[i], t, 0.19))
      if (t > this.nextBird) {
        this.nextBird = t + 2.6 + 6 * Math.random()
        const f = 1390 + Math.random() * 680,
          level = 0.032 * outside * (1 - sky.rain * 0.8)
        if (sky.daylight > 0.46) {
          this.tone(f, 1.47 * f, 0.22, level)
          this.tone(f * 1.23, f, 0.24, level, 0.21)
        } else for (let i = 0; i < 4; i++) this.tone(3420, 3640, 0.09, level * 0.28, i * 0.12)
      }
      if (t > this.nextVillage) {
        this.nextVillage = t + 8 + Math.random() * 9
        if (village > 0.02 && sky.daylight > 0.4) {
          this.tone(588, 587, 1.68, 0.043 * village)
          this.tone(1179, 1176, 1.24, 0.018 * village, 0.02)
          this.tone(880, 880, 0.75, 0.022 * village, 0.41)
        }
      }
    }
    if (riding) this.wheelPhase += dt * Math.abs(bike.speed) * 2.4
    if (riding ? this.wheelPhase >= 1 : footstep) {
      this.wheelPhase %= 1
      this.tap(riding ? 3750 : 570, riding ? 0.041 : 0.18, riding ? 0.045 : 0.135)
      if (!riding) this.tone(123, 67, 0.13, 0.08)
    }
    if (this.mounted !== riding) {
      this.tap(1580, 0.13, 0.23)
      if (riding) {
        this.tone(1340, 1340, 0.79, 0.062)
        this.tone(2010, 2010, 0.44, 0.03, 0.06)
      }
    }
    if ((hunt.unlocked && !this.opened) || (story.lid > 0 && !this.lid)) {
      this.tap(320, 0.38, 0.9)
      this.tone(236, 108, 0.58, 0.076)
    }
    if (hunt.entries.length > this.notes) {
      this.tone(660, 660, 0.64, 0.059)
      this.tone(990, 990, 0.88, 0.05, 0.13)
    }
    this.notes = hunt.entries.length
    this.opened = hunt.unlocked
    this.lid = story.lid > 0
    this.mounted = riding
  }
}
