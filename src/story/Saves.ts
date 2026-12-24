import { Journey } from './Journey.ts'
import { inPalace } from './kingdom.ts'
import { inGardens, prepareGardens, tideLevel } from '../world/regions/tidePlan.ts'
import { Vector3 } from 'three'
import type { ChapterOne } from './ChapterOne.ts'
import { items, type TreasureHunt } from './TreasureHunt.ts'
import type { VillageLife } from '../life/VillageLife.ts'
import type { Simulation } from '../physics/Simulation.ts'
import type { study } from '../world/regions/study.ts'
import type { Bicycle } from '../vehicles/Bicycle.ts'
import type { FollowCamera } from '../render/FollowCamera.ts'
import { weatherModes, type Climate } from '../world/Climate.ts'
import { edge, northEdge, height } from '../world/terrain.ts'

type Slot = 'auto' | 'manual' | 'backup'
const key = (slot: Slot) => 'kerala.progress.v2.' + slot
const classicKey = (slot: Slot) => 'kerala.progress.v1.' + slot
const stages = ['move', 'leave', 'find', 'mount', 'ride', 'elder', 'return', 'box', 'letter', 'complete']
const finite = (v: number) => Number.isFinite(v) && Math.abs(v) < 1e6
const position = (p: number[]) =>
  Array.isArray(p) &&
  p.length === 3 &&
  p.every(finite) &&
  Math.abs(p[0]) <= edge &&
  p[2] >= -northEdge &&
  p[2] <= edge &&
  p[1] > -10 &&
  p[1] < 150
const plain = (s: string) => typeof s === 'string' && s.length < 500 && !/[<>&]/.test(s)
export type Save = ReturnType<Saves['snapshot']>

// Never feed arbitrary storage text into the field book. Reject invalid records
// before touching the live game, including combinations that strand a quest.
export function decode(raw: string | null): Save | undefined {
  if (!raw || raw.length > 40000) return
  try {
    const s: Save = JSON.parse(raw)
    const { stage, revealed } = s.story
    const { bag, entries, illuminated, unlocked } = s.hunt
    if (
      (s.version !== 1 && s.version !== 2) ||
      (s.doorOpen !== undefined && typeof s.doorOpen !== 'boolean') ||
      !Number.isSafeInteger(s.date) ||
      s.date <= 0 ||
      s.date > 8e15 ||
      (s.version === 1 ? !stages.includes(stage) || s.journey !== undefined : stage !== 'journey')
    )
      return
    if (!position(s.feet) || !position(s.bike.position) || (s.pin !== undefined && !position(s.pin)))
      return
    if (
      ![s.facing, s.yaw, s.pitch, s.zoom, s.bike.yaw, s.bike.pitch, s.hour, s.elapsed].every(finite) ||
      s.zoom < 2 ||
      s.zoom > 9 ||
      s.hour < 0 ||
      s.hour >= 24 ||
      s.elapsed < 0 ||
      !weatherModes.includes(s.weather)
    )
      return
    if (
      !Array.isArray(s.met) ||
      s.met.length > 100 ||
      ![revealed, s.bike.riding, illuminated, unlocked, ...s.met].every((b) => typeof b === 'boolean')
    )
      return
    if (
      !Array.isArray(entries) ||
      entries.length > 30 ||
      !entries.every((e) => plain(e.title) && plain(e.note))
    )
      return
    if (
      !Array.isArray(bag) ||
      !bag.every((i) => typeof i === 'string' && Object.hasOwn(items, i)) ||
      new Set(bag).size !== bag.length
    )
      return
    if (
      s.bike.position[1] >= tideLevel - 1 ||
      (s.feet[1] >= tideLevel - 1 && (s.version !== 2 || !inGardens(s.feet[1])))
    )
      return
    if (s.version === 2) {
      if (!s.journey) return
      const q = Journey.from(s.journey)
      if (!q || (s.bike.riding && (!q.trade.owns('bicycle') || q.island)) || revealed) return
      if (
        inGardens(s.feet[1]) &&
        (!q.done.has('vaultDoor') ||
          q.island ||
          s.bike.riding ||
          Math.abs(s.feet[0]) > 21.5 ||
          Math.abs(s.feet[2]) > 21.5 ||
          s.feet[1] < tideLevel)
      )
        return
      if (inPalace(...s.feet)) {
        const z = s.feet[2]
        if (
          !q.done.has('waterGate') ||
          q.island ||
          s.bike.riding ||
          (z < -67 && !q.done.has('royalDoor')) ||
          (z < -73 && !q.done.has('vaultDoor')) ||
          (z < -79 && !q.done.has('secretDoor'))
        )
          return
      }
    }
    const has = (i: keyof typeof items) => bag.includes(i)
    const second = stage === 'complete' || stage === 'letter'
    if (
      second !== has('letter') ||
      (!second && (bag.length || entries.length || illuminated || unlocked))
    )
      return
    if (second) {
      if (
        has('chart') === has('fragment') ||
        has('coin') !== (has('chart') || has('east')) ||
        (has('chart') && has('east'))
      )
        return
      if ((has('lamp') || has('mirror')) && (!has('leaf') || has('lantern'))) return
      const chain = [has('leaf'), has('lantern'), illuminated, has('key'), unlocked, has('coin')]
      if (chain.some((active, i) => active && i > 0 && !chain[i - 1])) return
    }
    return s
  } catch {
    return
  }
}

