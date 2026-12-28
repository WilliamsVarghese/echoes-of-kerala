import type { Vector3 } from 'three'
import type { Input } from '../input.ts'
import type { Bicycle } from '../vehicles/Bicycle.ts'
import type { ChapterOne } from '../story/ChapterOne.ts'
import {
  chapterTitle,
  directions,
  glyphs,
  items,
  notches,
  siteNames,
  type Item,
  type Result,
  type TreasureHunt,
} from '../story/TreasureHunt.ts'
import { drawAtlas } from './atlas.ts'
import './book.css'

const drawings: Record<string, string> = {
  letter: 'M4 10H44V38H4Z M5 11L24 26 43 11 M5 37L19 22 M43 37L29 22 M20 25a4 4 0 1 0 8 0a4 4 0 1 0-8 0',
  lamp: 'M5 19H43Q24 40 5 19 M24 29V38 M14 41Q24 34 34 41 M24 17Q15 14 25 3Q33 17 24 17',
  mirror:
    'M9 18a15 15 0 1 0 30 0a15 15 0 1 0-30 0 M13 18a11 11 0 1 0 22 0a11 11 0 1 0-22 0 M21 33L20 44H28L27 33 M18 18L24 12 M22 23L30 15',
  leaf: 'M3 10L44 6 45 15 4 19Z M4 23L44 19 45 28 5 32Z M5 36L44 32 45 40 6 44Z M12 10L15 43 M36 7L39 41',
  fragment: 'M5 9L18 5 35 9 30 17 37 21 30 29 36 40 19 37 5 43Z M15 29L23 21 M15 21L23 29',
  east: 'M16 8L43 5 42 38 20 42 14 33 20 27 13 20 19 14Z M24 26Q32 29 38 17',
  chart: 'M4 11L17 5 31 11 44 5V37L31 43 17 37 4 43Z M17 5V37 M31 11V43 M9 33Q13 16 22 23T39 14',
  key: 'M7 15a10 10 0 1 0 20 0a10 10 0 1 0-20 0 M13 15a4 4 0 1 0 8 0a4 4 0 1 0-8 0 M24 22L43 41 40 44 33 37 29 41 25 37 29 33 21 25',
  coin: 'M4 24a20 20 0 1 0 40 0a20 20 0 1 0-40 0 M8 24a16 16 0 1 0 32 0a16 16 0 1 0-32 0 M15 15L33 33 M33 15L15 33 M19 17Q24 9 29 17',
  lantern:
    'M9 39H39V43H9Z M13 39L10 13H38L35 39 M8 13L24 6 40 13M24 6V2 M17 30H31Q24 40 17 30 M24 28Q16 26 25 17Q32 27 24 28',
  Lotus:
    'M24 40Q7 37 4 17Q22 20 24 40 M24 40Q41 37 44 17Q26 20 24 40 M16 21Q16 15 24 5Q32 15 32 21 M10 42H38',
  Wave: 'M4 32Q14 34 19 19C24 2 42 8 44 20Q28 11 32 26Q35 34 44 33 M4 40Q11 36 19 39T35 39L44 37',
  Palm: 'M13 43Q23 30 23 17 M20 43Q26 34 25 17 M24 16Q9 6 4 22Q15 16 24 16Q35 10 44 22Q40 6 24 16 M24 16Q15 0 9 8 M24 16Q29 2 39 6 M24 16Q39 15 35 29 M24 16Q9 19 12 28',
  Sun: 'M13 24a11 11 0 1 0 22 0a11 11 0 1 0-22 0 M24 3V9 M24 39V45 M3 24H9 M39 24H45 M9 9L13 13 M35 35L39 39 M9 39L13 35 M35 13L39 9',
}
const icon = (key: string) =>
  `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${drawings[key]}"/></svg>`
const tabs = ['Inventory', 'Journal', 'Map'] as const
type Page = (typeof tabs)[number] | 'Clue'
const shortcuts: Record<string, Page> = { KeyI: 'Inventory', KeyJ: 'Journal', KeyM: 'Map' }

