import type { Soundscape } from '../audio/Soundscape.ts'
import type { Input } from '../input.ts'
import type { ChapterOne } from '../story/ChapterOne.ts'
import type { Save, Saves } from '../story/Saves.ts'
import { exportSave, importSave } from '../story/portable.ts'
import type { TreasureHunt } from '../story/TreasureHunt.ts'
import { weatherModes, type Climate, type Weather } from '../world/Climate.ts'
import './session.css'
import { installCredits } from './credits.ts'
import { touchDevice } from './mobile.ts'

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
    (s.journey
      ? 'Chapter ' + s.journey.chapter + ' · ₹' + s.journey.money
      : s.hunt.bag.includes('chart')
        ? 'Chart restored'
        : s.hunt.bag.length
          ? 'Chapter II'
          : 'Chapter I') +
    ' · ' +
    new Date(s.date).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  const legacy = document.createElement('button')
  wake.after(legacy)
  legacy.textContent = 'Classic journey'
  function startDisplay() {
    // Reuse the HUD's fullscreen toggle and refusal notice while the tap is active.
    if (touchDevice && document.fullscreenEnabled && !document.fullscreenElement)
      get('fullscreen').click()
  }
  function title() {
    const original = saves.classic('auto') ?? saves.classic('manual')
    legacy.hidden = !original
    legacy.onclick = () => {
      if (
        !original ||
        !confirm(
          'Play the classic grandfather story? Your original checkpoint stays intact. The current autosave becomes a backup.',
        )
      )
        return
      if (saves.replaceAuto(original)) {
        startDisplay()
        load(original)
      }
    }
    const recent = saves.read('auto') ?? saves.read('manual')
    resume.hidden = !recent
    const play = '<svg viewBox="0 0 24 24"><path d="M6 4l13 8-13 8Z" fill="currentColor"/></svg>'
    resume.innerHTML = play + 'Continue game'
    wake.innerHTML = recent ? 'New game' : play + 'Start adventure'
    progress.textContent = recent
      ? (recent.version === 1 ? 'Classic · ' : '') + stamp(recent)
      : saves.error
    resume.onclick = () => {
      if (recent) {
        resume.blur()
        startDisplay()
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
    startDisplay()
    audio.morningBell()
    begin.call(wake, e)
  }
  get('options').onclick = () => input.pause(true)
  installCredits(input)
  const pause = input.onPause
  const download = get('exportSave'),
    upload = get('importSave'),
    backup = get('backupSave')
  const file = get<HTMLInputElement>('saveFile')
  let generation = 0
  const current = () =>
    saves.ready
      ? saves.snapshot()
      : story.stage === 'wake'
        ? (saves.read('auto') ?? saves.read('manual'))
        : undefined
  function showManual() {
    const record = saves.read('manual')
    manual.disabled = !record
    save.disabled = !saves.ready
    download.disabled = !current()
    download.textContent = story.stage === 'wake' ? 'Export continue save' : 'Export save'
    upload.disabled = saves.preview || (!saves.ready && story.stage !== 'wake')
    backup.hidden = !saves.read('backup')
    backup.disabled = upload.disabled
    info.textContent = saves.preview
      ? 'Preview · Saving disabled'
      : saves.error || (record ? 'Manual · ' + stamp(record) : 'No manual save yet')
    if (!story.intro && !saves.ready && !saves.preview)
      info.textContent = 'Finish moving onto solid ground before saving.'
    if (audio.unavailable) info.textContent += ' · Audio unavailable'
  }
  input.onPause = (paused) => {
    generation++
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
  download.onclick = () => {
    const record = current()
    if (!record) return
    try {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([exportSave(record)], { type: 'application/json' }))
      link.download =
        'Echoes-of-Kerala-' + new Date(record.date).toISOString().replace(/[:.]/g, '-') + '.json'
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
      link.click()
      info.textContent = 'Download requested · ' + stamp(record)
    } catch {
      info.textContent = 'Could not export this checkpoint.'
    }
  }
  function replace(record: Save, action: string) {
    if (!input.paused || upload.disabled) return
    if (
      !confirm(
        action +
          ' · ' +
          stamp(record) +
          '?\nThis replaces your autosave. Your previous journey becomes the recovery backup, replacing any older backup. Your manual save stays unchanged.',
      )
    )
      return
    if (!saves.replaceAuto(record)) {
      info.textContent = 'Could not store this save. Check browser storage and try again.'
      return
    }
    load(record)
    input.pause(false)
  }
  backup.onclick = () => {
    const record = saves.read('backup')
    if (record) replace(record, 'Restore backup')
  }
  upload.onclick = () => file.click()
  file.onchange = async () => {
    const selected = file.files?.[0]
    file.value = ''
    if (!selected) return
    const token = ++generation
    try {
      const record = await importSave(selected)
      if (token === generation) replace(record, 'Import save')
    } catch (error) {
      if (token === generation)
        info.textContent = error instanceof Error ? error.message : 'Import failed.'
    }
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
