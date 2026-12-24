import { Vector3 } from 'three'
import { ground } from './VillageTrade.ts'
import { indoors, door } from './ChapterOne.ts'
import type { Line } from './VillageTrade.ts'
export type Dial = { marks: string[]; answer: number[]; hint: string }
export type Step = {
  id: string
  chapter: number
  title: string
  help: string
  at?: Vector3 | string
  kind?: 'reach' | 'plate' | 'cross' | 'enter' | 'assemble' | 'map' | 'mirror' | 'pillar'
  memory?: number
  range?: number
  lines?: Line[]
  item?: string
  note?: string
  lock?: Dial
  fragment?: number
}
export const names = [
  '',
  'A Forgotten Morning',
  'Father’s Secret',
  'The Forgotten Temple',
  'Secrets Beneath the Water',
  'Beyond the Mist',
  'The Hidden Cave',
  'The Lost Kingdom',
  'The Guardian’s Trial',
  'The Man Behind the Mystery',
  'The Guardian’s Legacy',
]
export const numerals = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']
export const chapters: Step[] = []
export const memories: { title: string; lines: Line[] }[] = []
export const journeyEnd: Step = {
  id: 'end',
  chapter: 10,
  title: 'Main story complete',
  help: 'Explore freely · J for memories and village jobs',
}
export const digits = '0123456789'.split('')
export const symbols = ['☀ Sun', '❀ Lotus', '≋ Wave', '☾ Moon']

export const stations: Record<string, Vector3> = {
  Leela: indoors(1.6, 0, 1.35),
  Madhavan: ground(-53, 39),
  Nikhil: ground(6, -21.1),
  Ravi: ground(-81.8, -25),
  Anju: ground(1, -99),
  Jose: ground(7, -103),
}
const elderLines: Line[] = [
  [
    'Madhavan · Arjun! I heard about the accident. Do you remember me?',
    'മാധവൻ · അർജുൻ! അപകടം അറിഞ്ഞു. എന്നെ ഓർമയുണ്ടോ?',
  ],
  [
    'Arjun · I’m sorry. Leela said you knew my family.',
    'അർജുൻ · ക്ഷമിക്കണം. എന്റെ വീട്ടുകാരെ അറിയാമെന്ന് ലീല പറഞ്ഞു.',
  ],
  [
    'Madhavan · Your father Krishnan and I kept the village records. He traced an old treasure map torn into five pieces.',
    'മാധവൻ · ഞാനും നിന്റെ അച്ഛൻ കൃഷ്ണനും ഗ്രാമരേഖകൾ സൂക്ഷിച്ചിരുന്നു. അഞ്ചായി കീറിയ ഒരു നിധിഭൂപടം അവൻ തേടുകയായിരുന്നു.',
  ],
  ['Arjun · Where is he now?', 'അർജുൻ · അച്ഛൻ ഇപ്പോൾ എവിടെയാണ്?'],
  [
    'Madhavan · He never came back from his last expedition. One piece stayed at home. Look through his papers by the sunset painting.',
    'മാധവൻ · അവസാന യാത്രയിൽ നിന്ന് മടങ്ങിയില്ല. ഒരു കഷണം വീട്ടിലുണ്ട്. അസ്തമയ ചിത്രത്തിനടുത്തുള്ള കടലാസുകൾ നോക്കൂ.',
  ],
]

