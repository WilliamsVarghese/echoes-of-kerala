import type { Input } from '../input.ts'
import type { QuestRuntime } from '../story/QuestRuntime.ts'
import type { study } from '../world/regions/study.ts'
import './study.css'

// Share F and the existing proximity prompt in both new and classic saves.
// Nothing is registered with the journal, compass or map.
export function studyInteraction(
  input: Input,
  run: QuestRuntime,
  room: ReturnType<typeof study>,
  reach: () => void,
) {
  const prompt = document.querySelector<HTMLButtonElement>('#take')!
  const previousClick = prompt.onclick!
  const previousKey = input.bookKey
  const dialog = document.createElement('dialog')
  dialog.className = 'boatLetter'
  dialog.setAttribute('aria-labelledby', 'boatTitle')
  document.body.append(dialog)
  const local = (en: string, ml: string) => (run.game?.language ? ml : en)
  function available() {
    return (
      !input.reading &&
      !input.talking &&
      !input.paused &&
      !run.story.locked &&
      run.bike.mode === 'parked'
    )
  }
  function nearby() {
    if (!available()) return
    if (room.atBoat()) return 'boat'
    if (room.atGuest()) return 'guest'
  }
  function close() {
    dialog.close()
    dialog.replaceChildren()
    input.book(false)
  }
  dialog.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  function open() {
    const target = nearby()
    if (!target) return false
    input.book(true)
    prompt.hidden = true
    if (target === 'guest') {
      dialog.innerHTML = `<h2 id="boatTitle">${local('The caretaker', 'വീട്ടുകാവൽക്കാരി')}</h2>
        <article><p>${local(
          '“Arjun! You used to race paper boats in the rain just outside that door.”',
          '“അർജുൻ! മഴ പെയ്താൽ ആ വാതിലിന് മുന്നിൽ നീ കടലാസുവള്ളങ്ങൾ മത്സരത്തിന് ഇറക്കുമായിരുന്നു.”',
        )}</p><p>${local(
          '“Your father saved one. It’s on the desk. Go on, unfold it.”',
          '“നിന്റെ അച്ഛൻ ഒരെണ്ണം സൂക്ഷിച്ചുവെച്ചിരുന്നു. അതാ മേശപ്പുറത്ത്. നിവർത്തി നോക്കൂ.”',
        )}</p></article>
        <button>${local('Thank you', 'നന്ദി')} · F</button>`
    } else {
      dialog.innerHTML = `<h2 id="boatTitle">${local('A paper boat', 'ഒരു കടലാസുവള്ളം')}</h2>
        <article>${local('Arjun,', 'അർജുൻ,')}<p>${local(
          'Meera says you fold the bow twice so your boat wins. I opened this one to see your trick. You’d drawn our old stepping stones inside.',
          'വള്ളം ജയിക്കാൻ നീ മുൻവശം രണ്ടുതവണ മടക്കാറുണ്ടെന്ന് മീര പറഞ്ഞു. നിന്റെ സൂത്രം അറിയാൻ ഞാനിത് നിവർത്തി നോക്കി. അകത്ത് നീ നമ്മുടെ പഴയ ചവിട്ടുകല്ലുകൾ വരച്ചിരുന്നു.',
        )}</p><p>${local(
          'If you go back under the falls, step on the moon first. Go around the middle stone to the lotus. Come back to the wave.',
          'വെള്ളച്ചാട്ടത്തിനടിയിൽ വീണ്ടും പോയാൽ ആദ്യം ചന്ദ്രനിൽ ചവിട്ടുക. നടുക്കുള്ള കല്ല് ചുറ്റി താമരയിലേക്ക് പോകുക. പിന്നെ തിരയിലേക്ക് മടങ്ങുക.',
        )}</p><em>${local('— Achan', '— അച്ഛൻ')}</em></article>
        <button>${local('Fold it back', 'വീണ്ടും മടക്കുക')} · F</button>`
      reach()
    }
    dialog.querySelector('button')!.onclick = close
    dialog.showModal()
    dialog.scrollTop = 0
    return true
  }
  prompt.onclick = (e) => {
    if (!open()) previousClick.call(prompt, e)
  }
  input.bookKey = (key) => {
    if (dialog.open) {
      if (!['Escape', 'Enter', 'NumpadEnter', 'KeyF'].includes(key)) return false
      close()
      return true
    }
    if (room.tryKey(available() ? key : '')) {
      run.cue(true)
      reach()
      return true
    }
    return (key === 'KeyF' && open()) || previousKey(key)
  }
  return () => {
    const target = nearby()
    if (!target) return false
    prompt.hidden = false
    prompt.querySelector('span')!.textContent =
      target === 'guest'
        ? local('Talk', 'സംസാരിക്കുക')
        : local('Unfold the paper boat', 'കടലാസുവള്ളം നിവർത്തുക')
    return true
  }
}
