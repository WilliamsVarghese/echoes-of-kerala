import type { Journey } from '../story/Journey.ts'
import { assembly, seals } from '../story/chapters.ts'

// The join line crosses the five torn sheets in compass order.
export function fragmentTable(
  page: HTMLElement,
  q: Journey,
  finish: () => void,
  sound: (ok: boolean) => void,
) {
  const lock = q.current.lock
  const slots: number[] = q.assembled ? assembly.slice() : []
  const tray = page.querySelector<HTMLElement>('.pieces')!
  const row = page.querySelector<HTMLElement>('.joined')!
  const feedback = page.querySelector<HTMLElement>('[role=status]')!
  const seal = ['⌂', '❀', '≋', '❧', '♨']
  const points = [
    [87, 57],
    [89, 41],
    [57, 89],
    [65, 73],
    [41, 65],
  ]
  function piece(i: number) {
    const [a, b] = points[i]
    return (
      '<svg viewBox="0 0 100 132" aria-hidden="true"><path fill="#e9c681" stroke="#815d35" d="M0 4L23 7 35 0 61 5 83 4 100 8V126L74 131 50 124 31 130 13 125 0 129Z"/><path d="M0 48Q35 10 100 43M0 95Q52 146 100 96M0 89Q45 139 100 90" stroke="#a78350" fill="none"/><path d="M0 ' +
      a +
      'Q38 ' +
      (a - 26) +
      ' 55 ' +
      b +
      'T100 ' +
      b +
      '" stroke="#8f3918" fill="none" stroke-dasharray="6 3" stroke-width="3"/><text x="50" y="43" text-anchor="middle" font-size="32" fill="#55371e">' +
      seal[i] +
      '</text><text x="50" y="121" text-anchor="middle" font-size="15" font-weight="bold" fill="#472713">' +
      seals[i] +
      '</text></svg>'
    )
  }
  function paint() {
    row.innerHTML = Array.from(
      { length: 5 },
      (_, i) => '<div>' + (slots[i] === undefined ? i + 1 : piece(slots[i])) + '</div>',
    ).join('')
    tray.replaceChildren()
    for (let i = 0; i < q.fragments; i++) {
      if (slots.includes(i)) continue
      const b = document.createElement('button')
      b.innerHTML = piece(i)
      b.setAttribute('aria-label', seals[i])
      b.disabled = q.fragments < 5
      b.onclick = () => {
        slots.push(i)
        paint()
      }
      tray.append(b)
    }
  }
  paint()
  if (q.assembled || q.fragments < 5) return
  page.querySelector<HTMLButtonElement>('#resetSheets')!.onclick = () => {
    slots.length = 0
    paint()
    feedback.textContent = 'Choose the first seal.'
  }
  page.querySelector<HTMLButtonElement>('#join')!.onclick = () => {
    if (slots.length !== 5) {
      feedback.textContent = 'Place all five pieces.'
      return
    }
    if (q.finish('assemble', slots)) {
      sound(true)
      finish()
    } else {
      sound(false)
      feedback.textContent = q.attempts >= 2 ? lock!.hint : 'These edges do not meet. Check the compass.'
    }
  }
}
