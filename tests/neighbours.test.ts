import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Bone, Box3, Vector3, Raycaster, MeshStandardMaterial, SkinnedMesh } from 'three'
import { actorLoader, houseShell } from './actorLoader.ts'
import { paintHome } from '../src/render/villageColours.ts'
import { neighbourView } from '../src/life/VillagerView.ts'
import { residents } from '../src/life/residents.ts'
import type { Walker } from '../src/life/VillageLife.ts'

test('the fitted house has an open doorway, covered veranda and intact exterior walls', async () => {
  const mesh = await houseShell()
  assert.ok(mesh.material instanceof MeshStandardMaterial && mesh.material.map)
  const original = mesh.material
  paintHome(mesh)
  assert.equal(mesh.material.customProgramCacheKey(), 'village-limewash')
  assert.equal(mesh.material.map, original.map)
  const hits = (x: number, y: number, z: number, dx: number, dz: number, max: number) =>
    new Raycaster(new Vector3(x, y, z), new Vector3(dx, 0, dz), 0, max).intersectObject(mesh)
  for (const x of [-0.76, 0, 0.76])
    for (const y of [0.12, 0.85, 1.8, 2.18]) assert.equal(hits(x, y, 6, 0, -1, 8).length, 0)
  for (const side of [-1, 1]) {
    assert.ok(hits(0, 1.3, -1.5, side, 0, 5).length)
    assert.ok(hits(side * 2.4, 1.36, 6, 0, -1, 3).length)
  }
  assert.ok(hits(0, 1.5, 0, 0, -1, 4).length)
  assert.ok(
    new Raycaster(new Vector3(0, 1, 4.3), new Vector3(0, 1, 0), 0, 4).intersectObject(mesh).length,
  )
})
test('independent imported villagers stand on the lane, walk, gesture and cull', async () => {
  for (const [file, names] of [
    ['Neighbours', ['Leela', 'Fathima']],
    ['Dhoti', ['Nikhil']],
  ] as const) {
    const bytes = await readFile('public/assets/characters/' + file + '.glb')
    const asset = await actorLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
    assert.equal(asset.parser.json.skins.length, names.length)
    assert.match(asset.asset.extras.license, /CC-BY-4.0/)
    assert.ok(asset.parser.json.extensionsRequired.includes('EXT_meshopt_compression'))
    for (const name of names) {
      const person = residents.find((p) => p.name === name)!
      const w = {
        person,
        index: residents.indexOf(person),
        previous: new Vector3(),
        position: new Vector3(),
        stride: 0,
        speed: 0,
        yaw: 0,
      } as Walker
      const { root, render } = neighbourView(w, asset.scene)
      const eye = new Vector3(1, 1, 2)
      const pose = (t: number, talk = false) => {
        render(eye, 1, t, 1, talk)
        root.updateMatrixWorld(true)
      }
      pose(0)
      const box = new Box3().setFromObject(root, true)
      assert.ok(Math.abs(box.min.y) < 0.012 && box.max.y > 1.58 && box.max.y < 1.8, name)
      assert.ok(Math.max(Math.abs(box.min.x), Math.abs(box.max.x)) < 0.5)
      assert.equal(!!root.getObjectByName('Basket'), name !== 'Fathima')
      const bones = new Map<string, Bone>()
      const dyes = new Set<string>()
      root.traverse((part) => {
        if (part instanceof Bone)
          bones.set(part.name.replace(/^mixamorig/, '').replace(/_\d+$/, ''), part)
        if (!(part instanceof SkinnedMesh)) return
        const key = part.material.customProgramCacheKey()
        if (key.startsWith('village-')) dyes.add(key)
        const source = asset.scene.getObjectByName(part.name)
        assert.ok(source instanceof SkinnedMesh)
        assert.equal(part.material.map, source.material.map)
        if (['Head', 'Arms', 'Eyes', 'Material.005', 'Material.004'].includes(part.material.name))
          assert.equal(part.material, source.material)
        if (part.material.name === 'Material.001') {
          assert.equal(part.material.color.getHex(), 0xffefcf)
          const wrap = new Box3().setFromObject(part, true)
          assert.ok(wrap.max.y < 1.05 && wrap.min.y < 0.12 && wrap.max.z - wrap.min.z < 0.5)
        }
      })
      const expected = { Leela: ['plum', 'saffron'], Nikhil: ['teal'], Fathima: ['rose'] }
      assert.deepEqual(
        [...dyes].sort(),
        expected[name].map((dye) => 'village-' + dye),
      )
      const at = (part: string) => bones.get(part)!.getWorldPosition(new Vector3())
      const foot = at('LeftFoot'),
        hand = at('RightHand')
      w.speed = person.pace
      w.stride = 1.25
      pose(1)
      assert.ok(foot.distanceTo(at('LeftFoot')) > 0.12)
      pose(2, true)
      assert.ok(at('RightHand').y > hand.y + 0.12)
      render(new Vector3(80, 0, 0), 1, 3, 1, false)
      assert.equal(root.visible, false)
    }
  }
})
