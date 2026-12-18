import type { VillageLife } from '../life/VillageLife.ts'
import type { Input } from '../input.ts'
import type { Bicycle } from '../vehicles/Bicycle.ts'
import './dialogue.css'

export function createDialogue(input: Input, life: VillageLife, bike: Bicycle) {
  const hud = document.querySelector<HTMLElement>('#hud')!
  hud.insertAdjacentHTML(
    'beforeend',
    `
  <button id="talk" hidden><kbd>F</kbd> Talk to <span></span></button>
  <section id="conversation" role="region" aria-labelledby="speaker" hidden>
    <div class="byline"><img alt="" src="/crest.svg"><h3 id="speaker"></h3><span id="occupation"></span>
      <button id="leave"><kbd>F</kbd> Leave</button>
    </div>
    <p aria-live="polite"></p>
    <div class="topics">
      <button><kbd>1</kbd><span></span></button>
      <button><kbd>2</kbd><span></span></button>
    </div>
  </section>`,
  )
  const talk = hud.querySelector<HTMLButtonElement>('#talk')!
  const who = talk.querySelector('span')!
  const panel = hud.querySelector<HTMLElement>('#conversation')!
  const line = panel.querySelector('p')!
  const topics = panel.querySelectorAll<HTMLButtonElement>('.topics button')
  function close() {
    life.end()
    input.dialogue(false)
    panel.hidden = true
    hud.classList.remove('speaking')
    if (document.activeElement instanceof HTMLElement && panel.contains(document.activeElement))
      document.activeElement.blur()
  }
  function ask(index: 0 | 1) {
    life.topic = index
    line.textContent = life.line
    topics.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)))
  }
  function open() {
    if (!life.begin(bike)) return
    const person = life.speaker!.person
    input.dialogue(true)
    talk.hidden = true
    panel.hidden = false
    hud.classList.add('speaking')
    panel.querySelector('#speaker')!.textContent = person.name
    panel.querySelector('#occupation')!.textContent = person.role
    line.textContent = life.line
    topics.forEach((button, i) => {
      button.querySelector('span')!.textContent = person.topics[i][0]
      button.setAttribute('aria-pressed', 'false')
    })
  }
  talk.onclick = open
  panel.querySelector<HTMLButtonElement>('#leave')!.onclick = close
  topics[0].onclick = () => ask(0)
  topics[1].onclick = () => ask(1)
  input.dialogueKey = (code) => {
    if (code === 'KeyF' || code === 'Escape') life.speaker ? close() : open()
    else if (code === 'Digit1' || code === 'Numpad1') ask(0)
    else if (code === 'Digit2' || code === 'Numpad2') ask(1)
    else return false
    return true
  }
  function update() {
    const near = life.nearby(bike)
    talk.hidden = !near
    if (near && who.textContent !== near.person.name) who.textContent = near.person.name
  }
  return { close, update }
}
