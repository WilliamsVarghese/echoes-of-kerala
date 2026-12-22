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
    greeting: 'Arjun! You’ve got your grandfather’s habit of leaving home before the tea is ready.',
    again: 'Back already? I kept a little tea for you.',
    topics: [
      [
        'Where did Grandfather walk?',
        'Down to the landing. He’d sit by the coir sheds and sketch the houseboats. Ask Biju about those mornings.',
      ],
      [
        'Which way to the village?',
        'Follow this lane north. Keep left at the fork for the fishing cottages. The first turn east goes to the rice fields.',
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
    greeting: 'Careful with that basket, Arjun. It took me all morning to string these jasmine buds.',
    again: 'Can you smell the jasmine yet?',
    topics: [
      [
        'Who are the flowers for?',
        'Suma takes a string for the tea stall. The rest go north across the river for the evening lamps.',
      ],
      [
        'When do you pick them?',
        'Just before sunrise, while they’re closed. They open on the journey to market.',
      ],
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
    greeting: 'Give me a minute, Arjun. I’m counting how many floats we lost to the tide.',
    again: 'The nets are nearly mended.',
    topics: [
      [
        'Did you catch much?',
        'A basket of sardines and a single sandal. If you find the other one, we’ll have a pair.',
      ],
      [
        'Can I see the lighthouse?',
        'Take the lane inland to Coir Bridge. Turn west on the far bank and follow the red and white tower.',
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
    greeting: 'Arjun, you’re just in time to help me untie a knot. Or did you come to watch the boats?',
    again: 'Still watching the water, Arjun?',
    topics: [
      [
        'Did you know my grandfather?',
        'He drew my first boat. He even drew the crack in the bow. I fixed it that very afternoon.',
      ],
      [
        'Where does the canal go?',
        'Walk north across Coir Bridge, then turn east at the next crossing. Look down between the rails for the palm reflections.',
      ],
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
    greeting: 'Could you hold this end? The wind keeps unwinding my coir.',
    again: 'That last coil held nicely. Thank you.',
    topics: [
      [
        'What is coir?',
        'Fibre from coconut husks. I twist it into yarn, then braid the strands into rope for the landing.',
      ],
      [
        'Is there a way to market?',
        'Cross the canal heading east. Follow the bend south and take Paddy Bridge back over the river.',
      ],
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
    greeting: 'Look at the egrets following the plough. They always know when we’ve started work.',
    again: 'You’ve come back to check on the birds!',
    topics: [
      [
        'Where are the paddies?',
        'Follow the shop fronts east. When the stalls end, keep going until the fields open on your right.',
      ],
      [
        'Is the rice ready?',
        'See those green heads standing straight? We wait until they turn gold and bow under their own weight.',
      ],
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
        'From the slopes behind the temple. Cross Vellara Bridge and follow the road around the shrine to find the footpath.',
      ],
      [
        'What smells so good?',
        'Ginger. I crush it with the back of a spoon just before the milk begins to rise.',
      ],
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
    greeting: 'Open your hand, Arjun. Rub that little pod between your fingers.',
    again: 'Still got the scent of cardamom on your hands?',
    topics: [
      [
        'What is it?',
        'Green cardamom. My sister sends it down from the hills. Suma saves the broken pods for her tea.',
      ],
      [
        'Where is the well?',
        'Walk west past the last stall, then turn south. You’ll see a round stone rim before you reach the pond.',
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
      [
        'What do you play?',
        'The chenda. I learnt by listening from the temple gate until the teacher called me in.',
      ],
      [
        'How do I get there?',
        'Go straight north over the broad wooden bridge. The gate stands at the top of the rise.',
      ],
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
    greeting: 'There’s a loose stitch on your shoulder strap. Don’t let that pack spill into the pond.',
    again: 'How’s the strap holding up?',
    topics: [
      [
        'Where do you work?',
        'By the pond. I like to sew near the window where the light comes off the water.',
      ],
      [
        'What are you making?',
        'Curtains for the boat cabins. Biju wanted blue, but I found a green that matches the canal.',
      ],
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
    greeting: 'Mind the edge of the bund. I just patched a leak with wet clay.',
    again: 'Dry shoes this time?',
    topics: [
      [
        'Why build those ridges?',
        'Each plot needs a different depth of water. A little cut in the ridge lets me fill the next one.',
      ],
      [
        'Can I cycle through?',
        'The road runs along the southern edge. I’d keep the wheels there and explore the narrow banks on foot.',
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
    greeting: 'Listen. On a still day I can hear the falls from the tea rows.',
    again: 'Did you follow the sound?',
    topics: [
      [
        'Which path leads to the falls?',
        'Head east from the fork behind the temple. Stay on the path above the rocks until you reach the clearing.',
      ],
      [
        'Which leaves do you pick?',
        'The two youngest leaves and the bud. The older leaves stay on the bush for the next flush.',
      ],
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
      'We grew up together. You always folded the bow twice. I can show you again, if you like.',
    ],
    [
      'Where did we play?',
      'By the bend near the village fork. We would run all the way to the bridge to see whose boat came first.',
    ],
  ],
}
export const residents = [...villageResidents, meera]
