import type { Input } from '../input.ts'

// Keep the original model titles and creator handles. The player GLB
// predates the change of display name on the ar.jethin account.
export const licences = {
  'CC-BY-4.0': ['https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0'],
  'CC-BY-NC-4.0': [
    'https://creativecommons.org/licenses/by-nc/4.0/',
    'CC BY-NC 4.0 · Noncommercial only',
  ],
  'SKETCHFAB Standard': ['https://sketchfab.com/licenses', 'Sketchfab Free Standard'],
} as const
export const modelCredits: {
  role: string
  title: string
  model: string
  creator: string
  profile?: string
  changes: string
  license?: keyof typeof licences
}[] = [
  {
    role: 'Arjun',
    title: 'Indian Teenager',
    model: 'indian-teenager-b2804b40f671431ca7b5cc53b239175e',
    creator: 'Nodeaxis Interactive',
    profile: 'ar.jethin',
    changes:
      'Credited as Pixel_Monster in the GLB. We fitted the head and arms to Arjun’s rig and added hair and a beard.',
  },
  {
    role: 'Meera',
    title: 'Anushka Shetty 3d model',
    model: 'anushka-shetty-3d-model-395fb6a55e134a1badf62abb7daa5753',
    creator: 'dk8026854',
    changes: 'We recoloured the sari and blouse and animated the original rig for Meera.',
  },
  {
    role: 'Leela & Fathima',
    title: 'South Indian Women',
    model: 'south-indian-women-b41952593518455cb17a996d1428d760',
    creator: 'alnmathew',
    changes: 'We adapted the two rigs for independent movement and changed the clothing colours.',
  },
  {
    role: 'Nikhil',
    title: 'Indian Man In Dhoti',
    model: 'indian-man-in-dhoti-54b9e050d0d6424b848a04bec02a85d0',
    creator: 'anandmohan662',
    changes: 'We adjusted the fit of the dhoti, recoloured the outfit and animated the merchant.',
  },
  {
    role: 'Madhavan · Village elder',
    title: 'Indian Male Character',
    model: 'indian-male-character-a311adcb82a3457db16a548a8d261114',
    creator: 'Kalakar',
    changes:
      'We adapted the rig for village movement, attached the hair, tinted the eyes and optimised the clothing and textures.',
  },
  {
    role: 'Suma · Tea seller',
    title: 'Indian Woman in Saree',
    model: 'indian-woman-in-saree-b5965a93b03440dea65160f7cbac1fc7',
    creator: 'Nodeaxis Interactive',
    profile: 'ar.jethin',
    license: 'SKETCHFAB Standard',
    changes:
      'Credited as Pixel_Monster in the GLB. We fitted the original rig to Suma’s movements and optimised the hair, sari and textures for local play.',
  },
  {
    role: 'Lotus Temple · Gate pillars',
    title: 'Hindu Temple Pillar',
    model: 'hindu-temple-pillar-3603511f971e4379aa5ef9ec5b3b1052',
    creator: 'Rush At Games',
    profile: 'rushat_saiyush',
    changes:
      'Credited as Rushat Saiyush J Narayan in the GLB. We selected one pillar and bracket, added a stone finish and repeated them around the gate.',
  },
  {
    role: 'Lotus Temple · Wall sculptures',
    title: 'Free India Wall Temple',
    model: 'free-india-wall-temple-42b9445ff1604799898dadeb0e8aacb6',
    creator: 'Mega 3D',
    profile: '3dlandscape',
    license: 'CC-BY-NC-4.0',
    changes: 'We reduced the texture sizes and fitted four reliefs to the entrance walls.',
  },
  {
    role: 'Arjun’s home',
    title: 'Indian House Old',
    model: 'indian-house-old-3beb064c1ae841c5beb556b5aa267036',
    creator: 'bhagathartworks',
    changes:
      'We opened the entrance, repainted the house and fitted the exterior around the playable rooms.',
  },
  {
    role: 'Backwaters · Moored boats',
    title: 'Boat',
    model: 'boat-5cdc4fc134e84a8d97fb2d3ffaf5c5fb',
    creator: 'DJMaesen',
    profile: 'bumstrum',
    changes:
      'We fitted the hull and paddle to the river, resized the textures and animated three boats.',
  },
  {
    role: 'Stone Hollow',
    title: 'Rock Mountain with cave (realistic version)',
    model: 'rock-mountain-with-cave-realistic-version-184293c4ef6f49daa06ea2654a40b6ed',
    creator: 'Jungle Jim',
    profile: 'jungle_jim',
    changes:
      '© Jungle Jim. We reshaped the tunnel to follow the descent into the chamber and resized the textures.',
  },
  {
    role: 'Upper Falls · Mountain ruins',
    title: 'Angkor Temple in Kampong Cham Cambodia',
    model: 'angkor-temple-in-kampong-cham-cambodia-88eb6f8836544b53976a5cd696f77b5a',
    creator: '3DKapture',
    license: 'CC-BY-NC-4.0',
    changes: 'We trimmed the surrounding scan, resized the texture and fitted the ruins to the ridge.',
  },
  {
    role: 'Market post box',
    title: 'Indian post box old ( FREE )',
    model: 'indian-post-box-old-free-c38f8da07f09440095dd5ddd059d5b72',
    creator: 'Ajay S Anil',
    profile: 'ajaysanilhhp',
    changes: 'We adjusted the scale, converted the painted metal material and combined the parts.',
  },
]

