import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { Box3, InstancedMesh, MeshStandardMaterial, Vector3 } from 'three'
import { actorLoader } from './actorLoader.ts'
import { gatePillars, gateReliefs } from '../src/world/regions/templeArt.ts'
import { importedView } from '../src/life/MeeraView.ts'
import { residents } from '../src/life/residents.ts'
import type { Walker } from '../src/life/VillageLife.ts'
import { modelCredits } from '../src/ui/credits.ts'
import { temple } from '../src/world/plan.ts'
function load(bytes: Buffer) {
  return actorLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
}
test('the four instanced pillars and carved panels use the gate dimensions without intersecting the wall', async () => {
  const columns = gatePillars((await load(readFileSync('public/assets/props/lotus-pillar.glb'))).scene)
  assert.equal(columns.children.length, 2)
  for (const part of columns.children) {
    assert.ok(part instanceof InstancedMesh)
    assert.equal(part.count, 4)
    assert.ok(part.geometry.attributes.finishUV)
  }
  const bounds = new Box3().setFromObject(columns)
  assert.ok(Math.abs(bounds.max.y - bounds.min.y - 3.78) < 0.01)
  const wall = gateReliefs((await load(readFileSync('public/assets/props/lotus-relief.glb'))).scene)
  assert.equal(wall.count, 4)
  assert.ok(
    wall.material instanceof MeshStandardMaterial &&
      wall.material.map &&
      wall.material.normalMap &&
      wall.material.roughnessMap,
  )
  const relief = new Box3().setFromObject(wall)
  assert.ok(relief.min.z > temple[1] + 20 + 0.255 && relief.max.z < temple[1] + 20 + 0.45)
})
const privatePath = 'src/life/suma.local.js'
for (const name of ['Madhavan', 'Suma']) {
  const elder = name === 'Madhavan'
  test(
    name + ' stands, walks, gestures and culls on the existing village route',
    { skip: !elder && !existsSync(privatePath) },
    async () => {
      const bytes = elder
        ? readFileSync('public/assets/characters/Elder.glb')
        : Buffer.from(readFileSync(privatePath, 'utf8').match(/atob\('([^']+)'\)/)![1], 'base64')
      const asset = await load(bytes)
      const credit = modelCredits.find((c) => c.role.startsWith(name))!
      assert.equal(asset.asset.extras.source, 'https://sketchfab.com/3d-models/' + credit.model)
      assert.ok(asset.asset.extras.license.startsWith(credit.license ?? 'CC-BY-4.0'))
      assert.ok(asset.parser.json.extensionsRequired.includes('EXT_meshopt_compression'))
      const person = residents.find((p) => p.name === name)!
      const walker = {
        person,
        previous: new Vector3(),
        position: new Vector3(),
        yaw: 0,
        stride: 0,
        speed: 0,
      } as Walker
      const { root, render } = importedView(walker, asset.scene, elder ? 1.72 / 1.845 : 1.63 / 3.221)
      const pose = (talk = false) => {
        render(new Vector3(0, 1, 2), 1, 0.43, 1, talk)
        root.updateMatrixWorld(true)
      }
      pose()
      const bounds = new Box3().setFromObject(root, true)
      assert.ok(
        Math.abs(bounds.min.y) < 0.04 &&
          bounds.max.y > 1.58 &&
          bounds.max.y < 1.8 &&
          bounds.max.x < 0.52,
        JSON.stringify(bounds),
      )
      const hand = root.getObjectByProperty(
        'name',
        asset.parser.json.nodes.find((n: { name: string }) => /^RightHand(_\d+)?$/.test(n.name)).name,
      )!
      const leg = root.getObjectByProperty(
        'name',
        asset.parser.json.nodes.find((n: { name: string }) => /^RightFoot(_\d+)?$/.test(n.name)).name,
      )!
      const a = hand.getWorldPosition(new Vector3()),
        b = leg.getWorldPosition(new Vector3())
      walker.speed = person.pace
      walker.stride = 1.18
      pose()
      assert.ok(leg.getWorldPosition(new Vector3()).distanceTo(b) > 0.1)
      pose(true)
      assert.ok(hand.getWorldPosition(new Vector3()).distanceTo(a) > 0.12)
      render(new Vector3(55, 0, 0), 1, 0, 1, false)
      assert.equal(root.visible, false)
    },
  )
}