chapters.push(
  {
    id: 'room',
    chapter: 1,
    title: 'Explore the house',
    help: 'Cross the woven rug · W A S D to walk',
    at: indoors(0, 0, 0),
    kind: 'reach',
    range: 1.25,
  },
  {
    id: 'leela',
    chapter: 1,
    title: 'Speak to Leela',
    help: 'She’s waiting near the door · F',
    at: 'Leela',
    lines: [
      [
        'Arjun · Where am I? I know how to tie these laces. I don’t know whose house this is.',
        'അർജുൻ · ഞാനെവിടെയാണ്? ചെരുപ്പിന്റെ കെട്ടിടാൻ അറിയാം. ഇതാരുടെ വീടാണ്?',
      ],
      [
        'Leela · Your own, Arjun. I’m Leela, an old friend of the family. I’ve stayed with you since the accident.',
        'ലീല · നിന്റെ വീടാണ് അർജുൻ. ഞാൻ ലീല, വീട്ടുകാരുടെ പഴയ കൂട്ടുകാരി. അപകടം മുതൽ ഞാൻ കൂടെയുണ്ട്.',
      ],
      [
        'Arjun · An accident? Even the faces in these pictures feel strange.',
        'അർജുൻ · അപകടമോ? ഈ ചിത്രങ്ങളിലെ മുഖങ്ങൾ പോലും എനിക്ക് ഓർമയില്ല.',
      ],
      [
        'Leela · Give it time. Take your bag and the blank journal. Madhavan knows your family. Look for him at the village fork.',
        'ലീല · പതുക്കെ മതി. ബാഗും ഒഴിഞ്ഞ ഡയറിയും എടുത്തോളൂ. കവലയിലെ മാധവന് നിന്റെ കുടുംബത്തെ അറിയാം.',
      ],
    ],
  },
  {
    id: 'bag',
    chapter: 1,
    title: 'Collect your backpack',
    help: 'At the wardrobe near the shutters',
    at: indoors(3, 0, 1.85),
    item: 'Backpack',
  },
  {
    id: 'journal',
    chapter: 1,
    title: 'Take the empty journal',
    help: 'On the desk by the lamp',
    at: indoors(2.7, 0, -1.9),
    item: 'Journal',
    note: 'Leela says I had an accident. Why can I remember the road but not the people?',
  },
  {
    id: 'leave',
    chapter: 1,
    title: 'Step onto the veranda',
    help: 'Through the double doors',
    at: door.clone().add(
      door
        .clone()
        .sub(indoors(0, 0, 0))
        .normalize()
        .multiplyScalar(1.5),
    ),
    kind: 'reach',
    range: 1.65,
  },
  {
    id: 'village',
    chapter: 1,
    title: 'Explore Vellara village',
    help: 'Follow the lane north · J for optional work',
    at: ground(-50, 47),
    kind: 'reach',
    range: 6,
  },
  {
    id: 'elder',
    chapter: 2,
    title: 'Find Madhavan',
    help: 'Talk to the historian at the fork',
    at: 'Madhavan',
    lines: elderLines,
  },
)

chapters.push(
  {
    id: 'study',
    chapter: 2,
    title: 'Return to Krishnan’s room',
    help: 'Go inside your house and find the writing desk',
    at: indoors(1.35, 0, -0.6),
    kind: 'reach',
    range: 2,
  },
  {
    id: 'photo',
    chapter: 2,
    title: 'Examine the photograph',
    help: 'By the stack of books on the desk',
    at: indoors(2.24, 0, -2),
    item: 'Family photograph',
    note: 'In the photograph, three boats sail past a pair of palms. Seven birds circle overhead. I’m holding my father’s hand.',
  },
  {
    id: 'note',
    chapter: 2,
    title: 'Read the handwritten note',
    help: 'Under the lamp on the desk',
    at: indoors(3.43, 0, -2),
    item: 'Krishnan’s note',
    note: '“The teak chest behind the sunset remembers the photograph. Count palms, then boats, then birds.”',
  },
  {
    id: 'panel',
    chapter: 2,
    title: 'Slide the sunset painting',
    help: 'On the wall beside the bed',
    at: indoors(0, 0, -2.44),
  },
  {
    id: 'chest',
    chapter: 2,
    title: 'Unlock the teak chest',
    help: 'Count palms, boats and birds in the photograph',
    at: indoors(0, 0, -2.44),
    lock: {
      marks: digits,
      answer: [2, 3, 7],
      hint: 'A pair is two. Read the photograph in the order written on the note.',
    },
  },
  {
    id: 'first',
    chapter: 2,
    title: 'Take the first map piece',
    help: 'Inside the teak chest',
    at: indoors(0, 0, -2.44),
    item: 'Fragment 1 · House',
    fragment: 1,
    note: 'A pencil line crosses the bridge to the abandoned Lotus Temple. The paper bears a house seal.',
  },
)
memories.push({
  title: 'The writing desk',
  lines: [
    [
      'Krishnan · A map folded five ways. See this thin line? Follow it across the river.',
      'കൃഷ്ണൻ · അഞ്ചായി മടക്കിയ ഭൂപടം. ഈ നേർത്ത വര കണ്ടോ? പുഴ കടന്ന് അതിലൂടെ പോകണം.',
    ],
    [
      'Arjun · I remember his lamp. His finger stopped at the old Lotus Temple north of Vellara.',
      'അർജുൻ · ആ വിളക്ക് ഓർമയുണ്ട്. വിരൽ നിന്നത് വടക്കുള്ള പഴയ താമരക്ഷേത്രത്തിലാണ്.',
    ],
  ],
})