const link = (url: string, text: string) =>
  `<a href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>`

export function installCredits(input: Input) {
  const menu = document.querySelector<HTMLDialogElement>('#settings')!
  const settings = menu.querySelector<HTMLElement>('#settingsPage')!
  const page = menu.querySelector<HTMLElement>('#creditsPage')!
  const titleButton = document.querySelector<HTMLButtonElement>('#titleCredits')!
  const pauseButton = menu.querySelector<HTMLButtonElement>('#pauseCredits')!
  page.innerHTML = `
    <div class="creditHeading">
      <img src="/crest.svg" alt="">
      <h2 id="creditsTitle">Model credits</h2>
      <button type="button" id="creditsBack">‹ Back</button>
    </div>
    <p>Thank you to the artists who shared these models on Sketchfab. Each model has its own licence, linked below.</p>
    <ul>${modelCredits
      .map(
        (c) => `
      <li>
        <h3>${c.role}</h3>
        <div>${link('https://sketchfab.com/3d-models/' + c.model, c.title)}
          by ${link('https://sketchfab.com/' + (c.profile ?? c.creator), c.creator)}</div>
        <div>${link(licences[c.license ?? 'CC-BY-4.0'][0], licences[c.license ?? 'CC-BY-4.0'][1])}</div>
        <p>${c.changes}</p>
      </li>`,
      )
      .join('')}
    </ul>`
  const back = page.querySelector<HTMLButtonElement>('#creditsBack')!
  let fromTitle = false
  function show(title: boolean) {
    fromTitle = title
    if (title) input.pause(true)
    settings.hidden = true
    page.hidden = false
    menu.setAttribute('aria-labelledby', 'creditsTitle')
    menu.scrollTop = 0
    back.focus()
  }
  function leave() {
    page.hidden = true
    settings.hidden = false
    menu.setAttribute('aria-labelledby', 'title')
    if (fromTitle) input.pause(false)
    ;(fromTitle ? titleButton : pauseButton).focus()
  }
  titleButton.onclick = () => show(true)
  pauseButton.onclick = () => show(false)
  back.onclick = leave
  // Handle Escape before the game's global pause toggle.
  menu.addEventListener('keydown', (e) => {
    if (page.hidden || e.key !== 'Escape') return
    e.preventDefault()
    e.stopPropagation()
    leave()
  })
  menu.addEventListener(
    'cancel',
    (e) => {
      if (page.hidden) return
      e.preventDefault()
      e.stopImmediatePropagation()
      leave()
    },
    true,
  )
}
