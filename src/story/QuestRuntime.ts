import { Vector3 } from 'three'
import { arch, gate, inGardens, landing, prepareGardens, shrines } from '../world/regions/tidePlan.ts'
import type { Simulation } from '../physics/Simulation.ts'
import type { VillageLife } from '../life/VillageLife.ts'
import type { Bicycle } from '../vehicles/Bicycle.ts'
import type { ChapterOne } from './ChapterOne.ts'
import { stations, bank, jetty, plates } from './chapters.ts'
import { jobs, ground, type Line } from './VillageTrade.ts'
import { shopBike } from './Journey.ts'
import {
  inPalace,
  meeraAt,
  stairs,
  threshold,
  reflectors,
  pillars,
  beamCount,
  pillarOrder,
} from './kingdom.ts'

const pool = ground(71, -113.3),
  shore = ground(71, -109.93),
  spray = ground(71, -117.12),
  exit = ground(52, -78.8)
const indoorSteps = new Set([
  'room',
  'leela',
  'bag',
  'journal',
  'study',
  'photo',
  'note',
  'panel',
  'chest',
  'first',
])
export class QuestRuntime {
  constructor(
    readonly story: ChapterOne,
    readonly sim: Simulation,
    readonly bike: Bicycle,
    readonly life: VillageLife,
  ) {}
  get game() {
    return this.story.journey
  }
  start() {
    this.post = undefined
    const q = this.game
    this.pressed =
      q?.current.id === 'plates' ? plates.findIndex((p) => q.within(this.sim.feet, p, 0.62)) : -1
    this.bike.owned = !q || q.trade.owns('bicycle')
    if (q && !this.bike.owned) this.bike.restore(shopBike.toArray(), 1.35, 0, false)
    for (const w of this.life.walkers) {
      const point = q ? stations[this.name(w.person.name)] : undefined
      if (point) w.stationAt(point)
    }
    this.placeMeera()
  }
  private post?: Vector3
  private placeMeera() {
    const q = this.game
    if (!q?.assembled) return
    const point = meeraAt(q)
    if (this.post === point) return
    this.life.walkers.find((w) => w.person.name === 'Meera')?.stationAt(point)
    this.post = point
  }
  get palace() {
    const p = this.sim.feet
    return inPalace(p.x, p.y, p.z)
  }
  get garden() {
    return inGardens(this.sim.feet.y)
  }
  get seekingTreasure() {
    return shrines.some((s) => s.id === this.game?.current.id)
  }
  travelGarden(enter: boolean) {
    if (!this.available || !this.game?.done.has('vaultDoor')) return
    if (enter) {
      if (!this.palace || !this.game.within(this.sim.feet, gate, 2.25)) return
      prepareGardens(this.sim)
      this.move(landing)
    } else {
      if (!this.garden) return
      this.move(new Vector3(64, -6, -75.6))
    }
    this.facePassage()
  }
  passage(enter: boolean) {
    if (!this.available || !this.game?.done.has('waterGate')) return
    this.move(enter ? stairs : ground(64, -66))
    this.facePassage()
    if (enter) this.game.lit = true
  }
  name(id: string) {
    return id === 'Biju' ? 'Ravi' : id
  }
  locate(at?: string | Vector3) {
    if (typeof at !== 'string') return at
    return this.life.walkers.find((w) => this.name(w.person.name) === at)?.position
  }
  private pressed = -1
  facePassage = () => {}
  cue = (_open: boolean) => {}
  get underground() {
    const p = this.sim.feet
    return p.x > 46 && p.x < 56.4 && p.z < -78 && p.z > -96 && p.y < 6
  }
  recover() {
    if (this.garden) return this.travelGarden(false)
    if (this.palace) return this.passage(false)
    const q = this.game
    if (!q || !this.available || !q.done.has('enter') || !this.underground) return
    this.pressed = -1
    if (q.done.has('fifth')) this.move(ground(71, -108))
    else if (q.done.has('plates')) this.move(ground(52, -88))
    else {
      q.plate = 0
      this.move(ground(52, -80.2))
    }
  }
  // Cross the original boulder ring without deleting the rocks or modifying their colliders.
  crossRocks() {
    const id = this.nearby?.id
    if (id === 'wade' || id === 'climb') this.move(id === 'wade' ? pool : shore)
  }
  get target() {
    const q = this.game
    if (!q) return
    if (q.island) return q.done.has('third') ? jetty : this.locate(q.current.at)
    if (q.done.has('enter') && !q.done.has('fifth') && !this.underground) return spray
    if (!q.island && q.done.has('sail') && !q.done.has('third')) return bank
    const point =
      q.current.kind === 'mirror'
        ? reflectors[beamCount(q.mirrors)]
        : q.current.kind === 'pillar'
          ? pillars[pillarOrder[q.pillars]]
          : this.locate(q.current.at)
    if (this.garden) return this.seekingTreasure ? point : arch
    if (this.seekingTreasure) return this.palace ? gate : threshold
    if (q.done.has('waterGate')) {
      if (this.palace && (!point || point.y >= -2)) return stairs
      if (!this.palace && point && point.y < -2) return threshold
    }
    return point
  }
  move(p: Vector3) {
    this.sim.reset(p.x, p.z, p.y + 0.03)
    for (let i = 0; i < 8; i++) this.sim.tick(0, 0, 0, false, false)
    this.sim.recovered = true
  }
  get side() {
    if (this.garden || this.seekingTreasure) return
    return this.locate(this.game?.side)
  }
  get available() {
    return (
      this.story.stage === 'journey' &&
      !this.story.locked &&
      this.bike.mode === 'parked' &&
      this.sim.grounded
    )
  }
  get nearby() {
    const q = this.game
    if (!q || !this.available) return
    const step = q.current
    const p = this.sim.feet
    if (this.garden) {
      if (q.within(p, arch, 2.1)) return { id: 'returnVault', label: 'Return to the palace' }
      if (this.seekingTreasure && this.target && q.within(p, this.target, step.range))
        return { id: 'story', label: step.title }
      return
    }
    if (q.done.has('vaultDoor') && this.palace && q.within(p, gate, 2.25))
      return { id: 'enterGarden', label: 'Enter the Tide Gardens' }
    if (q.done.has('waterGate')) {
      if (this.palace && p.z > -59.8 && q.within(p, stairs, 1.6))
        return { id: 'ascend', label: 'Return to the courtyard' }
      if (!this.palace && q.within(p, threshold, 1.6))
        return { id: 'descend', label: 'Descend into the palace' }
    }
    if (q.done.has('repair') && q.within(p, q.island ? jetty : bank, 1.95))
      return { label: q.island ? 'Return to the riverbank' : 'Board Ravi’s canoe', id: 'ferry' }
    if (q.island && q.done.has('third')) return
    if (q.done.has('falls')) {
      if (q.within(p, shore, 1.44) && step.id !== 'light')
        return { id: 'wade', label: 'Step over the rocks into the pool' }
      if (q.within(p, pool, 1.6)) return { id: 'climb', label: 'Climb back to the bank' }
    }
    if (q.done.has('enter') && q.within(p, spray)) return { id: 'tunnel', label: 'Enter Stone Hollow' }
    if (q.done.has('enter') && q.within(p, exit, 0.78))
      return { id: 'back', label: 'Return to the waterfall' }
    const target = this.target
    if (this.palace && (step.kind === 'mirror' || step.kind === 'pillar')) {
      const mirror = step.kind === 'mirror'
      const i = (mirror ? reflectors : pillars).findIndex((v) => q.within(p, v, 1.45))
      if (i >= 0)
        return {
          id: 'mechanism',
          index: i,
          label: mirror
            ? 'Turn mirror ' + (i + 1)
            : 'Touch pillar · ' + (i + 1) + ' ring' + (i ? 's' : ''),
        }
      return
    }
    const inside =
      (!indoorSteps.has(step.id) || this.story.home) &&
      (!(step.chapter === 5 && q.done.has('bungalow')) ||
        (Math.abs(p.x - 13) < 2.54 && Math.abs(p.z + 105.55) < 2.24)) &&
      (!(q.island && q.done.has('hut')) || (Math.abs(p.x + 86) < 2.54 && Math.abs(p.z + 39) < 2.24))
    if (
      inside &&
      target === this.locate(step.at) &&
      target &&
      q.within(p, target, step.range ?? 2.15) &&
      step.kind !== 'reach' &&
      step.kind !== 'plate'
    ) {
      return { label: typeof step.at === 'string' ? 'Talk to ' + step.at : step.title, id: 'story' }
    }
    for (const j of jobs)
      if (q.trade.work[j.id] === 'accepted' && q.within(p, j.at)) return { label: j.task, id: j.id }
    const npc = this.life.nearby(this.bike)
    if (npc) {
      const id = this.name(npc.person.name)
      return { id, label: id === 'Nikhil' ? 'Shop with Nikhil' : 'Talk to ' + id }
    }
  }
  get caption() {
    if (this.game?.scene === 'ending') return 'CHAPTER 6 COMPLETE'
    if (this.game?.scene === 'passage') return 'Stone Hollow'
    return this.game?.scene === 'intro' ? 'I · Vellara Hills' : 'Backwaters · The crossing'
  }
  get lines(): Line[] {
    if (this.game?.scene === 'ending')
      return [
        ['The Forgotten Past', 'മറന്നുപോയ ഭൂതകാലം'],
        [
          'Five pieces. One waterway. I know where to start.',
          'അഞ്ചു കഷണങ്ങൾ. ഒരു ജലപാത. എവിടെ തുടങ്ങണമെന്ന് ഇപ്പോൾ അറിയാം.',
        ],
      ]
    if (this.game?.scene === 'passage')
      return [['A narrow cleft leads down beneath the falls.', 'വെള്ളച്ചാട്ടത്തിനടിയിലേക്ക് ഇടുങ്ങിയ വഴി.']]
    if (this.game?.scene !== 'intro')
      return [['Ravi · Follow the current round the bend.', 'രവി · ഒഴുക്കിനൊപ്പം വളവ് തിരിയൂ.']]
    return [
      [
        'Arjun · How do I know the sound of that bell, but not this room?',
        'അർജുൻ · മണിയൊച്ച പരിചിതമാണ്. ഈ മുറി എന്തേ ഓർമയില്ല?',
      ],
      [
        'Leela · You’re home, Arjun. You’ve been recovering since the accident. Come sit with me.',
        'ലീല · നീ വീട്ടിലാണ് അർജുൻ. അപകടം കഴിഞ്ഞ് സുഖം പ്രാപിക്കുകയാണ്. ഇവിടെ വന്നിരിക്കൂ.',
      ],
    ]
  }
  skip() {
    const q = this.game
    if (!q) return
    const id = q.scene
    q.endScene()
    if (id === 'passage') {
      this.move(ground(52, -80))
      this.facePassage()
    }
    if (id === 'outbound' || id === 'inbound') {
      q.island = id === 'outbound'
      if (q.current.id === 'sail') q.finish('sail')
      this.move(q.island ? jetty : bank)
    }
  }
  tick(dt: number) {
    const q = this.game
    if (!q || this.story.stage !== 'journey') return
    this.placeMeera()
    if (q.done.has('panel')) q.slide = Math.min(1, q.slide + dt)
    if (q.done.has('chest')) q.lid = Math.min(1, q.lid + dt)
    if (q.scene !== undefined) {
      q.elapsed += dt
      if (q.elapsed >= (q.scene === 'inbound' || q.scene === 'outbound' ? 4.6 : 7.4)) this.skip()
      return
    }
    if (q.island) {
      const p = this.sim.feet
      if (Math.abs(p.x + 86) > 4.2 || Math.abs(p.z + 39) > 4.58 || p.y < 0.45) this.move(jetty)
      if (q.done.has('third')) return
    }
    if (!q.island && q.done.has('sail') && !q.done.has('third')) return
    if (q.current.id === 'light' && q.trade.light) {
      q.finish('light')
      q.lit = true
    }
    if (q.current.id === 'plates' && this.available) {
      const i = plates.findIndex((p) => q.within(this.sim.feet, p, 0.62))
      if (i !== this.pressed && i >= 0) this.cue(q.press(i))
      this.pressed = i
    }
    const step = q.current,
      p = this.target
    if (
      (!indoorSteps.has(step.id) || this.story.home) &&
      p === step.at &&
      p &&
      this.available &&
      step.kind === 'reach' &&
      q.within(this.sim.feet, p, step.range)
    )
      q.finish(step.id)
  }
}
