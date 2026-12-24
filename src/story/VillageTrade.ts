import { Vector3 } from 'three'
import { height } from '../world/terrain.ts'

export type Line = [english: string, malayalam: string]
export function ground(x: number, z: number) {
  return new Vector3(x, height(x, z), z)
}
export type Job = {
  id: string
  giver: string
  deliver: string
  reward: number
  item: string
  task: string
  at: Vector3
  offer: Line
  thanks: Line
}
export const goods = [
  ['bicycle', 'Bicycle', 650, 'Parked beside the counter. Press E to ride or park.'],
  ['torch', 'Flashlight', 150, 'A focused beam for dark passages · L'],
  ['lantern', 'Lantern', 100, 'Warm light in every direction · L'],
  ['food', 'Banana fritters', 40, 'A packed snack. Eat from your inventory.'],
] as const
export type Product = (typeof goods)[number][0]
export const jobs: Job[] = []
export type Status = 'accepted' | 'carrying' | 'paid'
export class VillageTrade {
  work: Partial<Record<string, Status>> = {}
  bought: Product[] = []
  tracked = ''
  eaten = false
  borrowed = false
  get money() {
    return (
      jobs.reduce((n, j) => n + (this.work[j.id] === 'paid' ? j.reward : 0), 0) -
      goods.reduce((n, [id, , price]) => n + (this.bought.includes(id) ? price : 0), 0)
    )
  }
  owns(id: Product) {
    return this.bought.includes(id) || (id === 'lantern' && this.borrowed)
  }
  get light() {
    return this.owns('lantern') || this.owns('torch')
  }
  buy(id: Product) {
    const item = goods.find((g) => g[0] === id)
    if (!item || this.owns(id) || this.money < item[2]) return false
    this.bought.push(id)
    return true
  }
  accept(j: Job) {
    if (this.work[j.id]) return false
    this.work[j.id] = 'accepted'
    this.tracked = j.id
    return true
  }
  collect(j: Job) {
    if (this.work[j.id] !== 'accepted') return false
    this.work[j.id] = 'carrying'
    return true
  }
  deliver(j: Job, npc: string) {
    if (this.work[j.id] !== 'carrying' || j.deliver !== npc) return false
    this.work[j.id] = 'paid'
    if (this.tracked === j.id) this.tracked = ''
    return true
  }
  target(j: Job) {
    return this.work[j.id] === 'accepted' ? j.at : this.work[j.id] === 'carrying' ? j.deliver : j.giver
  }
}

jobs.push(
  {
    id: 'coconut',
    giver: 'Mary',
    deliver: 'Mary',
    reward: 150,
    item: 'Coconut basket',
    task: 'Gather fallen coconuts by the coast road',
    at: ground(-62, 18),
    offer: [
      'I need coconut husks for rope. Can you bring the basket under the palms?',
      'കയറുപിരിക്കാൻ ചകിരി വേണം. തെങ്ങിൻ ചുവട്ടിലെ കൊട്ട കൊണ്ടുവരാമോ?',
    ],
    thanks: ['Keep the milk. The husks are all I need.', 'വെള്ളം നീ എടുത്തോ. എനിക്ക് ചകിരി മതി.'],
  },
  {
    id: 'groceries',
    giver: 'Suma',
    deliver: 'Leela',
    reward: 100,
    item: 'Grocery parcel',
    task: 'Pick up the rice parcel at the market',
    at: ground(-12, -20),
    offer: [
      'Leela left her rice at the market. Will you take it to her?',
      'ലീല ചന്തയിൽ അരി മറന്നു. എത്തിക്കാമോ?',
    ],
    thanks: [
      'Just in time for lunch. Suma left your pay with me.',
      'ഊണിനു സമയമായി. സുമ കൂലി എന്നെ ഏൽപ്പിച്ചു.',
    ],
  },
  {
    id: 'wood',
    giver: 'Jose',
    deliver: 'Jose',
    reward: 150,
    item: 'Firewood',
    task: 'Pick up dry branches at the pond path',
    at: ground(-34, -5),
    offer: [
      'I need firewood. Please bring the bundle by the pond path.',
      'അടുപ്പ് കെട്ടു. കുളത്തിനടുത്തുള്ള വിറക് കൊണ്ടുവരാമോ?',
    ],
    thanks: ['Dry all the way through. Good work.', 'നന്നായി ഉണങ്ങിയിട്ടുണ്ട്. നന്ദി.'],
  },
  {
    id: 'crop',
    giver: 'Devika',
    deliver: 'Suma',
    reward: 200,
    item: 'Vegetable basket',
    task: 'Harvest vegetables on the field bund',
    at: ground(29, 3),
    offer: [
      'Harvest the gourds for Suma’s tea stall. She will pay you.',
      'സുമയുടെ കടയിലേക്ക് പച്ചക്കറി പറിച്ചുകൊടുക്കാമോ? അവൾ കൂലി തരും.',
    ],
    thanks: ['Fresh from the field! Here is your share.', 'നല്ല പച്ചക്കറി! ഇതാ നിന്റെ കൂലി.'],
  },
  {
    id: 'net',
    giver: 'Rajan',
    deliver: 'Rajan',
    reward: 200,
    item: 'Fishing net',
    task: 'Free the snagged net on the beach',
    at: ground(-87, 24),
    offer: ['My net caught on the beach. Can you loosen it?', 'വല കരയിൽ കുടുങ്ങി. അഴിച്ചെടുക്കാമോ?'],
    thanks: ['The net is safe. I can fish tonight.', 'വല കീറിയില്ല. ഇന്ന് മീൻ പിടിക്കാം.'],
  },
)
