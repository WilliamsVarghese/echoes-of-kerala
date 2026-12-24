import { Vector3 } from 'three'
import { shrines } from '../world/regions/tidePlan.ts'
import type { Step } from './chapters.ts'
import type { Journey } from './Journey.ts'
import { ground, type Line } from './VillageTrade.ts'

export const palace = (x: number, z: number) => new Vector3(x, -6, z)
export const stairs = palace(64, -59)
export const threshold = ground(64, -67.6)
export function inPalace(x: number, y: number, z: number) {
  return y < -2 && Math.abs(x - 64) < 6 && z < -57 && z > -85
}

export const meeting = ground(57, -57)
export const camp = ground(58, -60),
  hideout = ground(39, -55)
export const markers = [ground(51, -57), ground(45, -56)]
const lookout = ground(48, -55),
  ambush = ground(42, -54),
  campFriend = ground(56, -59)
const treasuryFriend = palace(66, -76),
  villageFriend = ground(41.5, -71)
const rival = palace(64, -80.5)
export const fatherPoint = ground(39.4, -71)
export const exhibits = [
  palace(60, -74.6),
  palace(60, -77.4),
  palace(68, -77.4),
  palace(68, -74.6),
  palace(61.8, -78.35),
]
export const recorder = palace(64, -83.5)
export function meeraAt(q: Journey) {
  if (q.done.has('confront')) return villageFriend
  if (q.done.has('entrance')) return treasuryFriend
  return q.done.has('records') ? campFriend : meeting
}
export function devanAt(q: Journey) {
  if (q.current.id === 'confront') return rival
  if (q.current.id === 'ambush' || q.current.id === 'escape') return ambush
  if (q.current.id === 'trailOne') return lookout
}
export const reflectors = [palace(60, -64.5), palace(62.8, -64.5), palace(62.8, -60.6)]
export const pillars = [palace(60, -59), palace(68, -64.5), palace(65.5, -65.2)]
export const pillarOrder = [1, 2, 0]
// A lit mirror sends the incoming ray east, south, then east.
export function beamCount(bits: number) {
  return bits & 1 ? 0 : !(bits & 2) ? 1 : !(bits & 4) ? 2 : 3
}
export const inscriptions = [ground(60.65, -63), ground(67.35, -65), ground(61, -67.3)]
const dialogue: Line[] = [
  [
    "Meera · Arjun! I can't believe you're here. I've been searching for you.",
    'മീര · അർജുൻ! നീ ഇവിടെയോ? നിന്നെ അന്വേഷിച്ചു നടക്കുകയായിരുന്നു ഞാൻ.',
  ],
  ['Arjun · Do I know you?', 'അർജുൻ · എനിക്ക് നിന്നെ അറിയാമോ?'],
  [
    "Meera · You don't remember me? We grew up together. Your father trusted me with something important.",
    'മീര · എന്നെ ഓർമയില്ലേ? നമ്മൾ ഒരുമിച്ചല്ലേ വളർന്നത്? നിന്റെ അച്ഛൻ ഒരു കാര്യം എന്നെ ഏൽപ്പിച്ചു.',
  ],
  [
    'Meera · I’m an archaeology researcher now. Krishnan and I traced the old waterways until the collapse. He left you this rubbing. Hold it over the map.',
    'മീര · ഞാനിപ്പോൾ പുരാവസ്തു ഗവേഷകയാണ്. ഗുഹ ഇടിയും വരെ ഞാനും കൃഷ്ണനും പഴയ ജലപാതകൾ തേടി. അച്ഛൻ നിനക്കു തന്ന ഈ പകർപ്പ് ഭൂപടത്തിൽ വെക്കൂ.',
  ],
  [
    'Arjun · Three empty circles. And a paper boat with the bow folded twice.',
    'അർജുൻ · മൂന്ന് ഒഴിഞ്ഞ വൃത്തങ്ങൾ. പിന്നെ അറ്റം രണ്ടുതവണ മടക്കിയ ഒരു കടലാസുവള്ളം.',
  ],
  [
    'Meera · You remembered the fold. Start at the well and follow the water.',
    'മീര · ആ മടക്ക് നിനക്ക് ഓർമയുണ്ട്. കിണറ്റിൽനിന്ന് വെള്ളത്തിന്റെ വഴി പിന്തുടരൂ.',
  ],
]
export const kingdom: Step[] = [
  {
    chapter: 7,
    id: 'studyMap',
    title: 'Study the completed map',
    help: 'M · Treasure map · Trace the waterway',
    kind: 'map',
    note: 'The five roads form a river. The old footpath runs south to the forest fork, then east to the courtyard.',
  },
  {
    chapter: 7,
    id: 'forestFork',
    title: 'Follow the forest path',
    help: 'Keep east of the cave ridge, then turn west at its southern end',
    at: ground(51, -64),
    kind: 'reach',
    range: 4,
  },
  {
    chapter: 7,
    id: 'friend',
    title: 'Meet Meera',
    help: 'Follow the path southeast to the bend',
    at: 'Meera',
    lines: dialogue,
    item: 'Meera’s rubbing',
    note: 'My childhood friend studies the lost kingdom. Father entrusted her with a rubbing from the water gate.',
  },
  {
    chapter: 7,
    id: 'settlement',
    title: 'Explore the lost settlement',
    help: 'Enter the courtyard from the south',
    at: ground(64, -63.8),
    kind: 'reach',
    range: 1.8,
  },
  {
    chapter: 7,
    id: 'well',
    title: 'Read the well stone · 1/3',
    help: 'Look by the west wall',
    at: inscriptions[0],
    range: 1.7,
    note: 'First the spring opens its eye. A lotus floats above the well.',
  },
  {
    chapter: 7,
    id: 'canal',
    title: 'Read the canal stone · 2/3',
    help: 'Cross to the east wall',
    at: inscriptions[1],
    range: 1.7,
    note: 'Second the water runs through the city. A wave marks the canal.',
  },
  {
    chapter: 7,
    id: 'tide',
    title: 'Read the tide stone · 3/3',
    help: 'Check the northwest corner',
    at: inscriptions[2],
    range: 1.7,
    note: 'Last the tide turns under the moon. Three cuts match the gate.',
  },
  {
    chapter: 7,
    id: 'waterGate',
    title: 'Unlock the underground palace',
    help: 'Set the seals from spring to sea',
    at: threshold,
    range: 1.65,
    lock: {
      marks: ['☀ Sun', '❀ Lotus', '≋ Wave', '☾ Moon'],
      answer: [1, 2, 3],
      hint: 'Read the well, canal and tide stones in that order.',
    },
  },
  {
    chapter: 7,
    id: 'emblem',
    title: 'Take the royal emblem',
    help: 'Descend at the gate and examine the bronze seal',
    at: palace(64, -62),
    item: 'Royal emblem',
    memory: 6,
    note: 'A tiny boat is scratched into the bronze. I made that mark with Father.',
  },
  {
    chapter: 8,
    id: 'gallery',
    title: 'Explore the mirror gallery',
    help: 'Inspect the source of the golden beam',
    at: palace(60, -61.5),
    range: 1.45,
    note: 'Turn the mirrors until the light reaches the green sun on the east wall. The brass posts bear one, two or three rings.',
  },
  {
    chapter: 8,
    id: 'reflection',
    title: 'Reflect the light',
    help: 'F by each mirror · Guide the beam east, south, then east',
    at: reflectors[0],
    kind: 'mirror',
    note: 'In the light I read the promise. Two hands to carry, three voices to witness, one home to return to. Touch the pillars in that order.',
  },
  {
    chapter: 8,
    id: 'pillars',
    title: 'Awaken the three pillars',
    help: 'F beside a pillar · Count its rings · J for the promise',
    at: pillars[1],
    kind: 'pillar',
    note: 'The first pillar split open. The key case bears the numbers of the pillars in the order I touched them.',
  },
  {
    chapter: 8,
    id: 'royalKey',
    title: 'Open the hidden key case',
    help: 'Look beneath the single ring',
    at: pillars[0],
    range: 1.55,
    lock: { marks: ['1', '2', '3'], answer: [1, 2, 0], hint: 'Two hands, three voices, one home.' },
    item: 'Royal key',
    note: 'The narrow end fits the bronze door in the north wall.',
  },
  {
    chapter: 8,
    id: 'royalDoor',
    title: 'Unlock the guardian’s chamber',
    help: 'Fit the key beneath the green stone',
    at: palace(64, -66.6),
    range: 1.5,
  },
  {
    chapter: 8,
    id: 'charter',
    title: 'Read the guardian’s inscription',
    help: 'Enter the chamber and read the copper plates',
    at: palace(60, -70),
    range: 1.65,
    note: 'We sealed the names of every fisher, mason and scribe beside their work. Whoever takes the gold alone erases us.',
  },
  {
    chapter: 8,
    id: 'records',
    title: 'Examine the guardian’s register',
    help: 'Check the palm leaves across the chamber',
    at: palace(68, -70),
    range: 1.65,
    memory: 7,
    item: 'Copy of the royal register',
    note: 'The kingdom protected its history. Someone recently tore out the list of objects. A canvas thread leads to Father’s forest camp.',
  },
  {
    chapter: 9,
    id: 'camp',
    title: 'Search the expedition camp',
    help: 'Return to the courtyard (R) and look west for canvas',
    kind: 'reach',
    at: camp,
    range: 3,
  },
  {
    chapter: 9,
    id: 'diary',
    title: 'Read Krishnan’s diary',
    help: 'Look on the field chest',
    at: camp,
    item: 'Krishnan’s diary',
    note: '“Someone copies my route each evening. Today I doubled back. The second pair of tracks doubled back too. I hid the recorder in its own case.”',
  },
  {
    chapter: 9,
    id: 'invoice',
    title: 'Examine the torn inventory',
    help: 'Check beside the diary for the missing page',
    at: camp,
    item: 'Signed sale list',
    note: 'The torn page fits the register. Someone has pencilled a price beside each name. The seller signed it Devan.',
  },
  {
    chapter: 9,
    id: 'warning',
    title: 'Show Meera the list',
    help: 'Find her by the camp',
    at: 'Meera',
    lines: [
      [
        'Meera · Devan offered us money for directions. Your father refused. He knew the collection would be sold piece by piece.',
        'മീര · വഴി കാണിക്കാൻ ദേവൻ പണം വാഗ്ദാനം ചെയ്തു. എല്ലാം വേർതിരിച്ചു വിൽക്കുമെന്ന് അറിയാവുന്നതിനാൽ അച്ഛൻ സമ്മതിച്ചില്ല.',
      ],
      [
        'Arjun · He even priced the well stone. Look, someone’s watching us from the path.',
        'അർജുൻ · കിണറിന്റെ കല്ലിനു പോലും വിലയിട്ടിരിക്കുന്നു. വഴിയിൽ ഒരാൾ നമ്മളെ നോക്കുന്നു.',
      ],
      [
        'Meera · Follow the red cloth west. I’ll get a copy of this list to the archaeology team.',
        'മീര · ചുവന്ന തുണി നോക്കി പടിഞ്ഞാറോട്ട് പോകൂ. പട്ടികയുടെ പകർപ്പ് ഞാൻ പുരാവസ്തു സംഘത്തിന് കൊടുക്കാം.',
      ],
    ],
  },
  {
    chapter: 9,
    id: 'trailOne',
    title: 'Inspect the red trail marker',
    help: 'Follow the western path',
    at: markers[0],
    range: 1.65,
    note: 'Two strips of cloth. On the back, in Father’s hand, “Count the ties, from camp to case.”',
  },
  {
    chapter: 9,
    id: 'trailTwo',
    title: 'Follow the second marker',
    help: 'Check the next red stake',
    at: markers[1],
    range: 1.65,
    note: 'Three strips this time. Devan dragged the expedition cases west to his shelter.',
  },
  {
    chapter: 9,
    id: 'hideout',
    title: 'Locate Devan’s hideout',
    help: 'Find a dark canvas shelter at the bend',
    kind: 'reach',
    at: hideout,
    range: 3,
  },
  {
    chapter: 9,
    id: 'case',
    title: 'Unlock the recorder case',
    help: 'Count the ties on both stakes and the case',
    at: hideout,
    lock: {
      marks: ['1', '2', '3'],
      answer: [1, 2, 0],
      hint: 'Two on the first marker, three on the second, one around the case.',
    },
  },
  {
    chapter: 9,
    id: 'tape',
    title: 'Play the old recording',
    help: 'Recover the recorder in the open case',
    at: hideout,
    item: 'Field recorder',
    lines: [
      [
        "Krishnan · Arjun, if you're hearing this, you've finally found the kingdom. I'm sorry I couldn't come home. There is something you must understand about our family.",
        'കൃഷ്ണൻ · അർജുൻ, നീ ഇത് കേൾക്കുന്നെങ്കിൽ ഒടുവിൽ രാജ്യം കണ്ടെത്തിയിരിക്കുന്നു. വീട്ടിൽ വരാൻ കഴിയാത്തതിന് മാപ്പ്. നമ്മുടെ കുടുംബത്തെക്കുറിച്ച് നീ ഒരു കാര്യം അറിയണം.',
      ],
      [
        'The reel catches. Four words survive the hiss. “Behind the copper plates.”',
        'ശബ്ദം മുറിയുന്നു. പിന്നെ അവ്യക്തമായി കേൾക്കാം. “ചെമ്പുതകിടുകൾക്ക് പിന്നിൽ.”',
      ],
    ],
    note: 'Father’s voice cuts out just when he starts to explain our family’s part in this.',
  },
  {
    chapter: 9,
    id: 'ambush',
    title: 'Face the man on the path',
    help: 'Turn east at the shelter',
    at: ambush,
    lines: [
      [
        'Devan · Give me the key. I followed him for months, and he left it for a boy who can’t even remember him.',
        'ദേവൻ · താക്കോൽ തരൂ. മാസങ്ങളോളം ഞാൻ അയാളെ പിന്തുടർന്നു. അയാളെ ഓർമ പോലുമില്ലാത്ത നിനക്കാണ് അത് തന്നത്.',
      ],
      [
        'He grabs the satchel. The buckle gives way. Arjun slips the key into his pocket and pulls free.',
        'അവൻ സഞ്ചിയിൽ പിടിക്കുന്നു. കൊളുത്ത് അഴിയുന്നു. അർജുൻ താക്കോൽ പോക്കറ്റിലിട്ട് കുതറിമാറുന്നു.',
      ],
    ],
  },
  {
    chapter: 9,
    id: 'escape',
    title: 'Escape with the key',
    help: 'Run east along the trail to the fork',
    kind: 'reach',
    at: ground(54, -56),
    range: 3,
  },
  {
    chapter: 9,
    id: 'entrance',
    title: 'Find the hidden entrance',
    help: 'Return through the courtyard and search the north wall beyond the copper plates',
    at: palace(64, -72.4),
    range: 1.55,
    note: 'A paper boat lies beneath the door. Its bow is folded twice. The paper is still damp. Someone taps back from the dark.',
  },
  {
    chapter: 10,
    id: 'vaultDoor',
    title: 'Open the treasure chamber',
    help: 'Fit the emblem over the royal key',
    at: palace(64, -72.4),
    range: 1.55,
    lines: [
      [
        'Meera · I slipped the boat under the door from the side passage. The team has the list. Turn the key while I hold the catch.',
        'മീര · ഇടവഴിയിലൂടെ ഞാൻ വള്ളം വാതിലിനടിയിലിട്ടു. പട്ടിക സംഘത്തിന് കിട്ടി. ഞാൻ കൊളുത്ത് പിടിക്കാം. താക്കോൽ തിരിക്കൂ.',
      ],
      [
        'Arjun · The water in the seal is moving. I remember this place now. Father called it the Tide Gardens. Four shrines, one for each treasure.',
        'അർജുൻ · മുദ്രയിലെ വെള്ളം ഇളകുന്നു. ഇപ്പോൾ ഓർമ വരുന്നു. അച്ഛൻ ഈ സ്ഥലത്തെ തിരത്തോട്ടം എന്നു വിളിച്ചിരുന്നു. ഓരോ നിധിക്കും ഓരോ മണ്ഡപം.',
      ],
    ],
  },
  {
    chapter: 10,
    id: 'coins',
    title: 'Document the coins · 1/4',
    help: 'Follow the causeway to the southwest shrine',
    at: shrines[0].at,
    range: 1.85,
    item: 'Coin rubbing',
    note: 'A spring and a mason’s name on a copper coin. On the reverse, a fish.',
  },
  {
    chapter: 10,
    id: 'ornaments',
    title: 'Study the royal ornaments · 2/4',
    help: 'Follow the western path north to the necklace',
    at: shrines[1].at,
    range: 1.85,
    note: 'A gold necklace made for the first queen. A small bird hangs from the clasp.',
  },
  {
    chapter: 10,
    id: 'manuscripts',
    title: 'Read the manuscripts · 3/4',
    help: 'Cross the northern causeway to the scribes’ shrine',
    at: shrines[2].at,
    range: 1.85,
    item: 'Manuscript transcription',
    note: 'Our family copied the kingdom’s records. Each scribe signed with a boat. I trace the two folds with my thumb.',
  },
  {
    chapter: 10,
    id: 'sculpture',
    title: 'Examine the sculpture · 4/4',
    help: 'Follow the eastern path south to the guardian',
    at: shrines[3].at,
    range: 1.85,
    note: 'A stone guardian holds a lamp above the names of the families who kept watch. The south arch lights up. Back in the vault, Father’s expedition pack is still waiting.',
  },
  {
    chapter: 10,
    id: 'evidence',
    title: 'Search the expedition pack',
    help: 'Look beside the north door',
    at: exhibits[4],
    range: 1.5,
    item: 'Krishnan’s field sketch',
    note: 'The other half of Father’s broken strap is still here. In the pocket, a drawing of the four reverse seals. Coin, necklace, manuscript, guardian.',
  },
  {
    chapter: 10,
    id: 'secretDoor',
    title: 'Unlock the hidden room',
    help: 'Match each object to its sign in the sketch’s order',
    at: palace(64, -78.5),
    range: 1.45,
    lock: {
      marks: ['Boat', 'Lamp', 'Fish', 'Bird'],
      answer: [2, 3, 0, 1],
      hint: 'A fish on the coin, a bird on the clasp, a boat for the scribes and a lamp for the guardian.',
    },
  },
  {
    chapter: 10,
    id: 'hiddenRoom',
    title: 'Investigate the hidden room',
    help: 'Enter and inspect the back of the chamber',
    kind: 'reach',
    at: palace(64, -82),
    range: 1.6,
  },
  {
    chapter: 10,
    id: 'lastTape',
    title: 'Play the final recording',
    help: 'Load the last reel into the field recorder',
    at: recorder,
    item: 'Krishnan’s last reel',
    lines: [
      [
        'Krishnan · I survived the collapse. The people of the forest carried me out through a drain. When I woke up, I asked for you.',
        'കൃഷ്ണൻ · ഗുഹ ഇടിഞ്ഞിട്ടും ഞാൻ രക്ഷപ്പെട്ടു. കാട്ടിലെ ആളുകൾ എന്നെ ജലപാതയിലൂടെ പുറത്തെടുത്തു. കണ്ണു തുറന്നപ്പോൾ നിന്നെയാണ് അന്വേഷിച്ചത്.',
      ],
      [
        'Krishnan · Devan was still searching for the vault. He had men watching our house. I stayed away so they couldn’t follow me home to you.',
        'കൃഷ്ണൻ · ദേവൻ നിധി അന്വേഷിക്കുകയായിരുന്നു. അവന്റെ ആളുകൾ വീടിനു കാവലുണ്ടായിരുന്നു. അവർ നിന്നെ തേടി വരാതിരിക്കാൻ ഞാൻ മാറിനിന്നു.',
      ],
      [
        'Krishnan · Our family kept the names safe. I nearly let you become one more name on a page. Come north from the red trail, to the two roofs. I’ll wait there.',
        'കൃഷ്ണൻ · നമ്മുടെ കുടുംബം പേരുകൾ കാത്തു. നിന്നെയും ഒരു പേരായി മാത്രം ഓർക്കേണ്ടിവരുമായിരുന്നു. ചുവന്ന അടയാളങ്ങളിൽ നിന്ന് വടക്കോട്ട് രണ്ട് വീടുകൾ കാണാം. അവിടെ ഞാൻ കാത്തിരിക്കും.',
      ],
    ],
    note: 'Father is alive. The forest community rescued him. He has been hiding from Devan near the two roofs.',
  },
  {
    chapter: 10,
    id: 'confront',
    title: 'Stop Devan',
    help: 'Face him at the exit and present proof of the sale',
    at: rival,
    lines: [
      [
        'Devan · You can go. Leave me the necklace and I’ll forget I saw you.',
        'ദേവൻ · മാല തന്നിട്ട് പോകാം. നിങ്ങളെ കണ്ട കാര്യം ഞാൻ മറക്കാം.',
      ],
      [
        'Arjun · You signed this list. Every object, every price. There’s already a copy outside. Put it down.',
        'അർജുൻ · ഈ പട്ടികയിൽ നിന്റെ ഒപ്പുണ്ട്. ഓരോ വസ്തുവും വിലയും. ഒരു പകർപ്പ് പുറത്തുണ്ട്. അത് താഴെ വെക്കൂ.',
      ],
      [
        'Meera · The officers are at the courtyard. He’s dropped the necklace. I’ll walk him out. Go find your father.',
        'മീര · ഉദ്യോഗസ്ഥർ മുറ്റത്തെത്തി. അവൻ മാല താഴെയിട്ടു. ഞാൻ അവനെ പുറത്തേക്ക് കൊണ്ടുപോകാം. നീ അച്ഛനെ തേടിപ്പോകൂ.',
      ],
    ],
    note: 'Devan surrendered the necklace. The team secured the entrance and took his signed list as evidence.',
  },
  {
    chapter: 10,
    id: 'refuge',
    title: 'Find the forest settlement',
    help: 'Return outside (R) and follow the western trail north',
    kind: 'reach',
    at: ground(40, -69.5),
    range: 3.5,
  },
  {
    chapter: 10,
    id: 'reunion',
    title: 'Reunite with Krishnan',
    help: 'Speak to Father between the two houses',
    at: fatherPoint,
    lines: [
      [
        'Meera · Uncle, look who remembered how to fold the boat.',
        'മീര · അങ്കിൾ, വള്ളം മടക്കാൻ ഓർമയുള്ള ആളെ നോക്കൂ.',
      ],
      ["Father · Arjun... you've grown so much.", 'അച്ഛൻ · അർജുൻ... നീ എത്ര വളർന്നു.'],
      ['Arjun · I thought I had lost you forever.', 'അർജുൻ · അച്ഛനെ എന്നെന്നേക്കുമായി നഷ്ടപ്പെട്ടെന്നു കരുതി.'],
      [
        "Father · You didn't lose everything, son. You found your way back.",
        'അച്ഛൻ · എല്ലാം നഷ്ടപ്പെട്ടില്ല മോനേ. നീ തിരിച്ചെത്തിയല്ലോ.',
      ],
      [
        'Father · Your mother kept this little brass boat on her writing desk. It belongs to us. The rest belongs to everyone. What shall we do?',
        'അച്ഛൻ · അമ്മയുടെ മേശയിലിരുന്ന ഈ പിച്ചളവള്ളം നമ്മുടേതാണ്. ബാക്കിയെല്ലാം എല്ലാവരുടേതും. എന്തു ചെയ്യാം?',
      ],
    ],
    note: 'Meera brought us together. Father held my hand until I stopped shaking.',
  },
  {
    chapter: 10,
    id: 'legacy',
    title: 'Decide the treasure’s future',
    help: 'Talk to Father when you are ready',
    at: fatherPoint,
  },
]

