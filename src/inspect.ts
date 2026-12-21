// Development-only page. No game session, world, storage or input bindings.
import '@fontsource/cinzel/500.css'
import '@fontsource/dm-sans/400.css'
import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { modelLoader } from './assets/models.ts'
import { Avatar } from './player/Avatar.ts'

const canvas = document.querySelector('canvas')!
const status = document.querySelector('output')!
const pose = document.querySelector<HTMLSelectElement>('#pose')!
const surface = document.querySelector<HTMLSelectElement>('#surface')!
const frame = document.querySelector<HTMLButtonElement>('#frame')!
const video = document.querySelector('video')!
const file = document.querySelector('input')!
const reference = document.getElementById('reference')!
const remove = document.getElementById('remove')!
const time = document.getElementById('time')!
const views = document.querySelectorAll<HTMLButtonElement>('[data-angle]')
const wrap = T.MathUtils.euclideanModulo

async function inspect() {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(2, devicePixelRatio))
  renderer.outputColorSpace = T.SRGBColorSpace
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.04
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene()
  const sun = new T.DirectionalLight(0xfff2df, 2.25)
  sun.position.set(2, 3, -4)
  sun.target.position.y = 1
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -1, right: 1, top: 1, bottom: -1, near: 2, far: 9 })
  sun.shadow.mapSize.setScalar(1024)
  sun.shadow.normalBias = 0.001
  sun.shadow.bias = -0.00015
  scene.add(sun, sun.target, new T.HemisphereLight(0xf2f7ff, 0xeadac7, 1.65))
  const asset = await modelLoader().loadAsync('/assets/characters/arjun.glb')
  const avatar = new Avatar(asset)
  scene.add(avatar.root)
  const head = avatar.root.getObjectByName('head')!
  const camera = new T.PerspectiveCamera(28, 1, 0.008, 20)
  const orbit = new OrbitControls(camera, canvas)
  orbit.minDistance = 0.24
  orbit.maxDistance = 9
  const materials = [
    null,
    new T.MeshStandardMaterial({ color: 0xa9a69e, roughness: 0.76 }),
    new T.MeshNormalMaterial(),
    new T.MeshBasicMaterial({ color: 0xe1dab8, wireframe: true }),
  ]
  let close = true
  const center = new T.Vector3()
  function focus() {
    if (close) head.localToWorld(center.set(0, 0.123, 0))
    else center.set(0, 0.885, 0)
  }
  function view(deg: number) {
    focus()
    const a = T.MathUtils.degToRad(deg)
    const d = (close ? 0.84 : 4.35) / Math.min(1, camera.aspect)
    orbit.target.copy(center)
    camera.position.set(-Math.sin(a) * d, 0, -Math.cos(a) * d).add(center)
    orbit.update()
  }
  function angle() {
    return wrap(T.MathUtils.radToDeg(orbit.getAzimuthalAngle()) + 180, 360)
  }
  for (const button of views) button.onclick = () => view(Number(button.dataset.angle))
  frame.onclick = () => {
    close = !close
    frame.textContent = close ? 'Full body' : 'Face'
    view(angle())
  }
  surface.onchange = () => {
    scene.overrideMaterial = materials[surface.selectedIndex]
    dirty = true
  }

  // In the supplied 120-frame turntable the head is turned about 24 degrees
  // relative to the torso. Track the centre of the hair as the subject orbits.
  // Video is displayed in its own panel, never sampled by a Three.js material.
  let source = '',
    lastFrame = -1
  function clearVideo() {
    reference.hidden = remove.hidden = true
    video.removeAttribute('src')
    if (source) URL.revokeObjectURL(source)
    source = ''
    file.value = ''
    lastFrame = -1
  }
  remove.onclick = clearVideo
  file.onchange = () => {
    const clip = file.files?.[0]
    if (!clip) return
    clearVideo()
    source = URL.createObjectURL(clip)
    video.src = source
  }
  video.onloadedmetadata = () => {
    if (Math.abs(video.duration - 4) > 0.05 || video.videoWidth !== 1080 || video.videoHeight !== 1080) {
      clearVideo()
      status.value = 'Choose the 4-second, 1080 × 1080 Tripo showcase.'
      return
    }
    reference.hidden = remove.hidden = false
    dirty = true
  }
  video.onerror = () => {
    clearVideo()
    status.value = 'Could not read the MP4.'
  }
  function sync(degrees: number) {
    if (reference.hidden) return
    const index = wrap(Math.round(degrees / 3) - (close ? 8 : 0), 120)
    if (index !== lastFrame) {
      video.currentTime = (index + 0.5) / 30
      time.textContent = (index / 30).toFixed(2) + ' s'
      lastFrame = index
    }
    const a = (index * Math.PI) / 60
    const x = close ? -10 * Math.cos(a) - 69 * Math.sin(a) : 0
    const y = close ? 169 - 19 * Math.cos(a) + 60 - 540 : 0
    const { clientWidth: w, clientHeight: h } = video
    const scale = Math.min(w, h) / 1080
    const zoom = close ? Math.min(w / 168, h / 185) / scale : 1
    const dx = -w / 2 - x * scale
    const dy = -h / 2 - y * scale
    video.style.transform = `translate(${w / 2}px,${h / 2}px) scale(${zoom}) translate(${dx}px,${dy}px)`
  }
  function resize() {
    camera.aspect = canvas.clientWidth / canvas.clientHeight
    camera.updateProjectionMatrix()
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
    view(angle())
    dirty = true
  }
  let dirty = true
  orbit.addEventListener('change', () => {
    dirty = true
  })
  new ResizeObserver(resize).observe(canvas)
  resize()
  view(0)
  const origin = new T.Vector3(),
    previous = new T.Vector3()
  const cycle = { blend: 1, pitch: 0, lean: 0, steer: 0, speed: 5, crank: 0, side: 1 }
  let last = performance.now()
  pose.onchange = () => {
    if (pose.value === 'Still') {
      // Restore the neutral stance without changing the source asset.
      avatar.root.traverse((obj) => {
        if (obj instanceof T.SkinnedMesh) obj.pose()
      })
      avatar.restHead()
      view(angle())
    }
    dirty = true
  }
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (pose.value !== 'Still') {
      previous.copy(center)
      cycle.crank += dt * 5
      const speed = pose.value === 'Run' ? 5.9 : pose.value === 'Walk' ? 2.85 : 0
      avatar.update(
        origin,
        0,
        speed,
        pose.value !== 'Jump',
        dt,
        1,
        pose.value === 'Cycle' ? cycle : undefined,
      )
      focus()
      previous.subVectors(center, previous)
      camera.position.add(previous)
      orbit.target.add(previous)
      dirty = true
    }
    if (!dirty) return
    const degrees = Math.round(angle()) % 360
    for (const button of views)
      button.setAttribute('aria-pressed', String(degrees === Number(button.dataset.angle)))
    status.value =
      degrees +
      '°  ·  ' +
      orbit.getDistance().toFixed(2) +
      ' m' +
      (reference.hidden ? '' : '  ·  Approximate angle match')
    sync(degrees)
    renderer.render(scene, camera)
    dirty = false
  })
}
inspect().catch((error) => {
  status.value = 'Could not inspect Arjun. ' + error.message
  console.error(error)
})