chapters.push(
  {
    id: 'temple',
    chapter: 3,
    title: 'Reach the forgotten temple',
    help: 'Cross the central bridge and enter the courtyard',
    at: ground(0, -66),
    range: 3,
    kind: 'reach',
  },
  {
    id: 'script',
    chapter: 3,
    title: 'Read the old inscription',
    help: 'Look near the western lamp tower',
    at: ground(-4.8, -68.7),
    note: 'K. scratched a tiny arrow beside a boatbuilder’s verse. “Dawn opens the flower. The river carries its petals.” Find his three marks.',
  },
  {
    id: 'wave',
    chapter: 3,
    title: 'Trace the river stone',
    help: 'By the eastern flower pots',
    at: ground(6.8, -69),
    item: 'Rubbing · Wave',
    note: '≋ The wave receives the petals last.',
  },
  {
    id: 'sun',
    chapter: 3,
    title: 'Trace the dawn stone',
    help: 'Under the western eaves',
    at: ground(-2.7, -76.1),
    item: 'Rubbing · Sun',
    note: '☀ Light arrives before the bloom.',
  },
  {
    id: 'lotus',
    chapter: 3,
    title: 'Trace the courtyard flower',
    help: 'At the centre of the floral paving',
    at: ground(0, -72),
    item: 'Rubbing · Lotus',
    note: '❀ Lotus opens after sunrise, before the current takes it.',
  },
  {
    id: 'discs',
    chapter: 3,
    title: 'Turn the three stone discs',
    help: 'East archive · Follow the boatbuilder’s verse',
    at: ground(8.45, -76.7),
    lock: {
      marks: symbols,
      answer: [0, 1, 2],
      hint: 'Read left to right. First light, then flower, then water.',
    },
  },
  {
    id: 'second',
    chapter: 3,
    title: 'Search the hidden chamber',
    help: 'Walk inside the east archive',
    at: ground(8.44, -79.5),
    range: 1.16,
    item: 'Fragment 2 · Temple',
    fragment: 2,
    note: 'A lotus seal. The joined edges mark an island west of Coir Bridge. Find Ravi by the landing.',
  },
)
memories.push({
  title: 'A small hand in his',
  lines: [
    [
      'Krishnan · Stand here, little one. Look how the lotus opens in the morning.',
      'കൃഷ്ണൻ · മോനേ ഇവിടെ നിൽക്കൂ. രാവിലെ താമര വിരിയുന്നത് കണ്ടോ?',
    ],
    [
      'Arjun · He held my hand all the way to the river. Ravi was waiting with his canoe.',
      'അർജുൻ · പുഴവരെ അച്ഛൻ എന്റെ കൈ പിടിച്ചു. രവി വള്ളവുമായി കാത്തിരുന്നു.',
    ],
  ],
})

export const bank = ground(-80, -26)
export const jetty = new Vector3(-85, 0.84, -34.8)

