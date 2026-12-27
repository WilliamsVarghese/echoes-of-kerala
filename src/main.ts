import { study } from './world/regions/study.ts'
import { loadGuest } from './world/regions/guest.ts'
import { studyInteraction } from './ui/study.ts'
import { marketPostBox } from './world/regions/postBox.ts'
import { underfall } from './world/regions/underfall.ts'
import { camps } from './world/regions/camps.ts'
import { storySites } from './world/regions/storySites.ts'
import { kingdomSites } from './world/regions/kingdom.ts'
import { tideGardens } from './world/regions/tideGardens.ts'
import { landmarkArt } from './world/regions/landmarkArt.ts'
import { loadGate, templeArt } from './world/regions/templeArt.ts'
import { recollections } from './story/Memories.ts'
import { errands } from './world/regions/errands.ts'
import { Journey } from './story/Journey.ts'
import { QuestRuntime } from './story/QuestRuntime.ts'
import { journeyPages } from './ui/journey.ts'
import { graphics, preferences } from './render/graphics.ts'
import { groveModels } from './assets/grove.ts'
import { presentation } from './render/finish.ts'
import { prepareBranches } from './world/branches.ts'
import { contactShadows } from './render/occlusion.ts'
import { planting } from './assets/planting.ts'
import { environment, palette, textureQuality } from './render/palette.ts'
import { prepareLamps } from './assets/lamps.ts'
import { Climate } from './world/Climate.ts'
import { weather } from './render/Weather.ts'
import { Saves } from './story/Saves.ts'
import { Soundscape } from './audio/Soundscape.ts'
import { sessionMenu } from './ui/session.ts'
import * as T from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import { Simulation, step } from './physics/Simulation.ts'
import { FollowCamera } from './render/FollowCamera.ts'
import { landscape } from './render/landscape.ts'
import { Avatar } from './player/Avatar.ts'
import { Input } from './input.ts'
import { mobileControls, touchDevice } from './ui/mobile.ts'
import { createHud } from './ui/hud.ts'
import { dressTerrain } from './world/details.ts'
import { village } from './world/village.ts'
import { waterside } from './world/water.ts'
import { landmarks } from './world/landmarks.ts'
import { plots, bikeStand, spawn, spawnYaw, cave, ruin } from './world/plan.ts'
import { ChapterOne, bedside, openingYaw, indoors } from './story/ChapterOne.ts'
import { TreasureHunt } from './story/TreasureHunt.ts'
import { fieldBook } from './ui/book.ts'
import { storyView } from './story/StoryView.ts'
import { storyHud } from './ui/story.ts'
import { Bicycle } from './vehicles/Bicycle.ts'
import { BikeView } from './vehicles/BikeView.ts'
import { initializeNavigation, bakeLanes } from './navigation/lanes.ts'
import { VillageLife, turn as turnTowards } from './life/VillageLife.ts'
import { villagerView } from './life/VillagerView.ts'
import { loadHome } from './world/regions/home.ts'
import { meera, residents } from './life/residents.ts'
import { createDialogue } from './ui/dialogue.ts'

