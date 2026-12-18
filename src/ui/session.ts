import type { Soundscape } from '../audio/Soundscape.ts'
import type { Input } from '../input.ts'
import type { ChapterOne } from '../story/ChapterOne.ts'
import type { Save, Saves } from '../story/Saves.ts'
import type { TreasureHunt } from '../story/TreasureHunt.ts'
import { weatherModes, type Climate, type Weather } from '../world/Climate.ts'
import './session.css'

export function sessionMenu(
  input: Input,
  story: ChapterOne,
  hunt: TreasureHunt,
  saves: Saves,
  sky: Climate,
  audio: Soundscape,
  load: (save: Save) => void,
) {
  const get = <T extends HTMLElement = HTMLButtonElement>(id: string) =>
    document.querySelector<T>('#' + id)!
  const wake = get('wake'),
    resume = get('loadAuto'),
    progress = get('progressInfo'),
    info = get('saveInfo')
  const save = get('saveGame'),
    manual = get('loadGame'),
    weather = get<HTMLSelectElement>('weather'),
    hour = get<HTMLSelectElement>('hour')
  const music = get<HTMLInputElement>('music'),
    effects = get<HTMLInputElement>('effects')
  const label = get('skyLabel')
  const audioKey = 'kerala.sound.v1'
  try {
    const values = JSON.parse(localStorage.getItem(audioKey) || 'null')
    if (
      Array.isArray(values) &&
      values.length === 2 &&
      values.every((v) => Number.isFinite(v) && v >= 0 && v <= 100)
    ) {
      music.value = String(values[0])
      effects.value = String(values[1])
    }
  } catch {
    /* Private browsing can deny storage. */
  }
  function mix() {
    audio.music = Number(music.value) / 100
    audio.effects = Number(effects.value) / 100
    audio.volume()
  }
  mix()
  music.oninput = effects.oninput = () => {
    mix()
    try {
      localStorage.setItem(audioKey, JSON.stringify([+music.value, +effects.value]))
    } catch {
      /* Session only. */
    }
  }
  weather.onchange = () => {
    if (weatherModes.includes(weather.value as Weather)) sky.mode = weather.value as Weather
  }
  hour.onchange = () => {
    if (hour.value !== '') sky.hour = Number(hour.value)
  }
  const stamp = (s: Save) =>
    (s.hunt.bag.includes('chart') ? 'Chart restored' : s.hunt.bag.length ? 'Chapter II' : 'Chapter I') +
    ' · ' +
    new Date(s.date).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  function title() {
    const recent = saves.read('auto') ?? saves.read('manual')
    resume.hidden = !recent
    resume.innerHTML = '<kbd>Enter</kbd> Continue game'
    wake.innerHTML = recent ? 'New game' : '<kbd>Enter</kbd> New game · Wake up'
    progress.textContent = recent ? stamp(recent) : saves.error
    resume.onclick = () => {
      if (recent) {
        resume.blur()
        load(recent)
      }
    }
  }
  title()
  const begin = wake.onclick!
  wake.onclick = (e) => {
    if (
      !resume.hidden &&
      !confirm(
        'Start Chapter I again? This replaces the autosave when Arjun wakes up. Your manual save stays available.',
      )
    )
      return
    audio.morningBell()
    begin.call(wake, e)
  }
  get('options').onclick = () => input.pause(true)
  const pause = input.onPause
  function showManual() {
    const record = saves.read('manual')
    manual.disabled = !record
    save.disabled = !saves.ready
    info.textContent = saves.preview
      ? 'Preview · Saving disabled'
      : saves.error || (record ? 'Manual · ' + stamp(record) : 'No manual save yet')
    if (!story.intro && !saves.ready && !saves.preview)
      info.textContent = 'Finish moving onto solid ground before saving.'
    if (audio.unavailable) info.textContent += ' · Audio unavailable'
  }
  input.onPause = (paused) => {
    const home = story.stage === 'wake'
    if (paused) {
      saves.autosave(true)
      showManual()
      get('title').textContent = home ? 'Settings' : 'Paused'
      get('resume').textContent = home ? 'Back' : 'Resume'
      get('reset').hidden = home
      weather.value = sky.mode
      hour.value = ''
      hour.disabled = home || (hunt.started && !hunt.solvedLotus)
      hour.options[0].textContent = hour.disabled && !home ? 'Story sunset' : sky.label.split(' · ')[0]
    }
    pause(paused)
    audio.volume(!paused)
    if (!paused) {
      if (home) title()
      else saves.autosave(true)
    }
  }
  save.onclick = () => {
    if (saves.read('manual') && !confirm('Replace your manual save with the current journey?')) return
    const ok = saves.write('manual')
    showManual()
    const saved = ok && saves.read('manual')
    if (saved) info.textContent = 'Saved · ' + stamp(saved)
  }
  manual.onclick = () => {
    const record = saves.read('manual')
    if (!record) {
      showManual()
      return
    }
    if (story.stage !== 'wake' && !confirm('Load the manual save and replace your current autosave?'))
      return
    load(record)
    input.pause(false)
  }
  const persist = () => saves.autosave(true)
  window.addEventListener('pagehide', persist)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) persist()
    audio.volume(!document.hidden && !input.paused)
  })
  return () => {
    const text = sky.label
    if (label.textContent !== text) label.textContent = text
  }
}