chapters.push(
  {
    id: 'river',
    chapter: 4,
    title: 'Reach the boat landing',
    help: 'Leave by the south gate. Cross Coir Bridge and head west.',
    at: ground(-80, -24),
    kind: 'reach',
    range: 5,
  },
  {
    id: 'ravi',
    chapter: 4,
    title: 'Speak to Ravi',
    help: 'Near the fishing canoe on the west bank',
    at: 'Ravi',
    lines: [
      [
        'Ravi · I ferried Krishnan to the little island. He made me put out the lantern halfway across.',
        'രവി · കൃഷ്ണനെ ഞാൻ ആ തുരുത്തിൽ കൊണ്ടുപോയി. പകുതിവഴി വിളക്ക് കെടുത്താൻ പറഞ്ഞു.',
      ],
      ['Arjun · Can you take me there?', 'അർജുൻ · എന്നെയും അവിടെ എത്തിക്കാമോ?'],
      [
        'Ravi · My hull split. Find coir in the landing shed and resin in the next one. We can mend it together.',
        'രവി · വള്ളം പൊട്ടി. കടവിലെ പുരയിൽ നിന്ന് കയറും അടുത്തതിൽ നിന്ന് പശയും കൊണ്ടുവരൂ. നമുക്ക് നന്നാക്കാം.',
      ],
    ],
  },
  {
    id: 'coir',
    chapter: 4,
    title: 'Fetch the coir rope',
    help: 'Western landing shed',
    at: ground(-76, -24),
    item: 'Repair coil',
  },
  {
    id: 'resin',
    chapter: 4,
    title: 'Collect sealing resin',
    help: 'Eastern landing shed',
    at: ground(-70, -24),
    item: 'Resin pot',
  },
  {
    id: 'repair',
    chapter: 4,
    title: 'Bind and seal the split',
    help: 'Return the rope and resin to Ravi',
    at: 'Ravi',
    lines: [
      [
        'Ravi · Pull that knot tight. Now press the resin into the seam. There! Take her across and tie up by the hut.',
        'രവി · കെട്ട് മുറുക്കി വിടവിൽ പശ തേക്കൂ. ഇനി വള്ളം തുഴഞ്ഞ് കുടിലിനടുത്ത് കെട്ടാം.',
      ],
    ],
  },
  {
    id: 'sail',
    chapter: 4,
    title: 'Board the canoe',
    help: 'On foot at the landing · F to cross',
    at: bank,
    kind: 'cross',
  },
  {
    id: 'hut',
    chapter: 4,
    title: 'Enter the fishing hut',
    help: 'Look beneath the roof on the island',
    at: new Vector3(-86, 0.84, -38.8),
    kind: 'reach',
    range: 1.45,
  },
  {
    id: 'log',
    chapter: 4,
    title: 'Inspect the catch register',
    help: 'Read the last visitor’s marks',
    at: new Vector3(-87.8, 0.84, -39.75),
    item: 'Catch register',
    note: 'Three chalk marks beside the word Net, one beside Hook, four beside Float. The drawer is labelled Hook, Float, Net.',
  },
  {
    id: 'compartment',
    chapter: 4,
    title: 'Open the hidden compartment',
    help: 'Enter the catch marks for Hook, Float and Net',
    at: new Vector3(-84.4, 0.84, -39.6),
    lock: {
      marks: digits,
      answer: [1, 4, 3],
      hint: 'Hook has one mark and Float has four. Finish with Net.',
    },
  },
  {
    id: 'letter',
    chapter: 4,
    title: 'Unfold Krishnan’s letter',
    help: 'Under the fishing tackle',
    at: new Vector3(-84.4, 0.84, -39.6),
    item: 'Letter from the island',
    note: '“Someone knew the treasure route before I left. If I go missing, look for the copies at the estate. K.”',
  },
  {
    id: 'third',
    chapter: 4,
    title: 'Recover the third fragment',
    help: 'Behind the letter',
    at: new Vector3(-84.4, 0.84, -39.6),
    fragment: 3,
    item: 'Fragment 3 · Island',
    note: 'A wave seal. The next edge points to the research bungalow at the foot of the tea terraces.',
  },
)
memories.push({
  title: 'The second wake',
  lines: [
    [
      'Krishnan · Keep your hand over the lamp. Look behind us, Arjun.',
      'കൃഷ്ണൻ · വിളക്ക് മറച്ചുപിടിക്കൂ. പിന്നിലേക്ക് നോക്കൂ അർജുൻ.',
    ],
    [
      'Arjun · Two wakes on the water. Only one boat at the jetty. Someone followed us.',
      'അർജുൻ · വെള്ളത്തിൽ രണ്ടു വള്ളങ്ങളുടെ പാടുകൾ. കടവിൽ ഒരൊറ്റ വള്ളം. ആരോ ഞങ്ങളെ പിന്തുടർന്നു.',
    ],
  ],
})

