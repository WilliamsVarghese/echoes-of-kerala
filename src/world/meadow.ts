import * as T from 'three'
import { groundMask, maskReady, growthUV } from '../render/groundMask.ts'
import { randomSource } from './terrain.ts'

// One small patch of tapered ribbons. Each blade bends away from its root
// and twists between the base and the narrow upper section.
export function meadowBlades() {
  const rand = randomSource(847)
  const positions: number[] = [],
    normals: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  for (let i = 0; i < 36; i++) {
    const angle = i * 2.4,
      radius = Math.sqrt(rand()) * 0.38
    const x = Math.cos(angle) * radius,
      z = Math.sin(angle) * radius
    const yaw = angle + (rand() - 0.5) * 2.6,
      dx = Math.cos(yaw),
      dz = Math.sin(yaw)
    const length = (0.22 + rand() * 0.28) * (1 - radius * 0.7)
    const lean = length * (0.15 + rand() * 0.64),
      width = 0.005 + rand() * 0.008
    const dry = rand() < 0.13,
      tint = 0.78 + rand() * 0.48
    const base = positions.length / 3
    for (const t of [0, 0.56, 1]) {
      const w = width * (1 - t * t)
      const a = yaw + t * 0.7
      const shade = tint * (0.26 + 1.12 * t)
      for (const side of t === 1 ? [0] : [-1, 1]) {
        positions.push(
          x + dx * lean * t * t - side * w * Math.sin(a),
          length * t - 0.045,
          z + dz * lean * t * t + side * w * Math.cos(a),
        )
        normals.push(-dx * 0.46, 0.89, -dz * 0.46)
        colors.push(shade * (dry ? 1.56 : 0.89 + 0.18 * t), shade * (dry ? 0.81 : 1), shade * 0.68)
      }
    }
    indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  return geo
}

// Reuse the terrain's Colab mask and the exact same world projection.
export const grassGrowth = `
  uniform sampler2D groundMask;
  uniform bool maskReady;
  uniform vec3 grassPlayer;
  float growthAt(vec2 root) {
    return maskReady ? textureLod(groundMask,${growthUV}*root,1.).r : .5;
  }
  // Bend in world space, preserving the roots and releasing the tips as
  // the traveller passes. Ignore plants below a bridge or a jump.
  vec3 partGrass(vec2 point, float tip) {
    vec2 away = point - grassPlayer.xz;
    if (tip <= 0. || dot(away,away) >= .56*.56) return vec3(0.);
    float contact = (1.-smoothstep(.06,.56,length(away)))
                  * (1.-smoothstep(.16,.55,abs(instanceMatrix[3].y-grassPlayer.y)));
    return vec3(away.x,-.2,away.y)*contact*tip*2.7;
  }
`

export function fineGrass(scene: T.Scene, time: T.IUniform<number>, player: T.Vector3) {
  const mat = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
  const mesh = new T.InstancedMesh(meadowBlades(), mat, 1700)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.setColorAt(0, new T.Color())
  mesh.instanceColor!.setUsage(T.DynamicDrawUsage)
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  mesh.count = 0
  scene.add(mesh)
  const reach = { value: 0 }
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      windTime: time,
      groundMask,
      maskReady,
      grassPlayer: { value: player },
      reach,
    })
    s.vertexShader =
      grassGrowth +
      `
      uniform float windTime, reach;
    ` +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec2 root = instanceMatrix[3].xz;
      float growth = growthAt(root);
      float fade = 1.-smoothstep(reach-2.3,reach-.25,distance(grassPlayer.xz,root));
      float tip = max(0.,position.y);
      transformed.y = (tip*(.73+.62*growth)+.045)*fade-.045+min(0.,position.y);
      float gust = sin(dot(root,vec2(.68,.48))+windTime*1.53)
                 + .35*sin(root.y*2.3+windTime*3.6+position.x*6.);
      vec3 bend = vec3(1.,0.,.34)*gust*tip*tip*.55*fade;
      bend += partGrass(root+(mat3(instanceMatrix)*position).xz,tip);
      transformed += transpose(mat3(instanceMatrix))*bend/max(.25,dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz));
      vColor.rgb *= mix(vec3(1.24,.92,.65),vec3(.74,1.08,.87),growth);
    `,
      )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;',
    )
  }
  const matrix = new T.Matrix4(),
    tint = new T.Color()
  // Copy only visible grass anchors, so paths and house clearances remain identical.
  return (tiles: T.InstancedMesh[], center: T.Vector3, quality: number) => {
    const radius = quality < 1 ? 0 : quality < 2 ? 6.5 : quality > 2 ? 10 : 8.5
    reach.value = radius
    mesh.count = 0
    mesh.visible = radius > 0
    if (!radius) return
    for (const tile of tiles) {
      if (!tile.visible || tile.boundingSphere!.distanceToPoint(center) > radius) continue
      const data = tile.instanceMatrix.array
      for (let i = 0; i < tile.count && mesh.count < mesh.instanceMatrix.count; i++) {
        const x = data[i * 16 + 12] - center.x,
          z = data[i * 16 + 14] - center.z
        if (x * x + z * z >= radius * radius) continue
        tile.getMatrixAt(i, matrix)
        tile.getColorAt(i, tint)
        mesh.setMatrixAt(mesh.count, matrix)
        mesh.setColorAt(mesh.count++, tint)
      }
    }
    if (mesh.count) {
      // The buffer is sized for Ultra. Send only the occupied prefix.
      for (const attribute of [mesh.instanceMatrix, mesh.instanceColor!]) {
        attribute.clearUpdateRanges()
        attribute.addUpdateRange(0, mesh.count * attribute.itemSize)
        attribute.needsUpdate = true
      }
    }
  }
}
