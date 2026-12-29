import { meeraConversation } from '../story/meera.ts'
import { meera } from '../life/residents.ts'
import type { TreasureHunt } from '../story/TreasureHunt.ts'
import type { VillageLife } from '../life/VillageLife.ts'
import type { Input } from '../input.ts'
import type { Bicycle } from '../vehicles/Bicycle.ts'
import type { ChapterOne } from '../story/ChapterOne.ts'
import './dialogue.css'

export function createDialogue(
  input: Input,
  life: VillageLife,
  bike: Bicycle,
  story: ChapterOne,
  hunt: TreasureHunt,
) {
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
    <button id="storyQuestion" hidden><kbd>3</kbd> What did Grandfather leave me?</button>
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
  let remaining: string[] = []
  function speak(message: string) {
    remaining = message.split('\n')
    nextLine()
  }
  function nextLine() {
    const speech = remaining.shift()
    if (speech === undefined) return false
    line.replaceChildren()
    const split = speech.indexOf(' · ')
    if (split > 0) {
      const name = document.createElement('strong')
      name.textContent = speech.slice(0, split)
      line.append(name, '  ·  ', speech.slice(split + 3))
    } else line.append(speech)
    return true
  }
  window.addEventListener(
    'click',
    (event) => {
      if (!input.talking || input.paused || event.button !== 0) return
      if (event.target instanceof Element && event.target.closest('button, dialog, a, input, select'))
        return
      nextLine()
    },
    true,
  )
  const question = panel.querySelector<HTMLButtonElement>('#storyQuestion')!
  function askStory() {
    if (!story.canAsk && question.hidden) return
    if (story.ask() || story.stage === 'return') {
      line.textContent =
        'We hid a small box in your room. Slide the sunset painting beside your bed to the left.'
      topics.forEach((b) => b.setAttribute('aria-pressed', 'false'))
    }
  }
  question.onclick = askStory
  const topics = panel.querySelectorAll<HTMLButtonElement>('.topics button')
  let friend: ReturnType<typeof meeraConversation> | undefined
  function close() {
    friend = undefined
    life.end()
    input.dialogue(false)
    panel.hidden = true
    hud.classList.remove('speaking')
    if (document.activeElement instanceof HTMLElement && panel.contains(document.activeElement))
      document.activeElement.blur()
  }
  function ask(index: 0 | 1) {
    life.topic = index
    speak(friend?.topics[index][1] ?? life.line)
    topics.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)))
  }
  function open() {
    if (!life.begin(bike)) return
    const person = life.speaker!.person
    friend =
      person === meera && story.journey ? meeraConversation(story.journey, life.speaker!.met) : undefined
    question.hidden = !story.canAsk
    input.dialogue(true)
    talk.hidden = true
    panel.hidden = false
    hud.classList.add('speaking')
    panel.querySelector('#speaker')!.textContent = person.name
    panel.querySelector('#occupation')!.textContent = friend?.role ?? person.role
    speak(friend?.greeting ?? hunt.greeting(person.name) ?? life.line)
    if (story.canAsk)
      line.textContent = 'Arjun! Your grandfather asked me to tell you something when you rode here.'
    topics.forEach((button, i) => {
      button.querySelector('span')!.textContent = friend?.topics[i][0] ?? person.topics[i][0]
      button.setAttribute('aria-pressed', 'false')
    })
  }
  talk.onclick = open
  panel.querySelector<HTMLButtonElement>('#leave')!.onclick = close
  topics[0].onclick = () => ask(0)
  topics[1].onclick = () => ask(1)
  input.dialogueKey = (code) => {
    if (code === 'Enter' || code === 'NumpadEnter') return nextLine()
    if (code === 'KeyF' || code === 'Escape') life.speaker ? close() : open()
    else if (code === 'Digit1' || code === 'Numpad1') ask(0)
    else if (code === 'Digit2' || code === 'Numpad2') ask(1)
    else if (code === 'Digit3' || code === 'Numpad3') askStory()
    else return false
    return true
  }
  function update() {
    const near = life.nearby(bike)
    talk.hidden = !near
    if (near && who.textContent !== near.person.name) who.textContent = near.person.name
  }
  return { close, update, open }
}