export class Saves {
  private last = ''
  private lastAt = 0
  error = ''
  constructor(
    private sim: Simulation,
    private bike: Bicycle,
    private story: ChapterOne,
    private hunt: TreasureHunt,
    private life: VillageLife,
    private rig: FollowCamera,
    private sky: Climate,
    private storage: Pick<Storage, 'getItem' | 'setItem'> | undefined,
    readonly preview = false,
    private room?: Pick<ReturnType<typeof study>, 'savedOpen' | 'restore'>,
  ) {}
  snapshot() {
    const { sim, bike, story, hunt, life, rig, sky } = this
    return {
      version: story.journey ? 2 : 1,
      ...(story.journey ? { journey: story.journey.checkpoint() } : {}),
      date: Date.now(),
      feet: sim.feet.toArray(),
      ...(this.room?.savedOpen === undefined ? {} : { doorOpen: this.room.savedOpen }),
      facing: sim.facing,
      yaw: rig.yaw,
      pitch: rig.pitch,
      zoom: rig.zoom,
      story: story.checkpoint(),
      bike: {
        position: bike.position.toArray(),
        yaw: bike.yaw,
        pitch: bike.pitch,
        riding: bike.mode === 'riding',
      },
      hunt: {
        bag: [...hunt.bag],
        entries: [...hunt.entries],
        illuminated: hunt.illuminated,
        unlocked: hunt.unlocked,
      },
      pin: hunt.pin?.toArray(),
      met: life.walkers.map((w) => w.met || w === life.speaker),
      hour: sky.hour,
      weather: sky.mode,
      elapsed: sky.elapsed,
    }
  }
  // v1 contains an incompatible grandfather quest and an already-owned
  // bicycle. Read those originals in place, never write over their slots.
  classic(slot: Slot) {
    if (this.preview) return
    try {
      return decode(this.storage?.getItem(classicKey(slot)) ?? null)
    } catch {
      return
    }
  }
  read(slot: Slot) {
    if (this.preview) return
    if (!this.storage) {
      this.error = 'Storage unavailable · Session only'
      return
    }
    try {
      const raw = this.storage.getItem(key(slot))
      const save = decode(raw)
      if (raw && !save) this.error = 'Unable to read ' + slot + ' save'
      return save ?? this.classic(slot)
    } catch {
      this.error = 'Storage unavailable · Session only'
      return
    }
  }
  get ready() {
    return (
      !this.preview &&
      !this.story.intro &&
      this.story.stage !== 'free' &&
      this.sim.grounded &&
      ['parked', 'riding'].includes(this.bike.mode)
    )
  }
  private signature() {
    const p = this.hunt.pin
    const q = this.story.journey,
      t = q?.trade
    return [
      q?.done.size,
      this.room?.savedOpen,
      this.life.walkers.reduce((count, w) => count + Number(w.met), 0),
      q?.scene,
      q?.plate,
      q?.mirrors,
      q?.pillars,
      q?.choice,
      inPalace(this.sim.feet.x, this.sim.feet.y, this.sim.feet.z),
      inGardens(this.sim.feet.y),
      q?.island,
      q?.lit,
      q?.language,
      q?.attempts,
      t?.tracked,
      t?.bought.length,
      t?.eaten,
      t && Object.values(t.work).join(','),
      this.story.stage,
      this.hunt.entries.length,
      this.bike.mode,
      p?.x,
      p?.z,
      this.sky.mode,
    ].join('/')
  }
  // Keep a single recovery checkpoint. Selecting it swaps the two journeys.
  replaceAuto(record: Save) {
    if (this.preview || (this.story.stage !== 'wake' && !this.ready)) return false
    try {
      if (!this.storage) return false
      const next = JSON.stringify(record)
      if (!decode(next)) return false
      const previous = this.ready ? this.snapshot() : decode(this.storage.getItem(key('auto')))
      const oldBackup = this.storage.getItem(key('backup'))
      if (previous) this.storage.setItem(key('backup'), JSON.stringify(previous))
      try {
        this.storage.setItem(key('auto'), next)
      } catch {
        if (previous && oldBackup !== null) this.storage.setItem(key('backup'), oldBackup)
        return false
      }
      this.error = ''
      return true
    } catch {
      return false
    }
  }
  write(slot: Exclude<Slot, 'backup'>) {
    if (!this.ready) return false
    try {
      if (!this.storage) throw Error()
      this.storage.setItem(key(slot), JSON.stringify(this.snapshot()))
      this.error = ''
      if (slot === 'auto') {
        this.last = this.signature()
        this.lastAt = this.sky.elapsed
      }
      return true
    } catch {
      this.error = 'Save failed · Check browser storage'
      this.lastAt = this.sky.elapsed
      this.last = this.signature()
      return false
    }
  }
  autosave(force = false) {
    if (this.ready && (force || this.sky.elapsed - this.lastAt >= 15 || this.signature() !== this.last))
      this.write('auto')
  }
  reset() {
    this.last = ''
    this.lastAt = 0
  }
  restore(s: Save, updateSites: (state: TreasureHunt) => void) {
    const { sim, bike, story, hunt, life, rig, sky } = this
    life.reset()
    life.walkers.forEach((w, i) => (w.met = !!s.met[i]))
    story.journey = s.journey ? Journey.from(s.journey) : undefined
    bike.owned = !story.journey || story.journey.trade.owns('bicycle')
    story.restore(s.story.stage, s.story.revealed)
    hunt.reset()
    for (const item of s.hunt.bag) hunt.bag.add(item)
    hunt.entries.push(...s.hunt.entries)
    hunt.illuminated = s.hunt.illuminated
    hunt.unlocked = s.hunt.unlocked
    hunt.gateLift = Number(hunt.unlocked)
    hunt.chestLift = Number(hunt.bag.has('coin'))
    if (s.pin) hunt.pin = new Vector3().fromArray(s.pin)
    sky.restore(s.hour, s.elapsed, s.weather)
    rig.reset(s.yaw)
    rig.pitch = s.pitch
    rig.zoom = s.zoom
    // Move the gate collider before synchronizing the physics world. A save
    // taken in the passage must never resume inside the closed door.
    updateSites(hunt)
    // Legacy saves can sit below a raised ridge. Preserve elevated positions
    // on steps and furniture, as well as the player's original XZ coordinates.
    const [x, y, z] = s.feet
    if (inGardens(y)) prepareGardens(sim)
    this.room?.restore(x, z, s.doorOpen)
    sim.reset(x, z, story.journey && inPalace(x, y, z) ? -5.97 : Math.max(y, height(x, z)))
    sim.facing = s.facing
    bike.restore(s.bike.position, s.bike.yaw, s.bike.pitch, s.bike.riding)
    if (!s.bike.riding) {
      sim.world.step()
      for (let i = 0; i < 8; i++) sim.tick(0, 0, 0, false, false)
    }
    this.reset()
  }
}