chapters.push(
  {
    id: 'tea',
    chapter: 5,
    title: 'Travel to the tea hills',
    help: 'Return by canoe, then take the road behind the temple',
    at: ground(0, -96),
    kind: 'reach',
    range: 4,
  },
  {
    id: 'anju',
    chapter: 5,
    title: 'Ask Anju about the estate',
    help: 'At the first tea path',
    at: 'Anju',
    lines: [
      [
        'Anju · Krishnan rented a bungalow just below the first tea rows. Ask Jose. He brought supper there.',
        'അഞ്ജു · കൃഷ്ണൻ ആദ്യത്തെ തേയില നിരയ്ക്കു താഴെ ബംഗ്ലാവ് വാടകയ്ക്കെടുത്തു. ഭക്ഷണം കൊണ്ടുപോയ ജോസിനോട് ചോദിക്കൂ.',
      ],
    ],
  },
  {
    id: 'jose',
    chapter: 5,
    title: 'Find Jose',
    help: 'By the path into the plantation',
    at: 'Jose',
    lines: [
      [
        'Jose · Two plates every night. You always left your tea untouched. The green shutters are just east of here.',
        'ജോസ് · എന്നും രണ്ട് പാത്രം. നീ ചായ കുടിക്കാറില്ലായിരുന്നു. പച്ച ജനാലയുള്ള വീട് കിഴക്കാണ്.',
      ],
    ],
  },
  {
    id: 'bungalow',
    chapter: 5,
    title: 'Enter the abandoned bungalow',
    help: 'Approach the veranda from the south',
    at: ground(13, -105.35),
    kind: 'reach',
    range: 1.38,
  },
  {
    id: 'research',
    chapter: 5,
    title: 'Study the survey papers',
    help: 'Read the research room register',
    at: ground(13, -107),
    note: 'Three diary leaves missing. The safe label reads “Day of the month, in order of the entries.”',
  },
  {
    id: 'pageA',
    chapter: 5,
    title: 'Find the first diary page',
    help: 'Left shelf',
    at: ground(10.74, -105.8),
    item: 'Diary I · 6 June',
    note: '6 June. A second set of footprints from the landing to the tea house.',
  },
  {
    id: 'pageB',
    chapter: 5,
    title: 'Find the second diary page',
    help: 'Look by the shutters on the right',
    at: ground(15.26, -105.8),
    item: 'Diary II · 2 July',
    note: '2 July. We kept the ruined shrine on our left all the way to Upper Falls. I marked the path beyond the spray. My son knows where to find a spare lamp.',
  },
  {
    id: 'pageC',
    chapter: 5,
    title: 'Find the last diary page',
    help: 'Behind the survey register',
    at: ground(13, -107.1),
    item: 'Diary III · 9 August',
    note: '9 August. Arjun came with me. The rope at the descent had been cut before we arrived. This was no ordinary accident.',
  },
  {
    id: 'safe',
    chapter: 5,
    title: 'Open the research safe',
    help: 'Use the three days in diary order',
    at: ground(14.48, -107),
    lock: {
      marks: digits,
      answer: [6, 2, 9],
      hint: 'Take only the day from June, July and August, in that order.',
    },
  },
  {
    id: 'fourth',
    chapter: 5,
    title: 'Take the estate fragment',
    help: 'Look inside the open safe',
    at: ground(14.48, -107),
    fragment: 4,
    item: 'Fragment 4 · Tea estate',
    note: 'A tea leaf seal. I recognise our path through the spray of Upper Falls in the Western Ghats.',
  },
)
memories.push({
  title: 'The rainy night',
  lines: [
    [
      'Arjun · I carried the lantern. I was there with him. Rain had washed away the footprints.',
      'അർജുൻ · വിളക്ക് എന്റെ കൈയിലായിരുന്നു. ഞാനും കൂടെയുണ്ടായിരുന്നു. മഴയിൽ കാൽപ്പാടുകൾ മാഞ്ഞു.',
    ],
    [
      'Krishnan · Don’t turn around. They’re coming up the path. Run to the falls!',
      'കൃഷ്ണൻ · തിരിഞ്ഞുനോക്കേണ്ട. അവർ വഴിയിലൂടെ വരുന്നുണ്ട്. വെള്ളച്ചാട്ടത്തിലേക്ക് ഓടൂ!',
    ],
  ],
})