export const endings: { title: string; detail: string; line: Line }[] = [
  {
    title: 'Preserve the kingdom',
    detail: 'Protect the collection in place as part of Kerala’s heritage.',
    line: [
      'Meera · On opening day, the well digger’s great-granddaughter leads the first walk through the palace.',
      'മീര · കൊട്ടാരം തുറന്ന ദിവസം കിണർ കുഴിച്ച സ്ത്രീയുടെ കൊച്ചുമകളുടെ മകളാണ് ആദ്യം വഴികാട്ടിയത്.',
    ],
  },
  {
    title: 'Protect the artefacts',
    detail: 'Entrust the collection to the archaeology department for conservation and research.',
    line: [
      'Meera · The conservators separated two leaves stuck together. We have the first complete list of the city’s builders.',
      'മീര · ഒട്ടിപ്പിടിച്ച രണ്ട് ഓലകൾ ഗവേഷകർ വേർപെടുത്തി. നഗരം പണിതവരുടെ മുഴുവൻ പേരും ഇപ്പോൾ കിട്ടി.',
    ],
  },
  {
    title: 'Family legacy',
    detail: 'Keep Mother’s brass boat. Place the entire royal collection in protected care.',
    line: [
      'Father · The collection is safe. We put her boat on the desk, and for the first time in years we sit down to write together.',
      'അച്ഛൻ · ശേഖരം സുരക്ഷിതമാണ്. അമ്മയുടെ വള്ളം മേശയിൽ വെച്ച് വർഷങ്ങൾക്കുശേഷം നാം ഒന്നിച്ചിരുന്ന് എഴുതുന്നു.',
    ],
  },
]
export const closing: Line[] = [
  [
    'Narrator · The greatest treasure was never hidden beneath the earth. It was the memories, the people and the history we protected.',
    'ഓർമകളും മനുഷ്യരും നാം കാത്ത ചരിത്രവുമായിരുന്നു ഏറ്റവും വലിയ നിധി. അത് മണ്ണിനടിയിൽ ഒളിഞ്ഞിരുന്നില്ല.',
  ],
  ['Arjun · And now, our story begins again.', 'അർജുൻ · ഇപ്പോൾ നമ്മുടെ കഥ വീണ്ടും തുടങ്ങുന്നു.'],
]

