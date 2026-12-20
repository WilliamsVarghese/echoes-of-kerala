import { Vector3, type PerspectiveCamera } from 'three'
import type { ChapterOne } from '../story/ChapterOne.ts'
import type { Input } from '../input.ts'
import { chapterTitle, letterText, type TreasureHunt } from '../story/TreasureHunt.ts'
import './story.css'

export function storyHud(
  story: ChapterOne,
  input: Input,
  camera: PerspectiveCamera,
  hunt: TreasureHunt,
  reachObject: () => void,
) {
  const hud = document.querySelector<HTMLElement>('#hud')!
  hud.insertAdjacentHTML(
    'beforeend',
    `
  <section id="opening" hidden>
    <div class="chapterLabel">The Hidden Treasure</div>
    <h2>Echoes of<br>Kerala</h2>
    <p>Morning in Vellara. Somewhere down the lane, a bicycle bell rings twice.</p>
    <div class="startActions">
    <button id="loadAuto" hidden></button>
    <button id="wake"><kbd>Enter</kbd> New game · Wake up</button>
    <button id="options">Settings</button>
    </div><small id="progressInfo" role="status"></small>
  </section>
  <aside id="objective" aria-live="polite" hidden><div class="chapterLabel"></div><strong></strong><small></small></aside>
  <div id="waypoint" hidden><i></i><span></span></div>
  <button id="inspect" hidden><kbd>F</kbd> <span></span></button>
  <section id="discovery" hidden aria-label="Grandfather’s letter and map">
    <div class="paper">
      <div><div class="chapterLabel">Grandfather’s letter</div>
      <h2>My dear Arjun,</h2>
      ${letterText.map((text) => `<p>${text}</p>`).join('')}
      <p class="signature">With love, Appuppan</p></div>
      <figure><img src="/fragment.svg" alt="A torn map tracing a path from home across the river to Lotus Temple. The trail breaks off to the east."><figcaption>Map fragment · Vellara</figcaption></figure>
    </div>
    <div class="chapterLabel">Chapter II unlocked · I Inventory · J Journal · M Map</div>
    <h2>A forgotten treasure awaits.</h2>
    <button id="continue"><kbd>F</kbd> Continue exploring</button>
  </section>`,
  )
  const get = (id: string) => hud.querySelector<HTMLElement>('#' + id)!
  const opening = get('opening'),
    objective = get('objective'),
    marker = get('waypoint'),
    inspect = get('inspect'),
    letter = get('discovery')
  const name = objective.querySelector('strong')!,
    help = objective.querySelector('small')!,
    chapter = objective.querySelector('div')!
  const distance = marker.querySelector('span')!,
    label = inspect.querySelector('span')!
  const point = new Vector3()
  function action() {
    if (input.paused || !story.interact()) return
    if (story.stage === 'slide' || story.stage === 'opening') reachObject()
    input.storyScene(story.locked)
  }
  get('wake').onclick = inspect.onclick = get('continue').onclick = action
  input.storyKey = (code) => {
    if (story.locked) {
      if (code === 'Tab') return false
      if (code === 'Escape' && story.intro) {
        input.pause(true)
        return true
      }
      if (code === 'Escape' && story.inspecting) {
        story.dismiss()
        input.storyScene(story.locked)
        return true
      }
      if (code === 'Enter' || code === 'KeyF' || code === 'Space') {
        if (story.stage === 'wake') {
          if (document.activeElement instanceof HTMLButtonElement) document.activeElement.click()
          else get(get('loadAuto').hidden ? 'wake' : 'loadAuto').click()
        } else action()
        return true
      }
      return code !== 'Escape'
    }
    if (code === 'KeyF' && story.canInspect) {
      action()
      return true
    }
    return false
  }
  function update(pos: Vector3) {
    input.storyScene(story.locked)
    hud.classList.toggle('storyScene', story.locked)
    opening.hidden = story.stage !== 'wake'
    letter.hidden = story.stage !== 'letter'
    const quest = hunt.objective
    const text = quest ? [quest.title, quest.help] : hunt.started ? undefined : story.objective
    objective.hidden = !text
    if (text && name.textContent !== text[0]) name.textContent = text[0]
    if (text && help.textContent !== text[1]) help.textContent = text[1]
    const tag = hunt.started ? 'II  ·  ' + chapterTitle : 'I  ·  An Ordinary Day'
    if (chapter.textContent !== tag) chapter.textContent = tag
    const inReach = story.canInspect
    inspect.hidden = !inReach && story.stage !== 'box'
    if (!inspect.hidden) {
      const prompt =
        story.stage === 'box'
          ? 'Open Grandfather’s box'
          : story.chapter === 2
            ? 'Read the letter again'
            : story.slide
              ? 'Examine the box'
              : 'Slide the painting'
      if (label.textContent !== prompt) label.textContent = prompt
    }
    const target = hunt.pin ?? quest?.target ?? story.target
    marker.classList.toggle('custom', !!hunt.pin)
    marker.hidden =
      !hunt.pin &&
      (!target ||
        inReach ||
        (story.trackingBike && (!get('cycleMarker').hidden || !get('mount').hidden)) ||
        story.stage === 'move' ||
        story.stage === 'leave')
    if (marker.hidden || !target) return
    // Project onto a safe screen rectangle, including targets behind the player.
    camera.updateMatrixWorld()
    point.copy(target)
    if (hunt.pin) point.y += 1.26
    else if (!quest?.target && !(story.stage === 'return' && story.home))
      point.y += story.stage === 'elder' ? 2.13 : 1.26
    point.applyMatrix4(camera.matrixWorldInverse)
    const behind = point.z >= 0
    point.z = -Math.max(0.01, Math.abs(point.z))
    point.applyMatrix4(camera.projectionMatrix)
    if (behind) {
      point.x = point.x < 0 ? -2 : 2
      point.y = 0
    }
    const scale = Math.max(1, Math.abs(point.x) / 0.89, Math.abs(point.y) / 0.63)
    marker.style.left = (point.x / scale + 1) * 50 + '%'
    marker.style.top = (1 - point.y / scale) * 50 + '%'
    marker.classList.toggle('edge', scale > 1)
    marker.style.setProperty('--bearing', Math.atan2(point.x, point.y) + 'rad')
    const d = Math.round(target.distanceTo(pos)) + ' m'
    if (distance.textContent !== d) distance.textContent = d
  }
  return update
}
