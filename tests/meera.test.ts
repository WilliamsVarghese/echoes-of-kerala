import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Vector3, SkinnedMesh, Box3 } from 'three'
import { actorLoader } from './actorLoader.ts'
import { meeraView } from '../src/life/MeeraView.ts'
import { meera, residents, villageResidents } from '../src/life/residents.ts'
import type { Walker } from '../src/life/VillageLife.ts'
import { meeraConversation } from '../src/story/meera.ts'
import { Journey } from '../src/story/Journey.ts'

test('Meera uses the supplied skin and materials, lowers both arms and gestures without changing her skeleton', async () => {
  const file = await readFile('public/assets/characters/Meera.glb')
  const glb = await actorLoader().parseAsync(Uint8Array.from(file).buffer, '')
  assert.ok(file.length < 3.5 * 1024 ** 2)
  assert.match(glb.asset.extras.source, /395fb6a55e134a1badf62abb7daa5753/)
  assert.match(glb.asset.extras.license, /CC-BY-4.0/)
  assert.equal(glb.animations.length, 0)
  assert.equal(glb.parser.json.skins[0].joints.length, 74)
  const walker = {
    position: new Vector3(),
    previous: new Vector3(),
    person: meera,
    stride: 0,
    yaw: 0,
    speed: 0,
  } as Walker
  const { root, render } = meeraView(walker, glb.scene)
  const eye = new Vector3(1, 1, 2)
  render(eye, 1, 0, 1, false)
  root.updateMatrixWorld(true)
  const get = (name: string) => root.getObjectByName(name)!.getWorldPosition(new Vector3())
  const box = new Box3().setFromObject(root, true)
  assert.ok(box.max.y > 1.6 && box.max.y < 1.7)
  assert.ok(Math.abs(box.min.y) < 0.018)
  const hand = get('RightHand_043'),
    foot = get('LeftFoot_065')
  assert.ok(hand.y < 1.04 && get('LeftHand_017').y < 1.04)
  let count = 0
  root.traverse((part) => {
    if (!(part instanceof SkinnedMesh)) return
    count++
    if (part.material.name === 'AvatarHead') {
      assert.ok(part.material.map && part.material.normalMap)
      assert.ok(part.geometry.attributes.uv1)
    }
  })
  assert.equal(count, 10)
  walker.speed = meera.pace
  walker.stride = 1.17
  render(eye, 1, 1, 1, false)
  assert.ok(foot.distanceTo(get('LeftFoot_065')) > 0.16)
  render(eye, 1, 2, 1, true)
  assert.ok(get('RightHand_043').y > hand.y + 0.13)
  render(eye, 1, 3, 1, false)
  assert.ok(get('RightHand_043').toArray().every(Number.isFinite))
  render(new Vector3(0, 0, 80), 1, 3, 1, false)
  assert.equal(root.visible, false)
})
test('Meera is appended after existing save flags and optional dialogue never changes chapter progress', () => {
  assert.deepEqual(residents.slice(0, -1), villageResidents)
  assert.equal(residents.at(-1), meera)
  const q = new Journey(),
    before = q.checkpoint()
  assert.match(meeraConversation(q, false).greeting, /Have we met/)
  assert.doesNotMatch(meeraConversation(q, true).greeting, /Have we met/)
  assert.doesNotMatch(meeraConversation(q, true).topics[1][0], /courtyard/)
  assert.deepEqual(q.checkpoint(), before)
  q.language = 1
  assert.match(meeraConversation(q, false).greeting, /മീര/)
})