async function start() {
  // Fixed startup milestones for DevTools and scripts/profile.mjs. Navigation to
  // entry includes module evaluation, including the shared terrain height field.
  const mark = (name: string) => performance.mark('kerala/' + name)
  mark('entry')
  const canvas = document.querySelector<HTMLCanvasElement>('#world')!
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.04
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene()
  const rig = new FollowCamera()
  let gardens: ReturnType<typeof tideGardens> | undefined
  let world = scene
  const draw = (quality: number) => present(quality, world, rig.dialogueFocus)
  const clock = { value: 0 }
  const dark = new Climate()
  dark.restore(22, 0, 'Clear')
  const storm = new Climate()
  storm.restore(21, 0, 'Rain')
  const sky = new Climate()
  const audio = new Soundscape()
  const focusLight = landscape(scene, clock)
  const present = presentation(renderer, scene, rig.camera, focusLight)
  const precipitation = weather(scene, clock)
  mark('resources')
  const [avatar, updateLamps, updatePlanting, grove, homeShell, gate] = await Promise.all([
    Avatar.load(),
    prepareLamps(scene),
    planting(scene, clock),
    groveModels(),
    loadHome(),
    loadGate(),
    environment(scene),
    prepareBranches().catch((e) => console.warn('Leaf fallback', e)),
    RAPIER.init().then(() => mark('rapier')),
    initializeNavigation().then(() => mark('recast')),
  ])
  mark('world')
  scene.add(avatar.root)
  const sim = new Simulation()
  avatar.ground = sim
  const animateBox = village(scene, sim, homeShell)
  waterside(scene, sim, clock)
  const updateSites = landmarks(scene, sim, clock, !!gate)
  const updateArt = landmarkArt(scene, sim)
  const updateTemple = templeArt(scene, gate)
  const updateTerrain = dressTerrain(scene, sim, clock, grove)
  const showErrands = errands(scene, sim)
  const showPostBox = marketPostBox(scene)
  const landing = camps(scene, sim)
  const caveView = underfall(scene, sim)
  const sites = storySites(scene, sim)
  const kingdom = kingdomSites(scene, sim)
  const room = study(scene, sim, loadGuest)
  sim.structures.build()
  sim.world.step()
  mark('navigation')
  const life = new VillageLife(sim, bakeLanes(sim, residents.length + 2))
  mark('residents')
  // Load nearby residents before displaying the world. The rest start after
  // first paint so parsing distant skins does not block the opening.
  type View = Awaited<ReturnType<typeof villagerView>>
  const villagers: (View | undefined)[] = Array(life.walkers.length)
  const distant: number[] = []
  const residentsInView = [avatar.root, room.guest]
  async function loadResident(i: number) {
    const walker = life.walkers[i]
    let view: View
    try {
      view = await villagerView(walker)
    } catch (error) {
      if (walker.person !== meera) throw error
      console.warn('Meera unavailable. Check the supplied GLB and skeleton.', error)
      return
    }
    walker.body.setEnabled(true)
    view.root.visible = false
    villagers[i] = view
    scene.add(view.root)
    residentsInView.push(view.root)
  }
  await Promise.all(
    life.walkers.map((w, i) => {
      if (w.person === meera) {
        // Stream the larger guest model after first paint. Never leave an
        // invisible collision body or conversation if loading fails.
        w.body.setEnabled(false)
        distant.unshift(i)
        return
      }
      if (
        i === 0 ||
        i === 8 ||
        w.person.name === 'Rajan' ||
        w.position.distanceToSquared(sim.feet) < 42 ** 2
      )
        return loadResident(i)
      distant.push(i)
    }),
  )
  mark('ui')
  const contact = contactShadows(scene, life.walkers.length + 2)
  const bike = new Bicycle(sim)
  const story = new ChapterOne(sim, bike, life)
  const route = new QuestRuntime(story, sim, bike, life)
  route.facePassage = () => {
    rig.yaw = 0
    rig.pitch = route.garden ? 0.2 : 0.43
  }
  route.cue = (ok) => audio.mechanism(ok)
  const hunt = new TreasureHunt(sim, bike)
  const recall = recollections(
    scene,
    sim,
    rig.camera,
    avatar.root,
    villagers[8]!.root,
    villagers[life.walkers.findIndex((w) => w.person.name === 'Rajan')]!.root,
  )
  const direct = storyView(rig.camera, avatar, animateBox)
  const model = new BikeView()
  scene.add(model.root)
  let fixedSun = false
  let preview = false
  function returnHome() {
    story.reset()
    story.journey = new Journey()
    route.start()
    sky.restore(8, 0, sky.mode)
    hunt.reset()
    updateSites(hunt)
    room.restore(bedside.x, bedside.z)
    sim.reset(bedside.x, bedside.z)
    rig.reset(openingYaw)
    sim.facing = -openingYaw
    for (let i = 0; i < 8; i++) sim.tick(0, 0, 0, false, false)
  }
  returnHome()
  // Development-only inspection points make landmark playtests repeatable.
  // Reset always restarts Chapter I inside the house.
  if (import.meta.env.DEV) {
    const cabinet = indoors(0, 0, -1.2)
    const views: Record<string, [number, number, number]> = {
      garden: [...spawn, spawnYaw],
      hills: [0, 29, 0.04],
      concept: [-41.1, 43.1, -2.075],
      lane: [-42.5, 41, -2.25],
      paddy: [-17.765, 48.5, 0],
      home: [plots[0].x, plots[0].z, -plots[0].yaw],
      elder: [-52, 60.8, 0.14],
      meeting: [-52, 60.8, 0.14],
      painting: [cabinet.x, cabinet.z, -plots[0].yaw],
      bike: [bikeStand[0] + 1.14, bikeStand[1] + 0.98, -0.75],
      coast: [-86, 19, -0.8],
      harbour: [-76, -26, 0.06],
      backwaters: [-63, -32, 1.17],
      canal: [-57, -68, 1.56],
      lighthouse: [-66, -53, -1.12],
      falls: [71, -103, 0],
      tea: [5, -104, 0],
      lookout: [0, 0, 0],
      market: [0, -19, 0.98],
      bridge: [0, -33, 1.13],
      temple: [0, -64, 0],
      chapter2: [0, -70.55, 0],
      seals: [cave[0], cave[1] - 13.4, 0],
      vault: [ruin[0], ruin[1] - 1.6, 0],
      forest: [51, -65, 0.18],
      chamber: [cave[0], cave[1] - 10, 0],
      fields: [29, 2, 0.98],
      pond: [-43, 1, 0],
      ruins: [ruin[0], ruin[1] + 8, 0],
    }
    const key = new URLSearchParams(location.search).get('start')
    if (key && Object.hasOwn(views, key)) {
      preview = true
      life.reset()
      bike.reset()
      story.journey = undefined
      route.start()
      fixedSun = new URLSearchParams(location.search).has('fixedSun')
      story.stage = key === 'meeting' ? 'elder' : key === 'painting' ? 'return' : 'free'
      if (['chapter2', 'seals', 'vault'].includes(key)) {
        story.chapter = 2
        story.stage = 'complete'
        hunt.start()
        if (key !== 'chapter2') {
          hunt.bag.add('leaf')
          hunt.bag.add('lamp')
          hunt.bag.add('mirror')
        }
        if (key === 'vault') {
          hunt.combine('lamp')
          hunt.illuminated = true
          hunt.bag.add('key')
        }
        rig.pitch = key === 'chapter2' ? 0.36 : 0.1
      }
      const [x, z, yaw] = views[key]
      sim.reset(x, z)
      rig.yaw = yaw
      if (key === 'temple' || key === 'falls' || key === 'tea') rig.pitch = -0.14
      if (key === 'lighthouse') rig.pitch = -0.26
      sim.facing = -yaw + (key === 'lane' ? Math.PI : 0)
      if (key === 'concept') {
        sky.restore(8 + 37 / 60, 0, 'Clear')
        rig.zoom = 4.05
        rig.pitch = 0.095
        sim.facing -= 0.42
      }
    }
  }
  const input = new Input(canvas, rig)
  let storage: Storage | undefined
  try {
    storage = window.localStorage
  } catch {
    /* Session only. */
  }
  const saves = new Saves(sim, bike, story, hunt, life, rig, sky, storage, preview, room)
  const unlock = () => audio.enable()
  window.addEventListener('pointerdown', unlock, { capture: true })
  window.addEventListener('keydown', unlock, { capture: true })
  let quality = 1.4
  let titleDrawn = false
  function resize() {
    titleDrawn = false
    renderer.setPixelRatio(
      preferences.resolution
        ? Math.min(2, devicePixelRatio * preferences.resolution)
        : touchDevice
          ? Math.min(quality, graphics(quality).resolution, 1.2)
          : Math.min(quality, devicePixelRatio * graphics(quality).resolution),
    )
    renderer.setSize(innerWidth, innerHeight)
    rig.camera.aspect = innerWidth / innerHeight
    rig.camera.updateProjectionMatrix()
    if (input.paused || input.reading) draw(quality)
  }
  window.addEventListener('resize', resize)
  resize()
  const previous = sim.feet.clone(),
    pos = previous.clone()
  let angle = sim.facing
  const hud = createHud(
    input,
    rig,
    () => {
      dialogue.close()
      life.reset()
      bike.reset()
      returnHome()
      saves.reset()
      previous.copy(sim.feet)
      angle = sim.facing
      rig.update(sim, previous, 1)
    },
    (value) => {
      palette.fidelity.value = quality = value
      void textureQuality(graphics(quality).textureSize)
      resize()
    },
  )
  const dialogue = createDialogue(input, life, bike, story, hunt)
  const talkPrompt = document.querySelector<HTMLButtonElement>('#talk')!
  const reachObject = () => avatar.inspect()
  const showStory = storyHud(story, input, rig.camera, hunt, reachObject, route)
  const updateBook = fieldBook(input, story, hunt, sim.feet, bike, reachObject)
  const pages = journeyPages(input, route, hunt, reachObject, (ok) => audio.mechanism(ok), dialogue.open)
  const showStudy = studyInteraction(input, route, room, reachObject)
  const updateSession = sessionMenu(input, story, hunt, saves, sky, audio, (record) => {
    dialogue.close()
    saves.restore(record, (state) => {
      updateSites(state)
      sites(story.journey, 0, true)
      kingdom(story.journey)
    })
    route.start()
    previous.copy(sim.feet)
    angle = sim.facing
    rig.update(sim, previous, 1, bike)
    input.storyScene(story.locked)
  })
  const mobile = mobileControls(input, rig, canvas, bike, route)
  for (let i = 0; i < 8; i++) sim.tick(0, 0, 0, false, false)
  rig.update(sim, sim.feet, 1)
  let then = performance.now(),
    accumulated = 0
  let fill = 0
  function lightScene(position: T.Vector3, dt: number, speaker?: T.Vector3) {
    const raining = story.journey?.scene === 4
    const below =
      story.journey &&
      (story.journey.scene === 5 || (route.underground && story.journey.scene === undefined))
    const center = raining ? rig.camera.position : position
    fill = T.MathUtils.damp(fill, speaker ? 1 : 0, 9, dt)
    focusLight(
      center,
      raining ? storm : below ? dark : sky,
      graphics(quality).shadows === 0,
      speaker,
      fill,
    )
    precipitation(center, raining ? storm : sky, quality)
  }
  function frame(now: number) {
    const dt = Math.max(0, Math.min(0.1, (now - then) / 1000))
    then = now
    if (input.paused || mobile.portrait()) return
    if (input.reading) {
      // Keep nearby speakers alive during story lines without ticking navigation,
      // quest timers or physics while the player reads.
      const partner = pages.partner
      if (partner && partner.position.distanceToSquared(sim.feet) < 9) {
        const dx = partner.position.x - sim.feet.x
        const dz = partner.position.z - sim.feet.z
        sim.facing = turnTowards(sim.facing, dx, dz, dt)
        partner.yaw = turnTowards(partner.yaw, -dx, -dz, dt)
        partner.speed = 0
        previous.copy(sim.feet)
        angle = sim.facing
        clock.value += dt
        const opacity = rig.update(sim, sim.feet, dt, bike, partner)
        avatar.update(sim.feet, sim.facing, 0, sim.grounded, dt, opacity, bike, pages.arjunSpeaking, 0)
        villagers[partner.index]?.render(sim.feet, 1, clock.value, dt, !pages.arjunSpeaking)
        lightScene(sim.feet, dt, partner.position)
        contact(residentsInView, sim.grounded)
        draw(quality)
      }
      saves.autosave()
      return
    }
    // The title is a still bedroom view. Waiting here costs no world ticks
    // and cannot move villagers or run the morning clock ahead.
    if (story.stage === 'wake' && titleDrawn) return
    titleDrawn = story.stage === 'wake'
    if (!titleDrawn) {
      clock.value += dt
      accumulated += dt
    } else accumulated = 0
    rig.orbit(
      input.axis('ArrowRight', 'ArrowLeft') * 650 * dt,
      input.axis('ArrowDown', 'ArrowUp') * 420 * dt,
    )
    while (accumulated >= step) {
      previous.copy(sim.feet)
      angle = sim.facing
      if (life.speaker || story.locked) sim.hold()
      else
        bike.tick(
          input.axis('KeyD', 'KeyA'),
          input.axis('KeyW', 'KeyS'),
          rig.yaw,
          input.touch.run || input.held.has('ShiftLeft') || input.held.has('ShiftRight'),
          input.consumeJump() ||
            (bike.mode !== 'parked' && (input.touch.brake || input.held.has('Space'))),
          input.consumeInteract(),
        )
      life.tick(bike)
      story.tick(step)
      route.tick(step)
      room.tick(step)
      sites(story.journey, step)
      if (story.chapter === 2 && !hunt.started) hunt.start()
      if (!(import.meta.env.DEV && preview && fixedSun))
        sky.tick(step, hunt.started && !hunt.solvedLotus)
      hunt.tick(step)
      updateSites(hunt)
      if (sim.recovered) {
        input.clear()
        previous.copy(sim.feet)
        rig.update(sim, previous, 1)
      }
      accumulated -= step
    }
    const alpha = accumulated / step
    const lastX = pos.x,
      lastZ = pos.z
    const inGarden = route.garden && !!story.journey && story.journey.scene === undefined
    if (inGarden) gardens ??= tideGardens(sim)
    const nextWorld = inGarden ? gardens!.scene : scene
    const changedWorld = world !== nextWorld
    if (changedWorld) {
      world = nextWorld
      world.add(avatar.root)
      previous.copy(sim.feet)
      angle = sim.facing
      rig.update(sim, sim.feet, 1)
    }
    pos.lerpVectors(previous, sim.feet, alpha)
    const distance = changedWorld ? 0 : Math.hypot(pos.x - lastX, pos.z - lastZ)
    const opacity = rig.update(sim, pos, dt, bike, life.speaker)
    const turn = sim.facing - angle
    const facing = angle + Math.atan2(Math.sin(turn), Math.cos(turn)) * alpha
    avatar.update(pos, facing, sim.speed, sim.grounded, dt, opacity, bike, !!life.speaker, distance)
    direct(story)
    if (inGarden) {
      gardens!.update(clock.value, story.journey!, pos, graphics(quality).shadows, quality)
    } else {
      showErrands(story.journey)
      showPostBox(pos)
      updateArt(pos, clock.value)
      updateTemple(pos)
      recall(story.journey, landing(story.journey))
      kingdom(story.journey)
      model.update(bike, pos, facing)
      villagers.forEach((v, i) =>
        v?.render(pos, alpha, clock.value, dt, life.speaker === life.walkers[i]),
      )
      caveView(route, rig.camera)
      lightScene(pos, dt, life.speaker?.position)
      updateTerrain(pos, graphics(quality).vegetation)
      updateLamps(pos)
      contact(residentsInView, sim.grounded)
      updatePlanting(pos, rig.camera)
    }
    if (!titleDrawn) audio.tick(dt, sky, sim, bike, story, hunt, avatar.footstep)
    updateSession()
    saves.autosave()
    hud(pos, rig.yaw, sim.recoveryTime, bike, life.walkers)
    if (story.journey) talkPrompt.hidden = true
    else dialogue.update()
    showStory(pos)
    mobile.update()
    if (!showStudy()) {
      if (story.stage === 'journey') pages.update()
      else updateBook()
    }
    draw(quality)
  }
  mark('draw')
  frame(then)
  document.querySelector('#loading')!.setAttribute('hidden', '')
  mark('ready')
  renderer.setAnimationLoop(frame)
  async function streamResidents() {
    while (distant.length) {
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
      await Promise.all(distant.splice(0, 3).map(loadResident))
    }
  }
  void streamResidents().catch((error) => console.warn('Resident streaming failed', error))
}

start().catch((error) => {
  console.error(error)
  document.querySelector('#loading p')!.textContent =
    'Could not load the game. Check WebGL 2 support and reload. ' + String(error)
})
