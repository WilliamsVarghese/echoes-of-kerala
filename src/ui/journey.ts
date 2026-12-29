import { fragmentTable } from './fragments.ts'
import { Vector3 } from 'three'
import type { Input } from '../input.ts'
import type { Walker } from '../life/VillageLife.ts'
import type { QuestRuntime } from '../story/QuestRuntime.ts'
import { names, memories } from '../story/chapters.ts'
import { storySteps as chapters } from '../story/Journey.ts'
import { laterMemories, endings, closing } from '../story/kingdom.ts'
import { goods, jobs, type Line } from '../story/VillageTrade.ts'
import type { TreasureHunt } from '../story/TreasureHunt.ts'
import { drawAtlas } from './atlas.ts'
import { tideMap } from './tideMap.ts'
import './journey.css'
import { deviceHint } from './mobile.ts'

export function journeyPages(
  input: Input,
  run: QuestRuntime,
  hunt: TreasureHunt,
  reach: () => void,
  sound: (ok: boolean) => void,
  converse: () => void,
) {
  const book = document.querySelector<HTMLDialogElement>('#fieldBook')!
  const page = book.querySelector<HTMLElement>('#page')!
  const prompt = document.querySelector<HTMLButtonElement>('#take')!
  const get = () => run.game!
  const active = () => run.story.stage === 'journey'
  let tab = '',
    index = 0
  let choices: (() => void)[] = []
  let partner: Walker | undefined
  let arjunSpeaking = false
  function close() {
    partner = undefined
    book.close()
    input.book(false)
    tab = ''
    choices = []
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    input.storyScene(run.story.locked)
  }
  function show(name: string, body: string) {
    if (input.paused) return
    tab = name
    arjunSpeaking = false
    if (tab !== 'Action') partner = undefined
    input.book(true)
    choices = []
    book
      .querySelectorAll<HTMLButtonElement>('[data-tab]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === tab)))
    page.innerHTML = body
    page.scrollTop = 0
    if (!book.open) book.showModal()
  }
  function button(text: string, fn: () => void, disabled = false, where: HTMLElement = page) {
    const b = document.createElement('button')
    b.textContent = text
    b.onclick = () => fn()
    b.disabled = disabled
    where.append(b)
    return b
  }
  function choice(label: string, fn: () => void) {
    choices.push(fn)
    if (tab !== 'Action') return button(choices.length + ' · ' + label, fn)
    const b = button(label, fn)
    const key = document.createElement('kbd')
    key.textContent = String(choices.length)
    b.prepend(key)
    return b
  }
  function text(title: string, line: string) {
    if (input.paused) return
    show('Action', '<h2 class="lineTitle"></h2><p class="speech" aria-live="polite"></p>')
    page.querySelector('h2')!.textContent = title
    const speech = page.querySelector('p')!
    speech.textContent = line
    // showModal may focus the close button. Start each new line on its text
    // so Enter advances, while Tab still lets players activate controls.
    speech.tabIndex = -1
    speech.focus({ preventScroll: true })
  }
  function clickThrough(advance: () => void) {
    choices.push(advance)
    const speech = page.querySelector<HTMLElement>('.speech')!
    speech.setAttribute('role', 'button')
    speech.setAttribute('aria-keyshortcuts', 'Enter F')
    speech.tabIndex = 0
    speech.onkeydown = (event) => {
      if (event.key !== ' ') return
      event.preventDefault()
      if (!event.repeat) advance()
    }
  }
  function advanceLine() {
    if (tab !== 'Action' || choices.length !== 1) return false
    choices[0]()
    return true
  }
  // The modal backdrop targets the dialog itself. Ignore controls, including
  // those that replaced their own page before the click bubbled here.
  book.addEventListener('click', (event) => {
    const target = event.target
    if (!active() || !book.open || input.paused || event.button !== 0) return
    if (!(target instanceof Element) || !book.contains(target) || target.closest('button')) return
    advanceLine()
  })
  function say(title: string, lines: Line[], finish: () => void = close) {
    index = 0
    function next() {
      const q = get()
      // Dialogue carries the speaker in each translation. Keep the item
      // or scene title for narration without a speaker.
      const line = q.line(lines[index])
      const split = line.indexOf(' · ')
      if (split > 0) text(line.slice(0, split), line.slice(split + 3))
      else text(title, line)
      // Use the same actor in both translations and when switching mid-line.
      arjunSpeaking = lines[index][0].startsWith('Arjun · ')
      const heading = page.querySelector('h2')!
      page.querySelector('p')!.lang = q.language ? 'ml' : 'en'
      if (lines.length > 1) {
        const track = document.createElement('span')
        track.className = 'lineProgress'
        track.setAttribute('aria-label', 'Line ' + (index + 1) + ' of ' + lines.length)
        track.setAttribute('role', 'img')
        lines.forEach((_, i) => track.append(document.createElement(i === index ? 'b' : 'i')))
        heading.append(track)
      }
      clickThrough(() => {
        if (++index < lines.length) next()
        else finish()
      })
      button(q.language ? 'English' : 'മലയാളം', () => {
        q.language = q.language ? 0 : 1
        next()
      }).className = 'language'
    }
    next()
  }
  function shop() {
    const q = get(),
      t = q.trade
    show(
      'Shop',
      '<div class="chapterLabel">Nikhil · Spice Market</div><h2>Village store · ₹' +
        t.money +
        '</h2><p>' +
        q.line([
          'The bicycle is optional. There’s a spare lamp at the falls.',
          'സൈക്കിൾ നിർബന്ധമല്ല. വെള്ളച്ചാട്ടത്തിനടുത്ത് വിളക്കുണ്ട്.',
        ]) +
        '</p>',
    )
    for (const [id, name, price, info] of goods) {
      const owned = t.owns(id)
      const row = document.createElement('div')
      row.className = 'tradeRow'
      row.innerHTML = '<span><strong>' + name + ' · ₹' + price + '</strong><br>' + info + '</span>'
      page.append(row)
      button(
        owned ? 'Owned' : price > t.money ? 'Need ₹' + (price - t.money) : 'Buy',
        () => {
          if (t.buy(id)) {
            run.bike.owned = t.owns('bicycle')
            shop()
          }
        },
        owned || price > t.money,
        row,
      )
    }
  }
  function npc(name: string) {
    const q = get(),
      t = q.trade
    if (name === 'Meera') return converse()
    if (name === 'Nikhil') {
      hunt.pin = undefined
      return shop()
    }
    const person = run.life.walkers.find((w) => run.name(w.person.name) === name)!
    partner = person
    const delivery = jobs.find((j) => j.deliver === name && t.work[j.id] === 'carrying')
    if (delivery) {
      text(name, 'Deliver ' + delivery.item + ' · ₹' + delivery.reward)
      choice('Hand over', () => {
        if (t.deliver(delivery, name)) say(name + ' · +₹' + delivery.reward, [delivery.thanks])
      })
      choice('Later', close)
      return
    }
    const j = jobs.find((j) => j.giver === name)
    if (j && !t.work[j.id]) {
      text(name + ' · ₹' + j.reward, q.line(j.offer))
      choice('Accept', () => {
        t.accept(j)
        hunt.pin = undefined
        close()
      })
      choice('Decline', close)
      button(q.language ? 'English' : 'മലയാളം', () => {
        q.language = q.language ? 0 : 1
        npc(name)
      })
      return
    }
    const greeting =
      name === 'Madhavan'
        ? q.done.has('elder')
          ? q.line([
              'Read your father’s notes, Arjun. He wrote everything down.',
              'തെളിവുകൾ പിന്തുടരൂ അർജുൻ. അച്ഛൻ എല്ലാം എഴുതിവെച്ചിട്ടുണ്ട്.',
            ])
          : q.line(['Speak to Leela, then follow the village lane.', 'ലീലയോട് സംസാരിച്ചിട്ട് ഗ്രാമവഴി വരൂ.'])
        : name === 'Ravi'
          ? q.done.has('repair')
            ? q.line(['The boat is yours to use.', 'വള്ളം ഉപയോഗിച്ചോളൂ.'])
            : q.line(['Mind the tide at the landing.', 'കടവിൽ വേലിയേറ്റം ശ്രദ്ധിക്കണം.'])
          : name === 'Leela'
            ? q.line([
                'Take your time. Check your journal for clues.',
                'ധൃതി വേണ്ട. കണ്ടെത്തുന്നതെല്ലാം ഡയറിയിൽ കുറിക്കാം.',
              ])
            : j && t.work[j.id] === 'paid'
              ? q.line(j.thanks)
              : j
                ? t.work[j.id] === 'accepted'
                  ? j.task
                  : 'Take it to ' + j.deliver
                : person.met
                  ? person.person.again
                  : person.person.greeting
    text(name, greeting)
    person.met = true
    if (!['Ravi', 'Leela', 'Madhavan'].includes(name))
      for (const [topic, response] of person.person.topics)
        choice(topic, () => {
          text(name, response)
          choice('Back', () => npc(name))
        })
    choice('Leave', close)
  }
  function epilogue() {
    const q = get(),
      ending = endings[q.choice!]
    say(ending.title, [ending.line, ...closing], () => {
      show(
        'Completed',
        '<div class="chapterLabel">Main story complete · 10/10</div><h2>Echoes of Kerala — Completed</h2><p class="speech">' +
          ending.title +
          '</p><p>' +
          ending.detail +
          '</p>',
      )
      choice('Continue free exploration', close)
    })
  }
  function decide() {
    const q = get()
    text('The guardian’s legacy', 'What should we do with the treasure?')
    endings.forEach((e, i) =>
      choice(e.title, () => {
        text(e.title, e.detail + ' You can’t change this choice later.')
        choice('Go back', decide)
        choice('Confirm my choice', () => {
          if (!q.finish('legacy', [i])) return
          hunt.pin = undefined
          reach()
          epilogue()
        })
      }),
    )
  }
  function action() {
    const q = get(),
      a = run.nearby
    if (!a || input.reading || input.paused) return
    if (a.id === 'mechanism' && a.index !== undefined) {
      const step = q.current
      reach()
      const ok = q.activate(a.index)
      sound(ok)
      if (q.done.has(step.id)) {
        text(step.title, step.note!)
        clickThrough(close)
      } else if (!ok && step.kind === 'pillar') {
        text(
          'The rings go dark',
          'The order resets. Two hands to carry, three voices to witness, one home to return to.',
        )
        choice('Try again', close)
      }
      return
    }
    if (a.id === 'enterGarden' || a.id === 'returnVault') {
      run.travelGarden(a.id === 'enterGarden')
      return
    }
    if (a.id === 'ascend' || a.id === 'descend') {
      run.passage(a.id === 'descend')
      return
    }
    if (a.id === 'wade' || a.id === 'climb') {
      run.crossRocks()
      return
    }
    if (a.id === 'back') {
      run.move(new Vector3(71, 4.88, -108))
      return
    }
    if (a.id === 'tunnel') {
      q.lit = true
      q.play('passage')
      close()
      return
    }
    if (a.id === 'ferry') {
      q.play(q.island ? 'inbound' : 'outbound')
      hunt.pin = undefined
      close()
      return
    }
    const j = jobs.find((j) => j.id === a.id)
    if (j) {
      q.trade.collect(j)
      reach()
      text(j.item, 'Take this to ' + j.deliver + '.')
      clickThrough(close)
      return
    }
    if (a.id !== 'story') return npc(a.id)
    const s = q.current
    if (s.id === 'light') {
      q.trade.borrowed = true
      q.lit = true
    }
    if (s.id === 'enter') {
      q.lit = true
      q.finish('enter')
      q.play('passage')
      close()
      return
    }
    function done(answer?: number[]) {
      if (!q.finish(s.id, answer)) return
      if (s.id === 'waterGate') run.passage(true)
      if (s.id === 'vaultDoor') run.travelGarden(true)
      hunt.pin = undefined
      if (typeof s.at !== 'string') reach()
      if (s.note && q.scene === undefined) {
        text(s.item ?? s.title, s.note)
        clickThrough(close)
      } else close()
    }
    if (s.id === 'legacy') return decide()
    if (s.id === 'confront') {
      const present = () => {
        text('Devan blocks the exit', 'What proves Devan planned to sell the treasure?')
        for (const id of ['diary', 'invoice', 'royalKey']) {
          const item = chapters.find((x) => x.id === id)!.item!
          choice(item, () => {
            if (id === 'invoice') return say('Devan', s.lines!, done)
            text(item, 'I need something with his signature and the prices.')
            choice('Check the evidence', present)
          })
        }
      }
      return present()
    }
    if (s.lock) {
      const { marks, answer, hint } = s.lock
      if (answer.length === 1) {
        text(s.title, s.help)
        marks.forEach((mark, i) =>
          choice(mark, () => {
            done([i])
            if (!q.done.has(s.id)) page.querySelector('.speech')!.textContent = hint
          }),
        )
        return
      }
      const values = answer.map(() => 0)
      show(
        'Puzzle',
        '<div class="chapterLabel">' +
          names[q.chapter] +
          '</div><h2>' +
          s.title +
          '</h2><p>' +
          s.help +
          '</p><div class="wheels"></div><p role="status">Turn each disc, then confirm.</p><div class="tasks"></div><details><summary>Read clues</summary>' +
          chapters
            .filter((x) => x.chapter === q.chapter && q.done.has(x.id) && x.note)
            .map((x) => '<p>' + x.note + '</p>')
            .join('') +
          '</details>',
      )
      const wheels = page.querySelector<HTMLElement>('.wheels')!,
        tools = page.querySelector<HTMLElement>('.tasks')!,
        feedback = page.querySelector<HTMLElement>('[role=status]')!
      const discs = values.map((v, i) => {
        const b = button(
          marks[v],
          () => {
            values[i] = (values[i] + 1) % marks.length
            b.textContent = marks[values[i]]
            b.animate([{ transform: 'rotate(-45deg)' }, { transform: 'rotate(0)' }], { duration: 240 })
            sound(false)
          },
          false,
          wheels,
        )
        b.setAttribute('aria-label', 'Rotate disc ' + (i + 1))
        return b
      })
      button(
        'Confirm',
        () => {
          done(values)
          const ok = q.done.has(s.id)
          sound(ok)
          if (!ok) {
            feedback.textContent = 'The latch holds. Check the clues.'
            help.hidden = q.attempts < 2
          }
        },
        false,
        tools,
      ).id = 'confirm'
      button(
        'Reset',
        () => {
          values.fill(0)
          discs.forEach((b) => (b.textContent = marks[0]))
          feedback.textContent = 'Reset.'
        },
        false,
        tools,
      )
      const help = button('Hint', () => (feedback.textContent = hint), false, tools)
      help.hidden = q.attempts < 2
      return
    }
    if (s.lines && typeof s.at === 'string') {
      const listener = run.life.walkers.find((w) => run.name(w.person.name) === s.at)
      if (listener) {
        listener.met = true
        partner = listener
      }
    }
    if (s.lines) say(typeof s.at === 'string' ? s.at : s.title, s.lines, done)
    else done()
  }
  function open(name: string) {
    const q = get(),
      t = q.trade
    const entries = chapters.filter((s) => q.done.has(s.id))
    if (name === 'Map') {
      if (run.garden) {
        show(
          name,
          '<div class="atlas"><canvas width="560" height="560" style="width:100%;max-width:calc(92dvh - 130px);justify-self:center" aria-label="Map of the Tide Gardens"></canvas><aside><div class="chapterLabel">The royal seal</div><h3>Tide Gardens</h3><p>White marks your position. Gold marks the next shrine. Mint shrines are recorded in your journal.</p><p>Follow the south path to the palace gate or press R while exploring to return.</p><p class="mapGoal"></p></aside></div>',
        )
        tideMap(page.querySelector('canvas')!.getContext('2d')!, run.sim.feet, q)
        page.querySelector('.mapGoal')!.textContent = run.seekingTreasure
          ? q.current.title
          : 'Return to the palace'
        return
      }
      show(name, '')
      drawAtlas(
        page,
        hunt,
        run.sim.feet,
        run.bike,
        q.current.title,
        run.side ?? run.target,
        q.fragments + Number(q.assembled),
      )
      const sidebar = page.querySelector<HTMLElement>('aside')!
      const link = button(
        q.fragments === 5 && !q.assembled
          ? 'Assemble fragments'
          : 'Treasure map · ' + q.fragments + '/5',
        () => open('Fragments'),
        false,
        sidebar,
      )
      sidebar.prepend(link)
    } else if (name === 'Fragments') {
      const assembling = q.fragments === 5 && !q.assembled
      show(
        name,
        '<div class="chapterLabel">Treasure map · ' +
          q.fragments +
          '/5</div><h2>' +
          (q.assembled
            ? 'The lost kingdom · Eastern forest'
            : assembling
              ? 'Join the five seals'
              : 'Recovered fragments') +
          '</h2><div class="joined"></div><div class="pieces"></div><p role="status">' +
          (assembling
            ? 'Select the seals in the order scratched on the compass. See your journal.'
            : q.assembled
              ? 'The route ends at the ruined courtyard east of Stone Hollow.'
              : 'Keep exploring to find the remaining pieces.') +
          '</p>' +
          (assembling
            ? '<div class="tasks"><button id="resetSheets">Reset</button><button id="join">Join map</button></div>'
            : ''),
      )
      fragmentTable(
        page,
        q,
        () => {
          hunt.pin = undefined
          if (run.bike.mode === 'parked') {
            q.island = false
            run.move(new Vector3(71, 4.86, -107))
          }
          close()
        },
        sound,
      )
      if (q.current.kind === 'map')
        button('Trace the waterway', () => {
          if (!q.finish('studyMap')) return
          hunt.pin = undefined
          q.trade.tracked = ''
          text(
            'The waterway',
            'The well, the canal and the tide. Follow the path south to Stone Hollow, then take the southeast fork.',
          )
          choice('Follow the trail', close)
        })
      button('World map', () => open('Map'))
    } else if (name === 'Journal') {
      show(
        name,
        '<div class="chapterLabel">' +
          names[q.chapter] +
          ' · ' +
          q.fragments +
          '/5</div><h2>' +
          q.current.title +
          '</h2><p>' +
          deviceHint(q.current.help) +
          '</p><div class="tasks"></div><h3>Field notes</h3>' +
          entries
            .filter((s) => s.note)
            .reverse()
            .map((s) => '<p><b>' + s.title + '</b> · ' + s.note + '</p>')
            .join(''),
      )
      const tasks = page.querySelector<HTMLElement>('.tasks')!
      if (q.choice !== undefined)
        button('Replay ending · ' + endings[q.choice].title, epilogue, false, tasks)
      button('Memories · ' + q.memoryCount, () => open('Memories'), false, tasks)
      button('Village jobs', () => open('Jobs'), false, tasks)
      button(
        'Subtitles · ' + (q.language ? 'മലയാളം' : 'English'),
        () => {
          q.language = q.language ? 0 : 1
          open(name)
        },
        false,
        tasks,
      )
      button(
        'Track story',
        () => {
          hunt.pin = undefined
          t.tracked = ''
          close()
        },
        false,
        tasks,
      )
    } else if (name === 'Jobs') {
      show(
        name,
        '<div class="chapterLabel">Optional work · ₹' +
          t.money +
          '</div><p>Select a job to guide you. Talk to the villager to accept it.</p>',
      )
      for (const j of jobs) {
        const status = t.work[j.id]
        const line =
          status === 'paid'
            ? 'Paid'
            : status === 'carrying'
              ? 'Deliver to ' + j.deliver
              : status === 'accepted'
                ? j.task
                : 'Meet ' + j.giver
        const b = button(
          j.item + ' · ₹' + j.reward + ' · ' + line,
          () => {
            hunt.pin = undefined
            t.tracked = t.tracked === j.id ? '' : j.id
            close()
          },
          status === 'paid',
        )
        b.className = 'job'
        b.setAttribute('aria-pressed', String(t.tracked === j.id))
      }
    } else if (name === 'Memories') {
      show(
        name,
        '<div class="chapterLabel">Memory journal</div><h2>' +
          q.memoryCount +
          ' memories recovered</h2>',
      )
      const scenes = [...memories, ...laterMemories]
      for (let i = 1; i <= Math.max(5, q.memoryCount); i++)
        button(
          i <= q.memoryCount ? 'Replay · ' + scenes[i - 1].title : 'Locked · ' + i,
          () => {
            q.play(i)
            close()
          },
          i > q.memoryCount,
        ).className = 'job'
      for (const s of entries) {
        if (s.id === 'tape' || s.id === 'lastTape')
          button('Replay · ' + s.item, () => say(s.item!, s.lines!)).className = 'job'
      }
    } else {
      const list = entries.flatMap((s) => (s.item ? [s.item] : []))
      if (q.choice === 2) list.push('Mother’s brass boat')
      const cargo = jobs.filter((j) => t.work[j.id] === 'carrying').map((j) => j.item)
      show(
        name,
        '<div class="chapterLabel">Backpack · ₹' +
          t.money +
          '</div><h2>Journey items · ' +
          q.fragments +
          '/5</h2><p>' +
          ([...list, ...cargo].join(' · ') || 'Nothing collected yet') +
          '</p><h3>Supplies</h3><p>' +
          (goods
            .filter(([id]) => t.owns(id) && !(id === 'food' && t.eaten))
            .map((g) => g[1])
            .join(' · ') || 'No supplies') +
          '</p>',
      )
      if (q.fragments) button('Treasure map · ' + q.fragments + '/5', () => open('Fragments'))
      if (t.owns('food') && !t.eaten)
        button('Eat banana fritters', () => {
          t.eaten = true
          open(name)
        })
      if (t.light)
        button(q.lit ? 'Extinguish · L' : 'Light · L', () => {
          q.lit = !q.lit
          open(name)
        })
      button('Find the shop', () => {
        t.tracked = ''
        hunt.pin = run.locate('Nikhil')?.clone()
        close()
      })
    }
  }
  const prior = input.bookKey
  input.bookKey = (code) => {
    if (!active()) return prior(code)
    const name = ({ KeyI: 'Inventory', KeyM: 'Map', KeyJ: 'Journal' } as Record<string, string>)[code]
    if (name) {
      if (tab === name) close()
      else open(name)
      return true
    }
    if (book.open) {
      if (code === 'Escape') close()
      else if (code === 'Enter' || code === 'NumpadEnter') {
        if (document.activeElement instanceof HTMLButtonElement) return false
        return advanceLine()
      } else if (code === 'KeyF') choices[0]?.()
      else if (/^(Digit|Numpad)[1-9]$/.test(code)) choices[Number(code.at(-1)) - 1]?.()
      else return false
      return true
    }
    if (code === 'KeyR' && (run.underground || run.palace || run.garden)) {
      run.recover()
      return true
    }
    if (code === 'KeyL' && get().trade.light) {
      get().lit = !get().lit
      return true
    }
    if (code === 'KeyF') {
      if (run.nearby) action()
      return true
    }
    return false
  }
  function replace(b: HTMLButtonElement, handler: () => void) {
    const old = b.onclick!
    b.onclick = (e) => {
      if (active()) {
        if (!run.story.locked && !input.paused && !input.talking) handler()
      } else old.call(b, e)
    }
  }
  replace(prompt, action)
  replace(document.querySelector('#notes')!, () => open('Journal'))
  replace(book.querySelector('.close')!, close)
  book
    .querySelectorAll<HTMLButtonElement>('nav [data-tab]')
    .forEach((b) => replace(b, () => open(b.dataset.tab!)))
  book.addEventListener('cancel', () => {
    partner = undefined
    tab = ''
  })
  return {
    get arjunSpeaking() {
      return arjunSpeaking
    },
    get partner() {
      return book.open ? partner : undefined
    },
    update() {
      if (!active()) return
      const a = input.talking ? undefined : run.nearby
      prompt.hidden = !a
      if (a && prompt.querySelector('span')!.textContent !== a.label)
        prompt.querySelector('span')!.textContent = a.label
    },
  }
}