export const plates = [ground(50.54, -83.7), ground(52, -83.7), ground(53.46, -83.7)]
export const seals = ['House', 'Lotus', 'Wave', 'Tea leaf', 'Lantern']
export const assembly = [0, 2, 1, 4, 3]
chapters.push(
  {
    id: 'falls',
    chapter: 6,
    title: 'Find the waterfall',
    help: 'Take the ridge path east to Upper Falls',
    at: ground(71, -107),
    kind: 'reach',
    range: 4,
  },
  {
    id: 'spray',
    chapter: 6,
    title: 'Search behind the spray',
    help: 'F at the rocks by the cairn · Wade to the falls',
    at: ground(71, -117.12),
    range: 2,
    note: 'Beyond the curtain is a passage to Stone Hollow. A spare lantern rests at the three stones on the bank.',
  },
  {
    id: 'light',
    chapter: 6,
    title: 'Take the free lantern',
    help: 'F at the rocks to climb back to the cairn',
    at: ground(71, -109),
    item: 'Expedition light',
  },
  {
    id: 'enter',
    chapter: 6,
    title: 'Enter the waterfall passage',
    help: 'Cross the rocks again · F behind the spray',
    at: ground(71, -117.12),
    kind: 'enter',
  },
  {
    id: 'mural',
    chapter: 6,
    title: 'Read the stone threshold',
    help: 'L for light · R to recover in the cave',
    at: ground(52, -81.68),
    note: 'A carving shows the moon above an open lotus and the wave below. Step on Moon, Lotus, Wave. The rays etched beneath them number 3, 1 and 2.',
  },
  {
    id: 'plates',
    chapter: 6,
    title: 'Wake the pressure plates',
    help: 'Look down · J for the inscription · Walk around the middle plate',
    at: ground(52, -83.7),
    kind: 'plate',
    note: 'The stone door descended. The ray counts give the order for the next lock.',
  },
  {
    id: 'stone',
    chapter: 6,
    title: 'Rotate the basalt seals',
    help: 'Order the symbols by increasing ray count',
    at: ground(52, -90.64),
    lock: {
      marks: symbols,
      answer: [1, 2, 3],
      hint: 'Lotus has one ray. Wave has two. Moon has three.',
    },
  },
  {
    id: 'kit',
    chapter: 6,
    title: 'Inspect the abandoned pack',
    help: 'Behind the second door',
    at: ground(52, -94.2),
    item: 'Krishnan’s compass',
    note: 'The needle is bent beneath a stone. Inside the lid he scratched a route. House, Wave, Lotus, Lantern, Tea leaf. Follow that order when joining the pieces.',
  },
  {
    id: 'fifth',
    chapter: 6,
    title: 'Retrieve the final fragment',
    help: 'Tucked inside the compass case',
    at: ground(52, -94.2),
    item: 'Fragment 5 · Cave',
    fragment: 5,
    note: 'The final sheet has a lantern seal. Father kept the joining order on his compass.',
  },
  {
    id: 'assemble',
    chapter: 6,
    title: 'Assemble the five fragments',
    help: 'M · Join the seals in the compass order',
    kind: 'assemble',
    lock: { marks: seals, answer: assembly, hint: 'House, Wave, Lotus, Lantern, Tea leaf' },
    note: 'The joined trail points to the lost kingdom in the eastern forest. My father’s fate remains unknown.',
  },
)
memories.push({
  title: 'When the stone fell',
  lines: [
    [
      'Arjun · Stone gave way. He pushed me clear. I reached for him and caught only the strap of his pack.',
      'അർജുൻ · പാറ ഇടിഞ്ഞു. അച്ഛൻ എന്നെ തള്ളി രക്ഷിച്ചു. പിടിക്കാൻ നോക്കിയപ്പോൾ കൈയിൽ കിട്ടിയത് ബാഗിന്റെ വള്ളി മാത്രം.',
    ],
    [
      'Krishnan · Find the remaining pieces, Arjun. The truth is hidden where the kingdom fell.',
      'കൃഷ്ണൻ · ബാക്കി കഷണങ്ങൾ കണ്ടെത്തൂ, അർജുൻ. രാജ്യം തകർന്നിടത്താണ് സത്യം മറഞ്ഞിരിക്കുന്നത്.',
    ],
  ],
})
