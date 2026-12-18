import { MathUtils, Quaternion, Vector3, type PerspectiveCamera } from 'three'
import { home } from '../world/regions/west.ts'
import type { Avatar } from '../player/Avatar.ts'
import { indoors, openingYaw, type ChapterOne } from './ChapterOne.ts'

const smooth = MathUtils.smoothstep
export function storyView(
  camera: PerspectiveCamera,
  avatar: Avatar,
  animate: (slide: number, lid: number, rise: number) => void,
) {
  const normalEye = new Vector3(),
    normalRotation = new Quaternion()
  const bed = indoors(-3.16, 0.94, -1.4)
  const edge = indoors(-2.44, 0.87, -1.36)
  const center = indoors(0, 1.59, -2.66)
  const introEye = indoors(0.28, 2.32, 1.46)
  const introFocus = indoors(-2.65, 1.26, -0.26)
  const eye = new Vector3()
  let lastSlide = -1,
    lastLid = -1,
    lastRise = -1
  return (story: ChapterOne) => {
    if (story.slide !== lastSlide || story.lid !== lastLid || story.rise !== lastRise) {
      lastSlide = story.slide
      lastLid = story.lid
      lastRise = story.rise
      animate(lastSlide, lastLid, lastRise)
    }
    if (story.intro) {
      const t = story.rise
      const turn = smooth(t, 0.25, 0.71),
        stand = smooth(t, 0.65, 0.98),
        blend = smooth(t, 0.53, 1)
      const root = avatar.root
      eye.lerpVectors(bed, edge, turn).lerp(indoors(-1.72, 0.89, -1.37), stand)
      root.position.set(eye.x, eye.y - 0.89, eye.z)
      root.rotation.y =
        home.yaw - Math.PI + (turn * Math.PI) / 2 - stand * (openingYaw + home.yaw - Math.PI / 2)
      avatar.wake(t)
      normalEye.copy(camera.position)
      normalRotation.copy(camera.quaternion)
      camera.position.copy(introEye)
      camera.lookAt(introFocus)
      camera.position.lerp(normalEye, blend)
      camera.quaternion.slerp(normalRotation, blend)
    } else if (story.inspecting) {
      avatar.root.visible = false
      const close = story.slide
      camera.position.copy(indoors(0.17 * close, 1.69 + 0.29 * close, -0.6 - 0.62 * close))
      camera.lookAt(center)
    }
  }
}
