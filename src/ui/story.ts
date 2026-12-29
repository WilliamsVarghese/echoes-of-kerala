import type { QuestRuntime } from '../story/QuestRuntime.ts'
import { names, numerals, memories, seals } from '../story/chapters.ts'
import { laterMemories } from '../story/kingdom.ts'
import { Vector3, type PerspectiveCamera } from 'three'
import type { ChapterOne } from '../story/ChapterOne.ts'
import type { Input } from '../input.ts'
import { chapterTitle, letterText, type TreasureHunt } from '../story/TreasureHunt.ts'
import './story.css'
import { deviceHint, touchDevice } from './mobile.ts'

export function storyHud(
  story: ChapterOne,
  input: Input,
  camera: PerspectiveCamera,
  hunt: TreasureHunt,
  reachObject: () => void,
  route: QuestRuntime,
) {
  const hud = document.querySelector<HTMLElement>('#hud')!
  hud.insertAdjacentHTML(
    'beforeend',
    `
  <section id="opening" hidden>
    <div class="titleColumn">
    <div class="titleSeal"><img src="/crest.svg" alt=""></div>
    <h2>Echoes of <span>Kerala</span></h2>
    <div class="titleSubtitle">The Hidden Treasure</div>
    <p>A forgotten morning in Vellara Hills.<br>A familiar voice calls your name.</p>
    <div class="startActions">
    <button id="loadAuto" hidden></button>
    <small id="progressInfo" role="status"></small>
    <button id="wake">New game</button>
    <button id="options"><svg viewBox="0 0 24 24"><path d="M4 7h7m5 0h4M4 17h3m5 0h8"/><circle cx="13.5" cy="7" r="2.5"/><circle cx="9.5" cy="17" r="2.5"/></svg>Settings</button>
    <button id="titleCredits"><svg viewBox="0 0 24 24"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/></svg>Credits</button>
    </div>
    <small class="touchHint">Play in landscape · Fullscreen when supported</small>
    </div>
  </section>
  <div id="chapterNotice" role="status"></div><aside id="objective" aria-live="polite" hidden><div class="chapterLabel"></div><strong></strong><small></small><div class="purse"></div></aside><section id="recollection" hidden><strong class="pieceMark" hidden></strong><div class="chapterLabel"></div><p></p><button id="skip">Skip · F</button></section>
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
    <div class="chapterLabel">Chapter II unlocked · ${touchDevice ? 'Tap the book to see the map' : 'I Inventory · J Journal · M Map'}</div>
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
  const reel = get('recollection'),
    notice = get('chapterNotice')
  let lastChapter = 0
  if (touchDevice) get('skip').textContent = 'Skip'
  get('skip').onclick = () => route.skip()
  const lineSeconds = 3.7
  function memoryFor(scene: number | string) {
    return typeof scene === 'number' ? (memories[scene - 1] ?? laterMemories[scene - 6]) : undefined
  }
  function advanceScene() {
    const q = story.journey
    if (!q || q.scene === undefined) return
    const lines = memoryFor(q.scene)?.lines ?? route.lines
    const next = Math.floor(q.elapsed / lineSeconds) + 1
    if (next < lines.length) q.elapsed = next * lineSeconds
    else route.skip()
  }
  // Check before a click on the previous conversation can start a new scene.
  window.addEventListener(
    'click',
    (event) => {
      if (input.paused || input.reading || story.journey?.scene === undefined || event.button !== 0)
        return
      if (event.target instanceof Element && event.target.closest('button, dialog, a, input, select'))
        return
      advanceScene()
    },
    true,
  )
  const purse = objective.querySelector<HTMLElement>('.purse')!
  const point = new Vector3()
  function action() {
    if (input.paused || !story.interact()) return
    if (story.stage === 'slide' || story.stage === 'opening') reachObject()
    input.storyScene(story.locked)
  }
  get('wake').onclick = inspect.onclick = get('continue').onclick = action
  input.storyKey = (code) => {
    if (story.journey?.scene !== undefined) {
      if (code === 'Enter' || code === 'NumpadEnter') advanceScene()
      else if (['Escape', 'KeyF', 'Space'].includes(code)) route.skip()
      return true
    }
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
    const q = story.journey
    const scene = q?.scene
    reel.hidden = scene === undefined
    if (q && scene !== undefined) {
      const memory = memoryFor(scene)
      const seal = reel.querySelector<HTMLElement>('.pieceMark')!
      seal.hidden = typeof scene !== 'number' || scene > 5
      if (typeof scene === 'number' && scene <= 5 && seal.textContent !== seals[scene - 1])
        seal.textContent = seals[scene - 1]
      const lines = memory?.lines ?? route.lines
      if (scene === 'ending') {
        seal.hidden = false
        const reveal = q.line(['Lost kingdom · Eastern forest', 'നഷ്ടരാജ്യം · കിഴക്കൻ കാട്'])
        if (seal.textContent !== reveal) seal.textContent = reveal
      }
      const title = memory
        ? (typeof scene === 'number' && scene > 5 ? 'Memory · ' : 'Map fragment ' + scene + ' / 5 · ') +
          memory.title
        : route.caption
      const subtitle = lines[Math.min(lines.length - 1, Math.floor(q.elapsed / lineSeconds))][q.language]
      const h = reel.querySelector('div')!,
        p = reel.querySelector('p')!
      if (h.textContent !== title) h.textContent = title
      if (p.textContent !== subtitle) p.textContent = subtitle
    }
    if (!q || story.intro) {
      lastChapter = 0
      if (notice.textContent) {
        notice.getAnimations().forEach((a) => a.cancel())
        notice.textContent = ''
      }
    } else if (scene === undefined) {
      if (lastChapter && q.chapter === lastChapter + 1) {
        notice.textContent = 'Chapter ' + numerals[lastChapter] + ' complete · ' + names[q.chapter]
        notice.animate(
          [{ opacity: 0 }, { opacity: 1, offset: 0.14 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }],
          3200,
        )
      }
      lastChapter = q.chapter
    }
    const ferry =
      q?.island && q.done.has('third')
        ? ['Return to the riverbank', 'F at the island landing']
        : q && !q.island && q.done.has('sail') && !q.done.has('third')
          ? ['Return to the island', 'Board the canoe at Ravi’s landing']
          : undefined
    const crossing =
      route.garden && !route.seekingTreasure
        ? ['Return to the palace', 'Use the south arch or press R']
        : !route.garden && route.seekingTreasure
          ? [
              'Enter the Tide Gardens',
              route.palace ? 'Use the seal in the vault doorway' : 'Descend through the Old Courtyard',
            ]
          : undefined
    const text =
      crossing ??
      ferry ??
      (q
        ? [q.current.title, q.current.help]
        : quest
          ? [quest.title, quest.help]
          : hunt.started
            ? undefined
            : story.objective)
    objective.hidden = !text
    if (text && name.textContent !== text[0]) name.textContent = text[0]
    const hint = text && deviceHint(text[1])
    if (hint && help.textContent !== hint) help.textContent = hint
    const extra = q
      ? (touchDevice
          ? ''
          : route.garden
            ? 'R Return to palace · '
            : route.palace
              ? 'R Return to courtyard · '
              : route.underground && q.done.has('enter')
                ? 'L Light · R ' + (q.done.has('fifth') ? 'Return' : 'Recover') + ' · '
                : '') +
        (q.current.id === 'plates' ? q.plate + '/3 plates · ' : '') +
        (q.current.kind === 'pillar' ? q.pillars + '/3 pillars · ' : '') +
        '₹' +
        q.trade.money +
        ' · ' +
        q.fragments +
        (touchDevice ? '/5' : '/5 · J Journal') +
        (q.tracked ? ' · ' + (typeof q.side === 'string' ? 'Meet ' + q.side : q.tracked.task) : '')
      : ''
    if (purse.textContent !== extra) purse.textContent = extra
    const tag = q
      ? numerals[q.chapter] + ' · ' + names[q.chapter]
      : hunt.started
        ? 'II  ·  ' + chapterTitle
        : 'I  ·  An Ordinary Day'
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
    const pin = route.garden ? undefined : hunt.pin
    const target = pin ?? route.side ?? route.target ?? quest?.target ?? story.target
    marker.classList.toggle('custom', !!pin)
    marker.hidden =
      !pin &&
      (!target ||
        inReach ||
        (story.trackingBike && (!get('cycleMarker').hidden || !get('mount').hidden)) ||
        story.stage === 'move' ||
        story.stage === 'leave')
    if (marker.hidden || !target) return
    // Project onto a safe screen rectangle, including targets behind the player.
    camera.updateMatrixWorld()
    point.copy(target)
    if (pin) point.y += 1.26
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
