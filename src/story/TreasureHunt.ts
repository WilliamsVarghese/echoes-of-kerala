import { Vector3 } from 'three'
import type { Simulation } from '../physics/Simulation.ts'
import type { Bicycle } from '../vehicles/Bicycle.ts'
import { cave, temple, ruin } from '../world/plan.ts'
import { falls } from '../world/regions/uplandsPlan.ts'
import { height } from '../world/terrain.ts'

export const letterText = [
  'You used to ask why I painted the same sunset every year. I was watching where the light fell on the temple steps.',
  'Our family has kept half this map for three generations. Take it to the Lotus Temple at dusk. Find the stone lotus that casts no shadow.',
]
export const chapterTitle = 'The Last Light'
const legend = ['Lotus', 'Wave', 'Palm', 'Sun'] as const
// The seal positions differ from the notch counts in the manuscript.
export const glyphs = ['Sun', 'Palm', 'Wave', 'Lotus'] as const
export const directions = ['North', 'East', 'South', 'West'] as const
export const notches = [3, 1, 4, 2]
export const items = {
  letter: ['Grandfather’s letter', `My dear Arjun, ${letterText.join(' ')} With love, Appuppan`],
  fragment: [
    'Western fragment',
    'A trail crosses the river at Vellara Bridge and ends at the temple. The eastern edge has been torn away.',
  ],
  leaf: [
    'Palm-leaf manuscript',
    'One cut for the lotus. Two for the wave. Three for the palm. Four for the sun. Read from left to right.',
  ],
  lamp: [
    'Brass oil lamp',
    'A cotton wick rests in a little bowl of oil. Two clips behind the flame could hold a reflector.',
  ],
  mirror: ['Polished mirror', 'A disc of polished metal. The rim fits the clips on a small lamp.'],
  lantern: [
    'Reflecting lamp',
    'The mirror gathers the flame into a narrow beam. Shine it on the diamond at the back of Stone Hollow.',
  ],
  key: [
    'Lotus key',
    'The teeth form a row of petals. Find the matching lock on the north wall inside the Old Courtyard.',
  ],
  coin: [
    'Ferryman’s coin',
    'Two oars cross a rising sun. The edge bears Grandfather’s initials. This coin bought a crossing for anyone who could not pay.',
  ],
  east: [
    'Eastern fragment',
    'The other half of the family chart. A dotted line runs from the temple to the falls, then south to the ferry fund.',
  ],
  chart: [
    'The ferrymen’s chart',
    'The two halves trace the journey from Arjun’s home to the hidden treasury. Open the world map to see the route.',
  ],
} as const
export type Item = keyof typeof items
function point(x: number, z: number, y: number) {
  return new Vector3(x, height(x, z) + y, z)
}
// Interaction faces sit in front of the solid surfaces, in world metres.
export const sites = {
  lotus: point(temple[0], temple[1] + 10, 0.14),
  lamp: point(temple[0] - 4.8, temple[1] + 13.14, 0.66),
  mirror: point(falls[0], falls[1] + 10, 0.73),
  tablet: point(cave[0], cave[1] - 15.02, 1.86),
  gate: point(ruin[0], ruin[1] - 3.05, 1.28),
  chest: point(ruin[0], ruin[1] - 6.02, 0.83),
}
export type Site = keyof typeof sites
export const siteNames: Record<Site, string> = {
  lotus: 'Examine the stone lotus',
  lamp: 'Take the oil lamp',
  mirror: 'Lift the mirror',
  tablet: 'Examine the carved diamond',
  gate: 'Inspect the lotus lock',
  chest: 'Open the treasury chest',
}
export type Puzzle = 'compass' | 'reflect' | 'cipher' | 'unlock'
export type Result = { message: string; puzzle?: Puzzle; item?: Item; complete?: boolean }
export type Entry = { title: string; note: string }
export type Objective = { title: string; help: string; hint: string; target?: Vector3 }

