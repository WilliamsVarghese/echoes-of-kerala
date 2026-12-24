import type { Point } from '../world/plan.ts'

export interface Resident {
  name: string
  role: string
  style: 'mundu' | 'sari' | 'lungi'
  shirt: number
  cloth: number
  pace: number
  stops: Point[]
  greeting: string
  again: string
  topics: [[string, string], [string, string]]
}

// Stops are errands, not sampled movement. Detour finds the path between them.
export const villageResidents: Resident[] = [
  {
    name: 'Madhavan',
    role: 'Village elder',
    style: 'mundu',
    shirt: 0xffe7b3,
    cloth: 0xfff3cd,
    pace: 0.94,
    stops: [
      [-51.7, 58.7],
      [-50, 47],
      [-53, 40],
      [-50.6, 50],
    ],
    greeting: 'Out before tea, Arjun? Just like your grandfather!',
    again: 'Back already? I kept a little tea for you.',
    topics: [
      ['Where did Grandfather walk?', 'He drew boats by the sheds at the landing. Ask Biju about him.'],
      [
        'Which way to the village?',
        'Go north. Take the left fork for the fishing village or turn east for the rice fields.',
      ],
    ],
  },
  {
    name: 'Leela',
    role: 'Flower grower',
    style: 'sari',
    shirt: 0x983c52,
    cloth: 0xfba034,
    pace: 1.18,
    stops: [
      [-53, 39],
      [-43, 42],
      [-39, 32],
      [-50, 47],
    ],
    greeting: 'Careful, Arjun! I spent all morning tying those flowers.',
    again: 'Can you smell the jasmine yet?',
    topics: [
      [
        'Who are the flowers for?',
        'Some are for Suma’s tea stall. The rest go across the river for the evening lamps.',
      ],
      ['When do you pick them?', 'Before sunrise. They open on the way to the market.'],
    ],
  },
  {
    name: 'Rajan',
    role: 'Fisherman',
    style: 'lungi',
    shirt: 0x428ea5,
    cloth: 0x274c76,
    pace: 1.42,
    stops: [
      [-82, 28],
      [-87, 24],
      [-83, 16],
      [-81, 5],
      [-80, 38],
    ],
    greeting: 'One minute, Arjun. I’m checking the nets.',
    again: 'The nets are nearly mended.',
    topics: [
      ['Did you catch much?', 'A basket of sardines and one sandal. Seen the other one?'],
      [
        'Can I see the lighthouse?',
        'Cross Coir Bridge. Turn west and look for the red and white tower.',
      ],
    ],
  },
  {
    name: 'Biju',
    role: 'Boatman',
    style: 'mundu',
    shirt: 0xd45930,
    cloth: 0xffdf9f,
    pace: 1.26,
    stops: [
      [-73.9, -20],
      [-63, -16],
      [-63, -52],
      [-63, -26],
    ],
    greeting: 'Here to help me with this knot, or just watching the boats?',
    again: 'Still watching the water, Arjun?',
    topics: [
      [
        'Did you know my grandfather?',
        'He drew my first boat, right down to the crack in the front. I fixed it that day.',
      ],
      ['Where does the canal go?', 'Go north over Coir Bridge. Turn east at the next crossing.'],
    ],
  },
  {
    name: 'Mary',
    role: 'Coir weaver',
    style: 'sari',
    shirt: 0x18665c,
    cloth: 0xffecb0,
    pace: 1.12,
    stops: [
      [-64, -68],
      [-39, -68],
      [-37, -78],
      [-41, -68],
    ],
    greeting: 'Hold this end for me. The wind keeps pulling the rope loose.',
    again: 'That last coil held nicely. Thank you.',
    topics: [
      ['What is coir?', 'It’s fibre from coconut shells. I twist it into rope for the boats.'],
      ['Is there a way to market?', 'Cross the canal to the east. Turn south and cross Paddy Bridge.'],
    ],
  },
  {
    name: 'Devika',
    role: 'Rice farmer',
    style: 'sari',
    shirt: 0x5e2869,
    cloth: 0xc9517b,
    pace: 1.24,
    stops: [
      [-30, -23],
      [-30, -51],
      [-25, -55],
      [-30, -27],
    ],
    greeting: 'Look at those white birds. They follow us as we plough.',
    again: 'You’ve come back to check on the birds!',
    topics: [
      ['Where are the paddies?', 'Walk east past the shops. The rice fields are on your right.'],
      ['Is the rice ready?', 'It’s still green. We pick it when it turns gold and bends over.'],
    ],
  },
  {
    name: 'Suma',
    role: 'Tea seller',
    style: 'sari',
    shirt: 0x243f74,
    cloth: 0x259e93,
    pace: 1.07,
    stops: [
      [-6, -20.4],
      [-13, -20],
      [-20, -19.7],
      [-12, -18.5],
    ],
    greeting: 'One strong tea, less sugar. That’s how you like it, isn’t it?',
    again: 'I’ll put the kettle back on.',
    topics: [
      [
        'Where do you get your tea?',
        'From the hills behind the temple. Cross Vellara Bridge and follow the path around the shrine.',
      ],
      ['What smells so good?', 'Fresh ginger. I crush it just before the milk boils.'],
    ],
  },
  {
    name: 'Nikhil',
    role: 'Spice merchant',
    style: 'mundu',
    shirt: 0x2b7574,
    cloth: 0xfbf2de,
    pace: 1.36,
    stops: [
      [6, -20],
      [20, -19.7],
      [10, -18.4],
      [-5, -19],
    ],
    greeting: 'Rub this pod between your fingers, Arjun.',
    again: 'Still got the scent of cardamom on your hands?',
    topics: [
      ['What is it?', 'Green cardamom from the hills. Suma uses it in her tea.'],
      [
        'Where is the well?',
        'Walk west past the stalls, then turn south. The well is just before the pond.',
      ],
    ],
  },
  {
    name: 'Unni',
    role: 'Temple drummer',
    style: 'mundu',
    shirt: 0xf6a535,
    cloth: 0xfff2cf,
    pace: 1.33,
    stops: [
      [0, -51],
      [0, -26],
      [1, -18],
      [0, -28],
    ],
    greeting: 'Try tapping along. One, two, three… and leave the fourth beat empty.',
    again: 'Have you been practising that rhythm?',
    topics: [
      ['What do you play?', 'The chenda. It’s a drum I learned to play at the temple.'],
      ['How do I get there?', 'Go north across the wooden bridge. The gate is at the top of the hill.'],
    ],
  },
  {
    name: 'Fathima',
    role: 'Tailor',
    style: 'sari',
    shirt: 0xb6412e,
    cloth: 0xf5cc71,
    pace: 1.17,
    stops: [
      [-34, -5],
      [-45, 2],
      [-53, 5],
      [-60, 10],
      [-49, 2],
    ],
    greeting: 'Your bag strap is loose. Let me fix it before it breaks.',
    again: 'How’s the strap holding up?',
    topics: [
      ['Where do you work?', 'By the pond. I sew by the window.'],
      ['What are you making?', 'Boat curtains. Biju asked for blue. I like the green of the canal.'],
    ],
  },
  {
    name: 'Jose',
    role: 'Farm hand',
    style: 'lungi',
    shirt: 0x9c4736,
    cloth: 0x325c51,
    pace: 1.46,
    stops: [
      [29, 3],
      [45, 3],
      [58, 2],
      [59, -16],
      [43, -20],
      [22, -19],
      [20, -3],
    ],
    greeting: 'Watch your step. I just fixed a leak in the bank.',
    again: 'Dry shoes this time?',
    topics: [
      [
        'Why build those ridges?',
        'Each field needs a different amount of water. These banks help me control it.',
      ],
      [
        'Can I cycle through?',
        'Cycle on the road to the south. It’s safer to walk on the narrow banks.',
      ],
    ],
  },
  {
    name: 'Anju',
    role: 'Tea picker',
    style: 'sari',
    shirt: 0x513971,
    cloth: 0x798d32,
    pace: 1.21,
    stops: [
      [1, -99],
      [6, -103],
      [25, -101],
      [42, -103],
      [6, -103],
    ],
    greeting: 'Listen. You can hear the falls from here.',
    again: 'Did you follow the sound?',
    topics: [
      [
        'Which path leads to the falls?',
        'Go east at the fork behind the temple. Follow the path above the rocks.',
      ],
      ['Which leaves do you pick?', 'Just the bud and the two youngest leaves.'],
    ],
  },
]

// Keep Meera last. Older checkpoints store met flags by resident index.
export const meera: Resident = {
  name: 'Meera',
  role: 'Childhood friend',
  style: 'sari',
  shirt: 0x306742,
  cloth: 0x306742,
  pace: 0.94,
  stops: [
    [-50, 47],
    [-50.6, 50],
    [-50, 47],
    [-43, 42],
  ],
  greeting: 'Arjun! It’s Meera. We used to race paper boats in the rain.',
  again: 'I’ve saved a sheet of paper for you. First boat to the bridge wins.',
  topics: [
    [
      'I’m sorry. Do I know you?',
      'We grew up together. You folded the tip of each boat twice. Want me to show you?',
    ],
    ['Where did we play?', 'By the fork in the road. We raced our paper boats to the bridge.'],
  ],
}
export const residents = [...villageResidents, meera]
