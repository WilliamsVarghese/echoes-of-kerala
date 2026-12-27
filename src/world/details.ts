import { buttress, hibiscus, litter } from './verge.ts'
import { paved } from './surfaces.ts'
import { palette, surfaceShader } from '../render/palette.ts'
import { paddyBed } from './paddy.ts'
import type { Grove } from '../assets/grove.ts'
import { plantMaterial, tuft } from './botany.ts'
import { fineGrass } from './meadow.ts'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { branchCards } from './branches.ts'
import { contact } from '../render/occlusion.ts'
import { home } from './regions/west.ts'
import { teaLine, teaRow } from './regions/uplandsPlan.ts'
import { treeCrown, canopyMaterial, barkMaterial } from './canopy.ts'
import * as T from 'three'
import { PlanGrid } from '../spatial/PlanGrid.ts'
import RAPIER from '@dimforge/rapier3d-compat'
import type { Simulation } from '../physics/Simulation.ts'
import { edge, northEdge, height, trail, width, randomSource } from './terrain.ts'
import { bamboo, banana, flower, palm } from './foliage.ts'
import {
  cave,
  studySite,
  fields,
  roadMargin,
  reserved,
  channel,
  riverRadius,
  waterLevel,
} from './plan.ts'
import { inletX } from './regions/west.ts'

type Instance = [x: number, z: number, scale: number, color: number, yaw: number]
const white = 0xffffff
const color = new T.Color()
const pivot = new T.Object3D()
function batch(
  scene: T.Scene,
  g: T.BufferGeometry,
  material: T.Material | T.Material[],
  list: Instance[],
  shadow = false,
) {
  const mesh = new T.InstancedMesh(g, material, list.length)
  list.forEach(([x, z, scale, tint, yaw], i) => {
    pivot.position.set(x, height(x, z), z)
    pivot.rotation.y = yaw
    pivot.scale.setScalar(scale)
    pivot.updateMatrix()
    mesh.setMatrixAt(i, pivot.matrix)
    mesh.setColorAt(i, color.setHex(tint))
  })
  mesh.receiveShadow = true
  mesh.castShadow = shadow
  mesh.computeBoundingSphere()
  scene.add(mesh)
  return mesh
}