export const laterMemories: { title: string; lines: Line[] }[] = [
  {
    title: 'The paper boat',
    lines: [
      [
        'Krishnan · Ready, moné? Let go when the water touches the step.',
        'കൃഷ്ണൻ · തയ്യാറായോ മോനേ? വെള്ളം പടിയിൽ തൊടുമ്പോൾ വിട്ടോളൂ.',
      ],
      [
        'Arjun · My boat slipped beneath the palace door. He was on the other side, laughing, holding it out to me.',
        'അർജുൻ · എന്റെ വള്ളം കൊട്ടാരവാതിലിനടിയിലൂടെ പോയി. മറുവശത്ത് ചിരിച്ചുകൊണ്ട് അച്ഛൻ അത് എനിക്കു നീട്ടി.',
      ],
    ],
  },
  {
    title: 'The names on the leaves',
    lines: [
      [
        'Krishnan · This coin paid for a well. This leaf names the woman who dug it.',
        'കൃഷ്ണൻ · ഈ നാണയം കിണർ കുഴിച്ച കൂലിയാണ്. അത് കുഴിച്ച സ്ത്രീയുടെ പേര് ഈ ഓലയിലുണ്ട്.',
      ],
      [
        'Krishnan · In the wrong hands the coin will travel the world. Who will remember her?',
        'കൃഷ്ണൻ · തെറ്റായ കൈകളിലെത്തിയാൽ നാണയം ലോകം ചുറ്റും. അവളെ ആരോർക്കും?',
      ],
    ],
  },
]
