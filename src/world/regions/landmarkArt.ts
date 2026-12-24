import {
  BufferAttribute,
  MathUtils,
  MeshStandardMaterial,
  InstancedMesh,
  Mesh,
  Object3D,
  type Scene,
  type Vector3,
} from 'three'
import { modelLoader } from '../../assets/models.ts'
import type { Simulation } from '../../physics/Simulation.ts'
import { Build, stone } from '../build.ts'
import { cave, waterLevel } from '../plan.ts'
import { height, randomSource } from '../terrain.ts'
import { hull } from './boats.ts'
import { ridge } from './uplandsPlan.ts'

export const moorings = [
  [-76, -38, 1.47],
  [-46, -38, 1.28],
  [-49, -79, 0.03],
] as const

// The importer combines each static asset in metres, but Meshopt may leave
// a decode transform on the mesh. Bake it before instancing or positioning.
export function landmarkMesh(source: Object3D) {
  source.updateMatrixWorld(true)
  const part = source.getObjectByProperty('isMesh', true)
  if (!(part instanceof Mesh)) throw Error('Missing landmark mesh')
  const mesh = new Mesh(part.geometry.applyMatrix4(part.matrixWorld), part.material)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

function stream(name: string, mount: (mesh: Mesh) => Object3D) {
  let started = false
  let object: Object3D | undefined
  return (near: boolean) => {
    if (object) object.visible = near
    if (!near || started) return
    started = true
    void modelLoader()
      .loadAsync('/assets/props/' + name + '.glb')
      .then(({ scene }) => {
        object = mount(landmarkMesh(scene))
      })
      .catch((error) => console.warn('Could not load ' + name + ', keeping the local scenery', error))
  }
}

export function landmarkArt(scene: Scene, sim: Simulation) {
  // Static physics and camera bounds exist before navigation is baked.
  // Decorative rocking never moves the dock or Ravi's story canoe.
  const fallback = moorings.map(([x, z, yaw]) => {
    const b = new Build(scene, sim, 'Moored rowboat', x, z, yaw, waterLevel)
    hull(b, 6, 1.8, 0x542e19, false)
    b.collider(0, 0.12, 0, 1.58, 0.72, 3.6)
    for (const end of [-2.15, 2.15]) b.collider(0, 0.3, end, 0.84, 0.69, 1.02)
    return b.finish()
  })
  let fleet: InstancedMesh | undefined
  const pivot = new Object3D()
  const boats = stream('boat', (mesh) => {
    fleet = new InstancedMesh(mesh.geometry, mesh.material, moorings.length)
    fleet.name = 'Backwater rowboats'
    fleet.castShadow = fleet.receiveShadow = true
    fleet.visible = false
    scene.add(fleet)
    for (const item of fallback) item.visible = false
    return fleet
  })

  const [cx, cz] = cave
  const shell = scene.getObjectByName('Stone Hollow')!
  const mountain = stream('cave', (mesh) => {
    mesh.position.set(cx, height(cx, cz + 1), cz)
    mesh.name = 'Stone Hollow mountain'
    scene.add(mesh)
    shell.visible = false
    return mesh
  })

  // The exposed masonry faces the Chapter V–VI trail. Seat it in a stone
  // terrace on the uphill side, outside the falls basin and the tea rows.
  const [rx, rz] = ridge
  const base = height(rx, rz + 2) - 0.5
  const site = new Build(scene, sim, 'Ridge terrace', rx, rz, 0, base)
  site.collider(0, 2, -1.12, 16.6, 5.1, 2.72, -0.14)
  site.collider(0.36, 1.48, 0.73, 2.65, 3.05, 2.62)
  // A few collapsed courses close the doorway. The cut ends are now
  // buried in the actual terrain, so they need no piles of cover rocks.
  const rand = randomSource(328)
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 4 - j; i++) {
      site.box(
        stone,
        (i - 1.5 + j * 0.5) * 0.57 + 0.15,
        0.53 + j * 0.32,
        2.37 - j * 0.44,
        0.56 + rand() * 0.23,
        0.39,
        0.76,
        false,
        rand() - 0.5,
      )
    }
  }
  const terrace = site.finish()
  // Cover the collision wall even while the scan is offline.
  const backing = new Build(scene, sim, 'Ridge masonry', rx, rz, 0, base)
  for (let i = -5; i <= 5; i++) {
    const h = 2.9 + rand() * 1.5
    backing.box(stone, i * 1.44, h / 2, -1.12 + i * 0.2, 1.48, h, 2.4, false, -0.14)
  }
  const wall = backing.finish()
  const ruins = stream('ridge', (mesh) => {
    weatherShrine(mesh, base)
    mesh.name = 'Upper Falls ridge ruins'
    mesh.position.set(rx, base, rz)
    scene.add(mesh)
    wall.visible = false
    return mesh
  })
  return (p: Vector3, time: number) => {
    const river = moorings.some(([x, z]) => (p.x - x) ** 2 + (p.z - z) ** 2 < 87 ** 2)
    boats(river)
    if (fleet && river) {
      moorings.forEach(([x, z, yaw], i) => {
        const phase = time * 1.24 + i * 2.32
        pivot.position.set(x, waterLevel + 0.045 + 0.026 * Math.sin(phase), z)
        pivot.rotation.set(0.009 * Math.sin(phase * 0.8), yaw, 0.02 * Math.cos(phase), 'YXZ')
        pivot.updateMatrix()
        fleet!.setMatrixAt(i, pivot.matrix)
      })
      fleet.instanceMatrix.needsUpdate = true
    }
    const near = (p.x - cx) ** 2 + (p.z - cz + 8) ** 2 < 105 ** 2
    mountain(near)
    const above = (p.x - rx) ** 2 + (p.z - rz) ** 2 < 97 ** 2
    terrace.visible = above
    ruins(above)
  }
}

// Tint the original scan once along the soil contact line and exposed
// upper stones. Vertex colour keeps the original carvings and UVs intact.
function weatherShrine(mesh: Mesh, base: number) {
  if (!(mesh.material instanceof MeshStandardMaterial)) return
  const p = mesh.geometry.attributes.position
  const color = new BufferAttribute(new Uint8Array(p.count * 3), 3, true)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const gap = base + y - height(ridge[0] + x, ridge[1] + z)
    const grain = 0.22 * Math.sin(4 * x + 2 * z) + 0.12 * Math.cos(7 * y - 6 * x)
    const soil = 1 - MathUtils.smoothstep(gap + grain, 0, 1.15)
    const cap = MathUtils.smoothstep(y + grain, 3.05, 4.65)
    const moss = Math.max(soil, cap) * (0.85 + 0.15 * Math.sin(x * 3 + y))
    color.setXYZ(i, 1 - 0.76 * moss, 1 - 0.57 * moss, 1 - 0.87 * moss)
  }
  mesh.geometry.setAttribute('color', color)
  mesh.material.vertexColors = true
  mesh.material.roughness = 0.92
}