function leaves(time: T.IUniform<number>) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  mat.customProgramCacheKey = () => 'leaves'
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = time
    shader.vertexShader =
      'uniform float breeze;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float wave=sin(breeze*1.82+instanceMatrix[3].x*.73+instanceMatrix[3].z*.44);
      transformed.x+=wave*max(0.,position.y)*.024;
      transformed.z+=wave*wave*max(0.,position.y)*.011;
    `,
      )
  }
  return mat
}

export function dressTerrain(scene: T.Scene, sim: Simulation, time: T.IUniform<number>, models?: Grove) {
  const rng = randomSource(761)
  const sample = () => (rng() - 0.5) * (edge * 2 - 6)
  const spin = () => rng() * Math.PI * 2
  const pick = (colors: number[]) => colors[Math.floor(rng() * colors.length)]
  const original = (x: number, z: number) => roadMargin(x, z, false)
  // Mask the expanded rock after sampling so the random sequence for
  // trees elsewhere, including the sightline to the shrine, stays intact.
  const clearedSite = (x: number, z: number, pad: number) =>
    (x > cave[0] - 10.5 - pad &&
      x < cave[0] + (z < -87 ? 10 : 6) + pad &&
      z < -76 + pad &&
      z > -100 - pad) ||
    (Math.abs(x - studySite.x) < 4.3 + pad &&
      z > studySite.z - 5.7 - pad &&
      z < studySite.z + 3.65 + pad) ||
    (x > 18 &&
      x < 37 &&
      z < -75 &&
      z > -106 &&
      roadMargin(x, z) < pad &&
      roadMargin(x, z) < original(x, z))
  const margin = (x: number, z: number) => (reserved(x, z) ? -10 : original(x, z))
  const foliage = leaves(time)
  const stone = new T.MeshStandardMaterial({ roughness: 0.91 })
  stone.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, palette)
    shader.vertexShader =
      'varying vec3 boulder;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n boulder=position;',
      )
    shader.fragmentShader =
      surfaceShader +
      'varying vec3 boulder;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec2 st=boulder.xz+vec2(.44,-.57)*boulder.y;
      if(mapped){
        vec3 albedo=sampleColor(st,10.);
        diffuseColor.rgb*=.48+albedo*3.6;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.06,.108,.024),.64*smoothstep(.48,.94,boulder.y+albedo.g));
      }
      diffuseColor.rgb*=.44+.56*smoothstep(-.14,.48,boulder.y);
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          'if(mapped&&fidelity>=1.)normal=surfaceNormal(normal,-vViewPosition,st,sampleDetail(st,10.).rg,.76);',
        )
  }
  const trunks: Instance[] = [],
    boulders: Instance[] = [],
    pebbles: Instance[] = []
  const bushes: Instance[] = [],
    flowers: Instance[] = []
  const rockGeo = new T.DodecahedronGeometry(1, 0).scale(1, 0.84, 0.9)
  const bounds = new PlanGrid<{ x: number; z: number; r: number }>(6)
  function claim(x: number, z: number, r: number) {
    // All current rock and tree radii fit within 2.5 metres.
    const reach = r + 2.5
    for (const o of bounds.at(x, z)) {
      if ((o.x - x) ** 2 + (o.z - z) ** 2 < (o.r + r) ** 2) return false
    }
    bounds.insert({ x, z, r }, x - reach, z - reach, x + reach, z + reach)
    return true
  }
  const rockTints = [0x76725c, 0x655e4e, 0x92876e, 0x505448]
  function place(x: number, z: number, r: number, tree: boolean, yaw = spin(), curated = false) {
    if (
      (!curated && reserved(x, z, r + 0.15)) ||
      original(x, z) < (tree ? 0.7 : r + 0.15) ||
      !claim(x, z, r)
    )
      return
    const y = height(x, z)
    // Keep sampling the undergrowth even on a cleared verge so subsequent
    // trees in legacy saves stay at their original positions.
    const cleared = clearedSite(x, z, r + 0.42)
    if (!cleared && tree) {
      trunks.push([x, z, r, white, yaw])
      const axis = new T.Vector3(0, 1, 0)
      const at = (t: number) =>
        new T.Vector3(
          x + 1.27 * r * t * t * Math.cos(yaw),
          y + (t * 8 - 0.28) * r,
          z - 1.27 * r * t * t * Math.sin(yaw),
        )
      for (let j = 0; j < 3; j++) {
        const a = at(j / 3),
          b = at((j + 1) / 3)
        const center = a.clone().lerp(b, 0.5)
        const rotation = new T.Quaternion().setFromUnitVectors(axis, b.clone().sub(a).normalize())
        sim.world.createCollider(
          RAPIER.ColliderDesc.capsule(a.distanceTo(b) * 0.5, (0.257 - j * 0.045) * r)
            .setTranslation(center.x, center.y, center.z)
            .setRotation(rotation),
        )
      }
    } else if (!tree) {
      const tint = pick(rockTints)
      if (!cleared) {
        boulders.push([x, z, r, tint, yaw])
        const points = new Float32Array(rockGeo.attributes.position.array).map((v) => v * r)
        sim.world.createCollider(
          RAPIER.ColliderDesc.convexHull(points)!
            .setTranslation(x, y, z)
            .setRotation(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw)),
        )
      }
    }
    for (let i = 0; i < 8; i++) {
      const a = spin(),
        d = (tree ? 0.45 : r * 0.89) + rng() * 0.85
      const px = x + Math.cos(a) * d,
        pz = z + Math.sin(a) * d
      if (margin(px, pz) > 0.05)
        bushes.push([
          px,
          pz,
          0.53 + rng() * 0.89,
          pick([0x67a653, 0x40825a, 0x5b8944, 0x8faf5b]),
          spin(),
        ])
    }
  }
  // Keep the central trail open and place solids at different distances for depth cues.
  place(-5.6, -2.8, 1.08, true, 0.6)
  place(6.4, -4.2, 0.98, true, 3.5)
  place(-3.47, -1.7, 1.08, false)
  place(3.85, -2.9, 0.77, false)
  place(4.95, -3.3, 0.42, false)
  for (const s of [-1, 1]) {
    place(s * 4.14, -15.65, 1.14, true, s > 0 ? 0.33 : 2.94)
    place(s * 6.3, -49.55, 1.16, true)
    place(s * 13, -73, 1.29, true)
  }
  const grove = randomSource(304)
  for (const [x, z] of [
    [-67, 49],
    [-65, 58],
    [-58, 48],
    [-61, 63],
    [-47, 52],
    [-85, 13],
    [-85, 31],
    [-85, -3],
    [-68, -25],
    [-58, -25],
    [-58, -52],
    [-67, -51],
    [-39, -63],
  ]) {
    place(x, z, 0.91 + grove() * 0.31, true, grove() * 6, true)
  }
  for (let i = 0; i < 280; i++) {
    const x = -88 + grove() * 52,
      z = -96 + grove() * 165
    place(x, z, 0.73 + grove() * 0.63, true, grove() * 6.28)
  }
  for (let i = 0; i < 85; i++) {
    const z = sample(),
      x = i < 12 ? trail(z) + (i % 2 ? -1 : 1) * (4 + rng() * 7) : sample()
    if (Math.hypot(x, z) < 13) continue
    place(x, z, 0.74 + rng() * 0.69, true)
    if (i % 2) place(x + 2.6, z - 1.6, 0.68 + rng() * 0.51, true)
  }
  for (let i = 0; i < 252; i++) {
    const x = sample(),
      z = sample()
    if (Math.hypot(x, z) > 9) place(x, z, 0.49 + rng() * 1.94, false)
  }
  for (let i = 0; i < 780; i++) {
    const z = sample(),
      dx = (rng() - 0.5) * 2
    const x = trail(z) + dx * width(z)
    if (reserved(x, z) || roadMargin(x, z) > 0.1) continue
    pebbles.push([
      x,
      z,
      0.012 + rng() ** 3 * (0.043 + 0.09 * Math.abs(dx)),
      pick([0xad7650, 0xc79564, 0xdcb080, 0x956343]),
      spin(),
    ])
  }
  for (let k = 0; k < 830; k++) {
    const z = sample(),
      x = k < 320 ? trail(z) + (k % 2 ? 1 : -1) * (width(z) + 1.4 * rng()) : sample()
    const tint = pick([0xf85420, 0xffc323, 0xffe7a0, 0xffae13, 0xfffaf0])
    for (let i = 0; i < 9; i++) {
      const px = x + rng() * 2 - 1,
        pz = z + rng() * 2 - 1
      if (margin(px, pz) > -0.17) flowers.push([px, pz, 0.42 + rng() * 0.49, tint, spin()])
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 24; i++) {
      const z = rng() * 4 - 2,
        x = trail(z) + s * (width(z) + 0.7 * rng())
      flowers.push([x, z, 0.65 + rng() * 0.55, s === 1 ? 0xffbd1d : 0xff6328, spin()])
    }
  }
  // Spatial batches let Three cull off-screen foliage (including shadow passes).
  const patches: { mesh: T.InstancedMesh; range: number }[] = []
  function scatter(
    geometry: T.BufferGeometry,
    items: Instance[],
    range: number,
    shadow = false,
    mat: T.Material | T.Material[] = foliage,
  ) {
    const cells = new Map<number, Instance[]>()
    for (const item of items) {
      if (clearedSite(item[0], item[1], 0.36)) continue
      const size = range === Infinity ? 18 : 32
      const cell = Math.floor((item[0] + edge) / size) + 16 * Math.floor((item[1] + northEdge) / size)
      const group = cells.get(cell) ?? []
      group.push(item)
      cells.set(cell, group)
    }
    for (const group of cells.values()) {
      const mesh = batch(scene, geometry, mat, group, shadow)
      if (Number.isFinite(range)) patches.push({ mesh, range })
    }
  }
  // The tree by the lane keeps its solid root. Its leaning crown is clear
  // of the road, and the centre of the fork stays open for walkers.
  const laneTree = (x: number, z: number) => Math.hypot(x + 41.925, z - 45.735) < 0.15
  const lanePalm: Instance = [-41.925, 45.735, 1.08, white, 4.12]
  const firstPalm = scene.children.length
  const fullPalm = palm(),
    farPalm = palm(true),
    horizonPalm = palm(true, true)
  const palmMat = plantMaterial('palm', time)
  scatter(fullPalm, [...trunks, lanePalm], Infinity, true, palmMat)
  const palmCells = scene.children.slice(firstPalm) as T.InstancedMesh[]
  // Keep one conservative envelope when switching silhouettes.
  for (const mesh of palmCells) mesh.boundingSphere!.radius += 2
  // Keep the collision hull and use a rounded, weathered surface for viewing.
  const outcrop = new T.DodecahedronGeometry(1, 1)
  const pos = outcrop.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    const size = 0.91 + 0.065 * Math.sin(x * 6 + z * 4) * Math.cos(6 * y - x * 3)
    pos.setXYZ(i, x * size + 0.065 * y, y * size * 0.84, z * size * 0.9)
  }
  outcrop.computeVertexNormals()
  batch(scene, outcrop, stone, boulders, true)
  batch(
    scene,
    rockGeo,
    stone,
    pebbles.filter(([x, z]) => z > 0 || z < -60 || Math.abs(x) > 2),
  )
  scatter(
    flower(),
    flowers.filter((_, i) => i % 2 === 0),
    30,
  )
  const tiles: T.InstancedMesh[] = []
  const grassPlayer = new T.Vector3()
  const blades = tuft(),
    grass = plantMaterial('meadow', time, grassPlayer)
  const rushes: Instance[] = []
  const reeds = randomSource(756)
  for (let j = 0; j < 3200; j++) {
    const s = j % 2 ? 1 : -1
    let x = -88 + reeds() * 185,
      z = channel(x) + s * riverRadius(x) * (0.69 + 0.36 * reeds())
    if (j < 1100) {
      z = -89 + reeds() * 45
      x = inletX(z) + s * (6 + 3 * reeds())
    }
    const y = height(x, z)
    if (y < waterLevel - 0.22 || y > 0.8 || roadMargin(x, z) < 0.75) continue
    rushes.push([x, z, 1.1 + 1.65 * reeds(), j % 3 ? 0x88ad3c : 0xb3be4c, reeds() * 6.28])
  }
  scatter(blades, rushes, 86, false, grass)
  const bananas: Instance[] = [],
    trees: Instance[] = []
  function plant(x: number, z: number, scale: number, canopy = false) {
    if (Math.abs(x + 43) < 4.2 && z > 0 && z < 10) return
    const r = canopy ? 1.92 : 1.02
    if (reserved(x, z, r) || original(x, z) < r * 0.85 || !claim(x, z, r)) return
    const h = canopy ? 4 : 1.7
    const clear = clearedSite(x, z, r * 0.9)
    if (!clear)
      sim.world.createCollider(
        RAPIER.ColliderDesc.cylinder((h * scale) / 2, (canopy ? 0.28 : 0.11) * scale).setTranslation(
          x,
          height(x, z) + (h * scale) / 2,
          z,
        ),
      )
    if (canopy) trees.push([x, z, scale, white, spin()])
    else bananas.push([x, z, scale, pick([0xdaffbf, 0xffffce, white]), spin()])
  }
  for (const s of [-1, 1]) {
    plant(s * 3.54, -9, 1.12)
    plant(s * 3.74, -11.4, 0.86)
    plant(s * 3.28, -6.84, 0.81)
  }
  for (let i = 0; i < 740; i++) {
    const x = sample(),
      z = sample()
    if ((z < -46 && Math.abs(x) > 12) || Math.abs(x) > 64 || z > 38)
      plant(x, z, 0.79 + rng() * 0.82, true)
  }
  for (let i = 0; i < 500; i++) plant(45 + 64 * rng(), -98 + 114 * rng(), 0.85 + rng() * 0.84, true)
  for (let i = 0; i < 350; i++) plant(-85 + 192 * rng(), -174 + 70 * rng(), 0.85 + rng() * 0.88, true)
  for (let i = 0; i < 390; i++) {
    const x = (rng() - 0.5) * 131,
      z = rng() * 98 - 75
    if (Math.hypot(x, z) > 7) plant(x, z, 0.62 + rng() * 0.54)
  }
  // Small clumps on the sides of the homestead and behind the houses.
  // Decorations share existing planting beds, never create new blocking solids.
  const nursery = randomSource(849)
  for (const [x, z, h] of [
    [-66, 49, 1.58],
    [-67, 58, 1.39],
    [-61, 47, 1.06],
    [-61, 63, 1.26],
    [-64, 49, 0.95],
    [-67, 54, 1.04],
    [-60, 61, 0.71],
    [-6, 21, 1.4],
    [8, 20, 1.5],
    [-14, 30, 1.36],
    [-30, 29, 1.45],
  ]) {
    for (let j = 0; j < 3; j++) {
      const dx = x + nursery() * 1.5,
        dz = z + nursery() * 1.6
      if (original(dx, dz) <= 0.48) continue
      const scale = h * (1 - 0.21 * j)
      // Keep broad leaves outside the bedroom, including their wind sway.
      const c = Math.cos(home.yaw),
        s = Math.sin(home.yaw)
      const u = (dx - home.x) * c - (dz - home.z) * s
      const v = (dx - home.x) * s + (dz - home.z) * c
      const clearance = scale * 2.8
      const shift =
        v < -home.d / 2 && Math.abs(u) < home.w / 2 + clearance
          ? Math.max(0, v + home.d / 2 + clearance)
          : 0
      bananas.push([dx - s * shift, dz - c * shift, scale, 0xe3f5c6, nursery() * 6])
    }
  }
  for (let j = 0; j < 188; j++) {
    const x = -69 + 24 * nursery(),
      z = 46 + 24 * nursery()
    const dx = x - home.x,
      dz = z - home.z
    const u = Math.cos(home.yaw) * dx - Math.sin(home.yaw) * dz,
      v = Math.sin(home.yaw) * dx + Math.cos(home.yaw) * dz
    if (original(x, z) > 0.46 && (Math.abs(u) > 5.23 || v < -4.3) && Math.hypot(x + 54, z - 56.9) > 2.8)
      bushes.push([x, z, 0.62 + nursery() * 0.73, 0x78983d, nursery() * 6])
  }
  // Underplant the existing west grove, leaving the walking lanes open.
  const groveSeed = randomSource(2221)
  for (const [cx, cz] of [
    [-54, 67],
    [-58, 70],
    [-63, 68],
    [-49, 62],
    [-52, 59],
    [-69, 45],
    [-72, 49],
    [-73, 54],
    [-68, 63],
  ]) {
    for (let i = 0; i < 17; i++) {
      const x = cx + groveSeed() * 7 - 3.5,
        z = cz + groveSeed() * 6 - 3
      if (original(x, z) < 1.1 || reserved(x, z, 0.68) || clearedSite(x, z, 0.86)) continue
      if (i < 2) bananas.push([x, z, 0.84 + groveSeed() * 0.8, 0xc1d5ad, groveSeed() * 6.28])
      else bushes.push([x, z, 1.03 + groveSeed() * 0.9, 0x65843f, groveSeed() * 6.28])
    }
  }
  scatter(
    bamboo(),
    bananas.filter((_, i) => i % 5 === 0),
    49,
  )
  scatter(
    banana(),
    bananas.filter(([x, z, scale], i) => {
      if (i % 5 === 0) return false
      // Apply the bedroom clearance to every nursery, including side walls.
      const dx = x - home.x,
        dz = z - home.z
      const u = Math.abs(dx * Math.cos(home.yaw) - dz * Math.sin(home.yaw)) - home.w / 2
      const v = Math.abs(dx * Math.sin(home.yaw) + dz * Math.cos(home.yaw)) - home.d / 2
      return Math.hypot(Math.max(0, u), Math.max(0, v)) >= scale * 2.7
    }),
    41,
    true,
    plantMaterial('banana', time),
  )
  // Screen the edge of the clearings with a second layer of canopy.
  // Reserve lanes, fields and space beside buildings before adding tree roots.
  for (const [x, z] of [
    [-26, 29],
    [-15, 28],
    [-9, 26],
    [-32, 26],
    [-20, 23],
    [9, 26],
    [14, 27],
    [22, 26],
    [-7, 17],
    [8, 14],
    [-7, 6],
    [7, 8],
    [-21, 9],
    [-61, 42],
    [-58, 40],
    [-66, 43],
    [-70, 53],
    [-50, 39],
    [48, 6],
    [35, 5],
    [-57, 69],
    [-53, 67],
    [-61, 71],
    [-67, 70],
    [-72, 52],
    [-72, 48],
  ]) {
    plant(x, z, 1.02 + 0.47 * nursery(), true)
  }
  for (const [x, z, r] of [...trees, ...trunks, ...bananas, ...boulders]) {
    if (!clearedSite(x, z, r)) contact(x, z, r * 1.9, r * 1.9, 0.63)
  }
  const crowns: Instance[] = []
  const limbs = [new T.CylinderGeometry(0.171, 0.38, 4.67, 9, 2, true).translate(0, 2.1, 0)]
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4
    limbs.push(
      new T.CylinderGeometry(0.046, 0.16, 2.43, 5, 1, true)
        .rotateZ(-0.83)
        .translate(0.78, 3.23 + i * 0.28, 0)
        .rotateY(a),
    )
  }
  const bark = mergeGeometries(limbs)
  const crown = treeCrown()
  for (const [x, z, s] of trees) {
    const before = crowns.length
    crowns.push([x, z, s, pick([0x275b39, 0x29603a, 0x366a28, 0x1e603e]), spin()])
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + x
      crowns.push([
        x + Math.cos(a) * s * 1.29,
        z + Math.sin(a) * s * 1.29,
        s * (0.78 + 0.21 * rng() * 0.99),
        pick([0x367335, 0x487932, 0x72912b, 0x52853c]),
        a,
      ])
    }
    if (laneTree(x, z) || clearedSite(x, z, 1.92 * 0.9)) crowns.length = before
  }
  const canopyMat = canopyMaterial()
  const forestRange = 100,
    trunkRange = { value: forestRange }
  const branch = branchCards(time),
    farBranches = branchCards(time, true)
  // Small wind-blown shoots break up the clipped edges at walking distance.
  // Share the canopy material and cull entire patches beyond the near rows.
  if (branch) {
    const tea: Instance[] = []
    const crop = randomSource(641)
    for (let row = 0; row < 17; row++) {
      for (let x = -25.9; x < 34; x += 0.39 + crop() * 0.14) {
        const z = teaRow(row, x)
        for (const side of [-1, 1]) {
          const edge = z + side * (0.28 + crop() * 0.52)
          if (Math.abs(x - teaLine(edge)) < 2.65) continue
          tea.push([x, edge, 0.147 + crop() * 0.081, crop() < 0.6 ? 0x74a959 : 0x669444, crop() * 6.28])
        }
      }
    }
    scatter(branch.geometry, tea, 17, false, branch.material)
  }
  // Use the original tree placements and collision anchors. Keep the cheaper
  // branch clusters for the distant tree line and as an offline fallback.
  const woodland = branch && models?.tree
  const liveTrees = trees.filter(([x, z]) => !laneTree(x, z) && !clearedSite(x, z, 1.92 * 0.9))
  if (branch) {
    const understory = (farBranches ?? branch).geometry
      .clone()
      .translate(0, -4.42, 0)
      .scale(0.267, 0.188, 0.267)
    scatter(
      understory,
      bushes.filter((_, i) => i % 3 !== 2),
      31,
      false,
      branch.material,
    )
  }
  // Compact only nearby foliage into the draw buffer when the player moves.
  const shrubs = models?.bush
  const nearby: Instance[] = []
  const distance = (p: Instance) => (p[0] - last.x) ** 2 + (p[1] - last.z) ** 2
  const close = shrubs && new T.InstancedMesh(shrubs.geometry, shrubs.material, 80)
  if (close) {
    close.frustumCulled = false
    close.receiveShadow = true
    close.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(close)
  }
  const sparse = woodland?.canopy.clone()
  sparse?.setDrawRange(0, 48 * 6)
  const hedgeFlowers: Instance[] = [],
    fallen: Instance[] = []
  const scatterSeed = randomSource(441)
  for (const [x, z] of [
    [-42, 46.7],
    [-45, 41],
    [-39, 44.7],
    [-58, 46],
    [-55, 49],
    [-64, 58],
    [-59, 64],
    [-57, 51],
    [-59, 61],
    [-47, 50],
    [-51, 46],
    [-4, 24],
    [5, 26],
  ]) {
    for (let k = 0; k < 3; k++)
      hedgeFlowers.push([
        x + scatterSeed() * 0.95,
        z + scatterSeed() * 0.97,
        0.64 + scatterSeed() * 0.63,
        white,
        scatterSeed() * 6.28,
      ])
  }
  for (const [x, z] of [...trees, ...trunks]) {
    if (scatterSeed() < 0.21 && !reserved(x, z))
      hedgeFlowers.push([x + 0.32, z - 0.15, 0.78 + scatterSeed() * 0.44, white, scatterSeed() * 6])
    for (let j = 0; j < 3; j++) {
      const u = x + scatterSeed() * 6 - 3,
        v = z + scatterSeed() * 6 - 3
      if (original(u, v) < 2.4)
        fallen.push([u, v, 0.67 + scatterSeed() * 0.57, white, scatterSeed() * 6])
    }
  }
  for (let j = 0; j < 27; j++)
    fallen.push([
      -47 + scatterSeed() * 11,
      40 + scatterSeed() * 8,
      0.59 + scatterSeed() * 0.54,
      white,
      scatterSeed() * 6,
    ])
  const roots = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide })
  // These three small details have a short viewing range. A whole 32 m
  // batch can otherwise submit hundreds of unseen leaves behind the camera.
  function localDetail(g: T.BufferGeometry, material: T.Material, items: Instance[], range: number) {
    const entries = items.filter(([x, z]) => !clearedSite(x, z, 0.36))
    const mesh = batch(scene, g, material, entries)
    mesh.instanceColor = null // These meshes use per-vertex colours only.
    const buffer = mesh.instanceMatrix.array
    const transforms = buffer.slice()
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    return (scale: number) => {
      const radius2 = (range * scale) ** 2
      let count = 0
      for (let i = 0; i < entries.length; i++) {
        if (distance(entries[i]) > radius2) continue
        for (let j = 0; j < 16; j++) buffer[count * 16 + j] = transforms[i * 16 + j]
        count++
      }
      mesh.visible = count > 0
      mesh.count = count
      if (!count) return
      mesh.instanceMatrix.clearUpdateRanges()
      mesh.instanceMatrix.addUpdateRange(0, count * 16)
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
    }
  }
  const details = [
    localDetail(buttress(), roots, [...trunks, lanePalm, ...liveTrees], 12),
    localDetail(
      hibiscus(),
      foliage,
      hedgeFlowers.filter(([x, z]) => roadMargin(x, z) > 0.11 && !paved(x, z)),
      19,
    ),
    localDetail(litter(), roots, fallen, 11),
  ]
  const firstCrown = patches.length
  if (woodland && branch) {
    const sunlit = liveTrees.map(([x, z, s, , yaw]): Instance => [
      x,
      z,
      s,
      [0xbdd49c, 0xa5cfaa, 0xc2daab, 0xa7d395][Math.floor(Math.abs(x + z)) % 4],
      yaw,
    ])
    scatter(woodland.canopy, sunlit, forestRange, true, branch.material)
  } else scatter(crown, crowns, forestRange, true, canopyMat)
  const crownCells = patches.slice(firstCrown)
  // The home hedge uses the same leafy clusters as the forest. Keep the
  // two exits and the elder's approach clear.
  if (branch) {
    const hedge: Instance[] = []
    const garden = randomSource(922)
    for (const s of [-1, 1]) {
      for (let u = s < 0 ? 2.81 : 4.45; u < (s < 0 ? 6.61 : 5.51); u += 0.42) {
        const v = 8.75 + garden() * 0.14
        hedge.push([
          home.x + Math.cos(home.yaw) * s * u + Math.sin(home.yaw) * v,
          home.z + Math.cos(home.yaw) * v - Math.sin(home.yaw) * s * u,
          0.14 + garden() * 0.099,
          0x51862d,
          garden() * 6,
        ])
      }
    }
    // Branch cards are authored at canopy height. Sink their lowest row
    // into the soil while keeping the tops around waist height.
    scatter(branch.geometry.clone().translate(0, -3.35, 0), hedge, 44, false, branch.material)
  }
  for (const { mesh } of crownCells) mesh.boundingSphere!.radius += 2
  const trunkStart = patches.length
  scatter(
    woodland?.trunk.geometry ?? bark,
    liveTrees,
    forestRange,
    true,
    woodland?.trunk.material ?? barkMaterial(trunkRange),
  )
  const trunkCells = patches.slice(trunkStart)
  const farTrunk = new T.CylinderGeometry(0.15, 0.37, 4.8, 5, 1, true).translate(0, 2.1, 0)
  // Six irrigated plots with alternating rice growth and walkable earthen bunds.
  const shoots = blades.clone().scale(0.33, 0.92, 0.33)
  const bed = paddyBed(scene, time),
    grain = plantMaterial('rice', time, grassPlayer),
    grow = randomSource(341)
  for (const [fx, fz] of fields) {
    bed(fx, fz)
    const rice: Instance[] = []
    for (let i = -1; i <= 1; i++)
      for (const j of [-1, 1]) {
        const cx = i * 8.47,
          cz = j * 4.47
        for (let a = 0; a < 26; a++)
          for (let k = 0; k < 26; k++) {
            rice.push([
              fx + cx + (a - 12.5) * 0.29 + (grow() - 0.5) * 0.12,
              fz + cz + (k - 12.5) * 0.307 + (grow() - 0.5) * 0.13,
              (i === 0 ? 1.73 : 1.44) *
                (0.88 + rng() * 0.21 + 0.075 * Math.sin(0.38 * a + 0.27 * k + i)),
              i === j ? 0xada348 : pick([0x89a241, 0x90a444, 0x9da347]),
              spin(),
            ])
          }
      }
    const plot = batch(scene, shoots, grain, rice)
    plot.renderOrder = 2
    patches.push({ mesh: plot, range: 51 })
  }
  for (let z = -northEdge; z < edge; z += 16)
    for (let x = -edge; x < edge; x += 16) {
      const list: Instance[] = []
      for (let i = 0; i < 1260; i++) {
        const px = x + 16 * rng(),
          pz = z + 16 * rng()
        let dist = margin(px, pz)
        if (px > -69 && px < -45 && pz > 46 && pz < 70) {
          const u = (px - home.x) * Math.cos(home.yaw) - (pz - home.z) * Math.sin(home.yaw)
          const v = (px - home.x) * Math.sin(home.yaw) + (pz - home.z) * Math.cos(home.yaw)
          if (Math.abs(u) > 4.6 || v < -3.48 || (v > 5.28 && Math.abs(u) > 1.22)) dist = original(px, pz)
        }
        if (dist < -0.57 * rng()) continue
        const patch = 0.94 + 0.12 * Math.sin(px * 1.5 + pz * 0.85) + 0.12 * Math.cos(pz * 2.1)
        const scale = (0.82 + rng() * 0.54) * patch * T.MathUtils.smoothstep(dist, -0.65, 0.52)
        list.push([px, pz, scale, pick([0x98a860, 0x859948, 0xabb560, 0x647945, 0x798b48]), spin()])
      }
      if (!list.length) continue
      const tile = batch(
        scene,
        blades,
        grass,
        // Mask only the new research room after sampling so the rest of the grass stays identical.
        list.filter(
          ([x, z]) =>
            (Math.abs(x - 13) > 2.8 || Math.abs(z + 105.55) > 2.48) &&
            !clearedSite(x, z, 0.1) &&
            !paved(x, z),
        ),
      )
      // Render cutouts after opaque scenery to reject hidden fragments early.
      tile.renderOrder = 2
      tile.userData.x = x + 8
      tile.userData.z = z + 8
      tiles.push(tile)
    }
  const updateBlades = fineGrass(scene, time, grassPlayer)
  const buildings: T.BufferGeometry[] = []
  scene.traverse((o) => {
    if (o instanceof T.Mesh && o.geometry.userData.coarse) {
      o.geometry.computeBoundingSphere()
      buildings.push(o.geometry)
    }
  })
  const last = new T.Vector3(Infinity, Infinity, Infinity)
  let previousQuality = 0
  return (center: T.Vector3, quality = 1.4) => {
    // Follow each interpolated step even when the instance lists stay unchanged.
    grassPlayer.copy(center)
    if (last.distanceToSquared(center) < 0.25 ** 2 && quality === previousQuality) return
    previousQuality = quality
    const rangeScale = quality < 1 ? 0.7 : quality > 2 ? 1.31 : quality >= 2 ? 1.14 : 0.94
    trunkRange.value = forestRange * rangeScale
    const radius = 26 * rangeScale
    last.copy(center)
    for (const update of details) update(rangeScale)
    for (const g of buildings)
      g.setDrawRange(
        0,
        g.boundingSphere!.distanceToPoint(center) < 26 * rangeScale ? Infinity : g.userData.coarse,
      )
    if (close) {
      close.count = 0
      const radius = quality < 1 ? 6 : quality < 2 ? 9 : 17
      nearby.length = 0
      for (const item of bushes)
        if (distance(item) < radius * radius && !clearedSite(item[0], item[1], 0.4)) nearby.push(item)
      nearby.sort((a, b) => distance(a) - distance(b))
      for (const [x, z, size, , angle] of nearby) {
        pivot.position.set(x, height(x, z) - 0.02, z)
        pivot.rotation.y = angle
        pivot.scale.setScalar(size * 0.96)
        pivot.updateMatrix()
        close.setMatrixAt(close.count++, pivot.matrix)
        if (close.count === (quality < 1 ? 14 : quality < 2 ? 30 : 80)) break
      }
      close.visible = close.count > 0
      close.instanceMatrix.needsUpdate = true
    }
    for (const { mesh } of trunkCells) {
      const d = mesh.boundingSphere!.distanceToPoint(center)
      mesh.geometry = d < 14 * rangeScale ? (woodland?.trunk.geometry ?? bark) : farTrunk
      mesh.castShadow = d < 27
    }
    if (branch && farBranches)
      for (const { mesh } of crownCells) {
        const d = mesh.boundingSphere!.distanceToPoint(center)
        if (woodland) {
          mesh.geometry = d < 16 * rangeScale ? woodland.canopy : sparse!
          mesh.castShadow = d < 22
          continue
        }
        mesh.geometry = d < 25 * rangeScale ? branch.geometry : farBranches.geometry
        mesh.material = d < 25 * rangeScale ? branch.material : farBranches.material
        mesh.castShadow = d < 24
      }
    for (const mesh of palmCells) {
      const dist = mesh.boundingSphere!.distanceToPoint(center)
      mesh.geometry = dist < 13 * rangeScale ? fullPalm : dist < 34 * rangeScale ? farPalm : horizonPalm
      mesh.castShadow = dist < 20
      mesh.visible = dist < 98 * rangeScale
    }
    for (const { mesh, range } of patches) {
      mesh.visible = mesh.boundingSphere!.distanceToPoint(center) < range * rangeScale
    }
    for (const tile of tiles) {
      const squared = (center.x - tile.userData.x) ** 2 + (center.z - tile.userData.z) ** 2
      tile.visible = squared < radius * radius
      if (!tile.visible) continue
      const d = Math.sqrt(squared)
      tile.count = Math.floor(
        tile.instanceMatrix.count *
          (quality < 1 ? 0.46 : quality < 2 ? 0.78 : quality > 2 ? 1 : 0.92) *
          (1 - T.MathUtils.smoothstep(d, 14 * rangeScale, radius)),
      )
    }
    updateBlades(tiles, center, quality)
  }
}