export function fieldBook(
  input: Input,
  story: ChapterOne,
  hunt: TreasureHunt,
  feet: Vector3,
  bike: Bicycle,
  reachObject: () => void,
) {
  const hud = document.querySelector<HTMLElement>('#hud')!
  const links = tabs.map((t) => `<button data-tab="${t}"><kbd>${t[0]}</kbd> ${t}</button>`).join('')
  hud
    .querySelector('.actions')!
    .insertAdjacentHTML(
      'afterbegin',
      '<button id="notes" title="Travel journal (J)" aria-label="Open journal">' +
        icon('chart') +
        '</button>',
    )
  hud.insertAdjacentHTML('beforeend', '<button id="take" hidden><kbd>F</kbd> <span></span></button>')
  const prompt = hud.querySelector<HTMLButtonElement>('#take')!
  const book = document.createElement('dialog')
  book.id = 'fieldBook'
  book.setAttribute('aria-label', 'Arjun’s field book')
  book.innerHTML = `<nav>${links}<button class="close" aria-label="Close">×</button></nav><div id="page"></div>`
  document.body.append(book)
  const page = book.querySelector<HTMLElement>('#page')!
  let active: Page = 'Journal'
  let selected: Item | undefined
  let response: Result | undefined
  let presses: number[] = []
  let hint = false
  const bind = (selector: string, action: () => void) => {
    const b = page.querySelector<HTMLButtonElement>(selector)
    if (b) b.onclick = action
  }
  function close() {
    book.close()
    input.book(false)
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    hint = false
  }
  function open(tab: Page) {
    if (input.paused || input.talking || story.locked) return
    active = tab
    input.book(true)
    if (!book.open) book.showModal()
    book.querySelectorAll<HTMLButtonElement>('nav [data-tab]').forEach((b) => {
      const chosen = b.dataset.tab === tab
      b.setAttribute('aria-pressed', String(chosen))
      if (chosen) b.focus({ preventScroll: true })
    })
    page.scrollTop = 0
    if (tab === 'Map')
      drawAtlas(
        page,
        hunt,
        feet,
        bike,
        hunt.objective?.title ??
          (hunt.finished ? 'The family chart · Complete' : (story.objective?.[0] ?? 'Explore Vellara')),
        hunt.objective?.target ?? story.target,
      )
    else if (tab === 'Inventory') inventory()
    else if (tab === 'Journal') journal()
    else {
      clue()
      page.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true })
    }
  }
  function report(r: Result) {
    response = r
    if (r.item) selected = r.item
    presses = []
    open('Clue')
  }
  function inspect() {
    if (!hunt.nearby()) return
    reachObject()
    report(hunt.inspect())
  }
  function inventory() {
    const bag = [...hunt.bag]
    if (!selected || !hunt.bag.has(selected)) selected = bag[0]
    const id = selected
    const light = (id === 'mirror' || id === 'lamp') && hunt.bag.has('mirror') && hunt.bag.has('lamp')
    const join = (id === 'east' || id === 'fragment') && hunt.bag.has('east') && hunt.bag.has('fragment')
    const use =
      (id === 'key' && hunt.nearby() === 'gate') || (id === 'lantern' && hunt.nearby() === 'tablet')
    page.innerHTML = `<div class="pack"><section>
   <div class="chapterLabel">Arjun’s satchel · ${bag.length}</div><h2>Inventory</h2>
   <div class="slots">${bag.map((i) => `<button data-item="${i}" aria-pressed="${i === id}">${icon(i)}${items[i][0]}</button>`).join('')}</div>
   </section><article class="folio">${
     id
       ? `
   ${id === 'fragment' ? '<img alt="The western map fragment" src="/fragment.svg">' : icon(id)}
   <h3>${items[id][0]}</h3>
   <p>${items[id][1]}</p>
   ${light || join ? `<button id="combine">${light ? 'Fit mirror to lamp' : 'Join the map fragments'}</button>` : ''}
   ${use ? '<button id="use">Use here</button>' : ''}
   ${id === 'chart' ? '<button id="route">View restored route</button>' : ''}`
       : icon('leaf') +
         '<h3>Nothing collected yet</h3><p>Follow the chapter objectives to find Grandfather’s belongings.</p>'
   }</article></div>`
    page.querySelectorAll<HTMLButtonElement>('[data-item]').forEach(
      (b) =>
        (b.onclick = () => {
          selected = b.dataset.item as Item
          inventory()
          page.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus()
        }),
    )
    bind('#combine', () => {
      if (id) report(hunt.combine(id))
    })
    bind('#use', inspect)
    bind('#route', () => open('Map'))
  }
  function journal() {
    const goal = hunt.objective
    const title =
      goal?.title ??
      (hunt.finished ? 'The ferrymen’s trust' : (story.objective?.[0] ?? 'Explore Vellara'))
    const text =
      goal?.help ??
      (hunt.finished
        ? 'Chapter II complete. The restored route is on your map.'
        : (story.objective?.[1] ?? ''))
    page.innerHTML = `<div class="journal"><section>
    <div class="chapterLabel">Mission journal</div><h2>${hunt.started ? 'II · ' + chapterTitle : 'I · An Ordinary Day'}</h2>
    <h3>${title}</h3><p>${text}</p>
    ${goal ? '<button id="hint">' + (hint ? 'Hide hint' : 'Reveal a hint') + '</button>' + (hint ? '<p>' + goal.hint + '</p>' : '') : ''}
    <button id="route">Open map</button>
    <p>I · Inventory &nbsp; J · Journal &nbsp; M · Map</p>
    </section><article class="folio"><h3>Field notes</h3>
    <h4>Vellara</h4><p>${hunt.started ? 'Grandfather left a letter and half a map behind his sunset painting.' : 'The lane beside my house leads north into the fishing village. Madhavan often takes this road.'}</p></article></div>`
    // Imported journal text must stay text even if the save format changes.
    const location = page.querySelector('.folio h4')!
    for (const entry of hunt.entries) {
      const heading = document.createElement('h4')
      const note = document.createElement('p')
      heading.textContent = entry.title
      note.textContent = entry.note
      location.before(heading, note)
    }
    bind('#hint', () => {
      hint = !hint
      journal()
    })
    bind('#route', () => open('Map'))
  }
  function choose(i: number) {
    if (response?.puzzle === 'compass') report(hunt.solve('compass', [i]))
    else if (response?.puzzle === 'cipher') {
      presses.push(i)
      if (presses.length === notches.length) report(hunt.solve('cipher', presses))
      else clue()
    }
  }
  function clue() {
    if (!response) return
    const { message, puzzle, item, complete } = response
    const readingLeaf = page.querySelector('details')?.open
    const title = complete
      ? 'The ferrymen’s trust'
      : puzzle === 'compass'
        ? 'The shadowless lotus'
        : puzzle === 'cipher'
          ? 'Four stone seals'
          : puzzle === 'reflect'
            ? 'Stone Hollow'
            : puzzle === 'unlock'
              ? 'The lotus lock'
              : item
                ? items[item][0]
                : hunt.unlocked
                  ? 'The wall is moving'
                  : 'A sealed carving'
    const names = puzzle === 'compass' ? directions : glyphs
    page.innerHTML = `<article class="puzzle">
    <div class="chapterLabel">${complete ? 'Chapter II complete' : item ? 'Added to inventory' : 'II · The Last Light'}</div>
    ${item ? icon(item) : ''}<h2>${title}</h2><p role="status">${message}</p>
    ${
      puzzle === 'cipher'
        ? `<div class="cuts">${notches.map((n, i) => '<span>' + 'Ⅰ'.repeat(n) + '<small>' + (glyphs[presses[i]] ?? '—') + '</small></span>').join('')}</div>
     <details ${readingLeaf ? 'open' : ''}><summary>Consult palm leaf</summary>${items.leaf[1]}</details>`
        : ''
    }
    ${
      puzzle === 'compass' || puzzle === 'cipher'
        ? `<div class="choices">${names.map((n, i) => `<button data-index="${i}">${puzzle === 'cipher' ? icon(n) : '<b>' + ['↑', '→', '↓', '←'][i] + '</b>'}<kbd>${i + 1}</kbd> ${n}</button>`).join('')}</div>`
        : `<button id="confirm">${puzzle === 'reflect' ? 'Shine reflecting lamp' : puzzle === 'unlock' ? 'Turn the lotus key' : complete ? 'View restored map' : 'Continue'}</button>`
    }
    ${puzzle === 'cipher' ? '<button id="retry">Clear seals</button>' : ''}
    </article>`
    page
      .querySelectorAll<HTMLButtonElement>('[data-index]')
      .forEach((b) => (b.onclick = () => choose(Number(b.dataset.index))))
    bind('#retry', () => {
      presses = []
      clue()
    })
    bind('#confirm', () => {
      if (puzzle) report(hunt.solve(puzzle))
      else if (complete) open('Map')
      else close()
    })
  }
  book
    .querySelectorAll<HTMLButtonElement>('[data-tab]')
    .forEach((b) => (b.onclick = () => open(b.dataset.tab as Page)))
  book.querySelector<HTMLButtonElement>('.close')!.onclick = close
  book.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  hud.querySelector<HTMLButtonElement>('#notes')!.onclick = () => open('Journal')
  prompt.onclick = inspect
  input.bookKey = (code) => {
    const tab = shortcuts[code]
    if (tab) {
      if (book.open && tab === active) close()
      else open(tab)
      return true
    }
    if (book.open) {
      if (code === 'Escape') {
        close()
        return true
      }
      if (active === 'Clue' && /^(Digit|Numpad)[1-4]$/.test(code)) {
        choose(Number(code.at(-1)) - 1)
        return true
      }
      if (active === 'Clue' && code === 'KeyF') {
        page.querySelector<HTMLButtonElement>('#confirm')?.click()
        return true
      }
      return false
    }
    if ((code === 'KeyF' || (code === 'KeyE' && !bike.canMount)) && hunt.nearby()) {
      inspect()
      return true
    }
    return false
  }
  return () => {
    const site = hunt.nearby()
    prompt.hidden = !site || input.talking || story.locked
    if (site) prompt.querySelector('span')!.textContent = siteNames[site]
    if (!hunt.started) {
      selected = undefined
      response = undefined
    }
  }
}