export class TreasureHunt {
  readonly bag = new Set<Item>()
  readonly entries: Entry[] = []
  pin?: Vector3
  illuminated = false
  unlocked = false
  gateLift = 0
  chestLift = 0
  private eye = new Vector3()
  constructor(
    private sim: Simulation,
    private bike: Bicycle,
  ) {}
  get started() {
    return this.bag.has('letter')
  }
  get finished() {
    return this.bag.has('chart')
  }
  greeting(name: string) {
    if (this.finished && name === 'Biju')
      return 'Those crossed oars! Your grandfather paid my fare with one of these when I was a boy. Keep it, Arjun. The next crossing is on me.'
  }
  get solvedLotus() {
    return this.bag.has('leaf')
  }
  reset() {
    this.bag.clear()
    this.entries.length = 0
    this.pin = undefined
    this.illuminated = this.unlocked = false
    this.gateLift = this.chestLift = 0
  }
  private record(title: string, note: string) {
    this.entries.unshift({ title, note })
    return { message: note }
  }
  start() {
    if (this.started) return
    this.bag.add('letter')
    this.bag.add('fragment')
    this.record(
      'The Last Light',
      'The map ends at Lotus Temple. Grandfather drew the same sunset for years. What was he trying to show me?',
    )
  }
  tick(dt: number) {
    if (this.pin && Math.hypot(this.pin.x - this.sim.feet.x, this.pin.z - this.sim.feet.z) < 2.2)
      this.pin = undefined
    if (this.unlocked) this.gateLift = Math.min(1, this.gateLift + dt / 1.45)
    if (this.bag.has('coin')) this.chestLift = Math.min(1, this.chestLift + dt / 0.85)
  }
  get objective(): Objective | undefined {
    if (!this.started || this.finished) return
    const has = (i: Item) => this.bag.has(i)
    if (!this.solvedLotus)
      return {
        title: 'Find the shadowless lotus',
        help: 'Search the Lotus Temple courtyard',
        hint: 'Look down at the flower set into the paving. The sun sets over the sea on the western edge of your map.',
        target: sites.lotus,
      }
    if (!has('lantern')) {
      if (!has('lamp'))
        return {
          title: 'Search the temple lamp tower',
          help: 'Look beneath the pennant',
          hint: 'The brass tower stands west of the stone lotus. Look on the southern side of its base.',
          target: sites.lamp,
        }
      if (!has('mirror'))
        return {
          title: 'Find the mirror at Upper Falls',
          help: 'Search the rocks south of the pool',
          hint: 'Follow the road around the east wall of the temple, then take the northern ridge road east. Walk north from the viewpoint to the three stones.',
          target: sites.mirror,
        }
      return {
        title: 'Make a reflecting lamp',
        help: 'I · Inspect the lamp or mirror',
        hint: 'Select either part in the inventory and fit the mirror into the lamp clips.',
      }
    }
    if (!has('key'))
      return {
        title: this.illuminated ? 'Read the four marks' : 'Light the carved diamond',
        help: 'Enter Stone Hollow · J for clues',
        hint: 'From the falls, head west and take the south fork to the temple loop. Approach the cave from the south. Shine the reflecting lamp at its far wall. Match the cuts to the symbols on the leaf.',
        target:
          Math.abs(this.sim.feet.x - cave[0]) < 4 && this.sim.feet.z < cave[1] + 1
            ? sites.tablet
            : point(cave[0], cave[1] - 1, 1.2),
      }
    if (!this.unlocked)
      return {
        title: 'Find the lotus lock',
        help: 'Search the Old Courtyard',
        hint: 'Leave the cave by the south path and turn east. Approach the back wall from inside the ruins.',
        target: sites.gate,
      }
    if (!has('coin'))
      return {
        title: 'Enter the secret passage',
        help: 'Search the chamber beyond the wall',
        hint: 'Walk north through the opening and approach the brass-bound chest.',
        target: sites.chest,
      }
    return {
      title: 'Restore the family chart',
      help: 'I · Join the two map fragments',
      hint: 'Choose either fragment in the inventory and match the torn edges.',
    }
  }
  private available(site: Site) {
    switch (site) {
      case 'lotus':
        return !this.solvedLotus
      case 'lamp':
      case 'mirror':
        return this.solvedLotus && !this.bag.has(site) && !this.bag.has('lantern')
      case 'tablet':
        return !this.bag.has('key')
      case 'gate':
        return !this.unlocked && this.sim.feet.z > sites.gate.z - 0.1
      case 'chest':
        return this.gateLift === 1 && !this.bag.has('coin') && this.sim.feet.z < ruin[1] - 3.7
    }
  }
  nearby() {
    if (!this.started || this.finished || !this.sim.grounded || this.bike.mode !== 'parked') return
    this.eye.copy(this.sim.feet)
    this.eye.y += 1.32
    for (const site of Object.keys(sites) as Site[]) {
      const p = sites[site]
      if (!this.available(site) || this.eye.distanceToSquared(p) > 2.48 ** 2) continue
      if (!this.sim.structures.occluded(this.eye, p)) return site
    }
  }
  combine(item: Item): Result {
    if ((item === 'lamp' || item === 'mirror') && this.bag.has('lamp') && this.bag.has('mirror')) {
      this.bag.delete('lamp')
      this.bag.delete('mirror')
      this.bag.add('lantern')
      return {
        ...this.record(
          'A narrow beam',
          'The mirror fits. The lamp can now reveal shallow carvings in Stone Hollow.',
        ),
        item: 'lantern',
      }
    }
    if ((item === 'east' || item === 'fragment') && this.bag.has('fragment') && this.bag.has('east')) {
      this.bag.delete('fragment')
      this.bag.delete('east')
      this.bag.add('chart')
      return {
        ...this.record(
          'The ferrymen’s trust',
          'The missing half names my family as keepers of the crossing. These coins paid the fares of strangers. I’ll take one to Biju and leave the rest for the next traveller.',
        ),
        complete: true,
        item: 'chart',
      }
    }
    return { message: 'The matching piece is missing.' }
  }
  inspect(): Result {
    const site = this.nearby()
    switch (site) {
      case 'lotus':
        return {
          puzzle: 'compass',
          message:
            'The flower lies flush with the stone. Its inscription reads, “Turn the petal to the water that swallows the last light.”',
        }
      case 'lamp':
      case 'mirror': {
        this.bag.add(site)
        return { ...this.record(items[site][0], items[site][1]), item: site }
      }
      case 'tablet':
        if (!this.bag.has('lantern'))
          return {
            message: 'The grooves are too faint to read. A narrow beam of light might reveal them.',
          }
        return this.illuminated
          ? this.cipher()
          : {
              puzzle: 'reflect',
              message: 'The diamond has a shallow brass cup at its foot. Aim the lamp at the stone.',
            }
      case 'gate':
        return this.bag.has('key')
          ? { puzzle: 'unlock', message: 'The keyhole is cut like a lotus in bloom.' }
          : { message: 'A petal-shaped keyhole. The inscription points to Stone Hollow.' }
      case 'chest':
        this.bag.add('coin')
        this.bag.add('east')
        return {
          ...this.record(
            'Beneath the courtyard',
            'A ferryman’s coin lay on a folded scrap of paper. Its ragged edge matches Grandfather’s map.',
          ),
          item: 'east',
        }
      default:
        return { message: 'Move closer on foot.' }
    }
  }
  private cipher(): Result {
    return {
      puzzle: 'cipher',
      message: 'Four groups of cuts catch the light. Read the palm leaf and press the seals in order.',
    }
  }
  solve(puzzle: Puzzle, answer: number[] = []): Result {
    const site = this.nearby()
    if (site === 'lotus' && puzzle === 'compass') {
      if (directions[answer[0]] !== 'West')
        return {
          puzzle,
          message: 'The petal slips back. On which coast does the sun sink into the sea?',
        }
      this.bag.add('leaf')
      return {
        ...this.record(
          'A leaf under the lotus',
          'The western petal opened. A palm leaf says, “At the tower take the flame. Below the falls take the glass. Bring their light to Stone Hollow.”',
        ),
        item: 'leaf',
      }
    }
    if (site === 'tablet' && this.bag.has('lantern')) {
      if (puzzle === 'reflect' && !this.illuminated) {
        this.illuminated = true
        this.record(
          'Raking light',
          'The cave panel bears four groups of cuts. Count each group and use the legend on the palm leaf.',
        )
        return this.cipher()
      }
      if (puzzle === 'cipher' && this.illuminated) {
        if (
          answer.length !== notches.length ||
          answer.some((a, i) => glyphs[a] !== legend[notches[i] - 1])
        )
          return {
            puzzle,
            message:
              'The seals spring back. Each cluster is one number. Match its count to the palm leaf.',
          }
        this.bag.add('key')
        return {
          ...this.record(
            'The lotus key',
            'The stone slid back to reveal a key. Its handle shows the broken arch in the Old Courtyard.',
          ),
          item: 'key',
        }
      }
    }
    if (site === 'gate' && puzzle === 'unlock' && this.bag.has('key')) {
      this.unlocked = true
      return this.record(
        'A hidden passage',
        'The key turns. Behind the courtyard wall, warm light spills from a narrow passage.',
      )
    }
    return { message: 'That action is unavailable here.' }
  }
}
