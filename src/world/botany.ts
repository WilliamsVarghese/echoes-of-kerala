import * as T from 'three'
import { leafTransmission } from '../render/microSurface.ts'
import { randomSource } from './terrain.ts'
import { palette, surfaceShader } from '../render/palette.ts'
import { groundMask, maskReady } from '../render/groundMask.ts'
import { grassGrowth } from './meadow.ts'

type Kind = 'palm' | 'banana' | 'meadow' | 'rice'

// Generate a reusable cutout per species, never per instance or per frame.
// The canvas holds individual leaflets and veins, never a view of the world.
function bladeMap(kind: Kind) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  const broad = kind === 'banana',
    tree = broad || kind === 'palm'
  canvas.width = tree ? 1024 : 512
  canvas.height = tree ? 512 : 256
  const c = canvas.getContext('2d')!,
    rand = randomSource(145)
  if (tree) {
    // One horizontal rachis. Both sides are draped independently over it.
    c.translate(0, 256)
    for (const side of [-1, 1]) {
      c.save()
      c.scale(1, side)
      const count = broad ? 175 : 81
      for (let i = 0; i < count; i++) {
        const t = i / count
        const x = 61 + t * 941,
          span = Math.sin(Math.PI * t) ** 0.63
        const length = (broad ? 212 : 219) * span * (broad ? 0.96 + rand() * 0.04 : 0.71 + rand() * 0.35)
        const sweep = (broad ? 71 : 115) * span + rand() * (broad ? 4 : 33)
        const split = broad && rand() < 0.117
        const w = broad ? 6.5 : 7 + rand() * 10
        const shade = broad ? 49 + rand() * 7 : 37 + rand() * 24
        const gradient = c.createLinearGradient(x, 0, x + sweep, length)
        gradient.addColorStop(0, 'hsl(76,51%,' + (shade + 10) + '%)')
        gradient.addColorStop(0.18, 'hsl(89,53%,' + shade + '%)')
        gradient.addColorStop(0.9, 'hsl(86,48%,' + (shade - 12) + '%)')
        gradient.addColorStop(1, 'hsl(65,48%,' + (shade + 2) + '%)')
        c.beginPath()
        c.moveTo(x, -2)
        c.quadraticCurveTo(x + sweep * 0.21, length * 0.63, x + sweep, length)
        c.lineTo(x + sweep + (broad && !split ? w : 0), length)
        c.quadraticCurveTo(x + sweep * 0.21 + (split ? 0 : w), length * 0.64, x + w, 0)
        c.fillStyle = gradient
        c.fill()
        if (broad) {
          // Fine parallel veins follow the curve of each banana leaf segment.
          c.beginPath()
          c.moveTo(x + 1, 0)
          c.quadraticCurveTo(x + sweep * 0.21 + 1, length * 0.63, x + sweep, length)
          c.strokeStyle = 'rgba(242, 234, 152, 0.28)'
          c.lineWidth = 1.1
          c.stroke()
        }
      }
      c.restore()
    }
    c.beginPath()
    c.moveTo(0, -9)
    c.lineTo(1024, 0)
    c.lineTo(0, 9)
    c.fillStyle = '#c4be79'
    c.fill()
    // Opaque swatch for the stem.
    c.fillStyle = 'white'
    c.fillRect(0, -256, 64, 64)
  } else {
    const rice = kind === 'rice'
    for (let i = 0; i < (rice ? 64 : 142); i++) {
      const x = rice ? 139 + 234 * rand() : 50 + 412 * rand()
      const ear = rice && i % 6 === 0
      const h =
        (ear ? 210 + 33 * rand() : rice ? 98 + rand() * 124 : 56 + rand() * 171) *
        (1.02 - (0.49 * Math.abs(x - 256)) / 256)
      const dx = (rand() - 0.5) * (ear ? 108 : rice ? 240 : 141)
      const w = rice ? 3 + rand() * 3.2 : 1.27 + rand() * 2.55,
        bend = dx * (0.03 + rand() * 0.44)
      const shade = 66 + rand() * 34
      const gradient = c.createLinearGradient(x, 256, x + dx, 256 - h)
      gradient.addColorStop(0, rice ? '#787149' : '#958e69')
      gradient.addColorStop(0.65, 'hsl(67,26%,' + shade * 0.88 + '%)')
      gradient.addColorStop(1, 'hsl(58,53%,' + shade + '%)')
      c.fillStyle = gradient
      c.beginPath()
      c.moveTo(x, 256)
      c.quadraticCurveTo(x + bend, 256 - h * 0.76, x + dx, 256 - h)
      c.quadraticCurveTo(x + bend + w * 1.13, 256 - h * 0.76, x + w, 256)
      c.fill()
      if (ear) {
        const side = dx < 0 ? -1 : 1
        c.fillStyle = '#ffdf99'
        for (let j = 0; j < 17; j++) {
          c.beginPath()
          c.ellipse(
            x + dx + side * j * 3,
            256 - h - 1.2 * j + 0.16 * j * j + (j % 2) * 4,
            5,
            2.2,
            side * (j * 0.07 - 0.3),
            0,
            Math.PI * 2,
          )
          c.fill()
        }
      }
    }
  }
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = tree ? 2 : 1
  return tex
}

export function plantMaterial(kind: Kind, time: T.IUniform<number>, player?: T.Vector3) {
  const palm = kind === 'palm',
    tree = palm || kind === 'banana'
  const opts = {
    map: bladeMap(kind),
    side: T.DoubleSide,
    vertexColors: true,
    alphaTest: tree ? 0.36 : kind === 'meadow' ? 0.37 : 0.26,
    alphaToCoverage: true,
  }
  const mat = tree
    ? new T.MeshStandardMaterial({ ...opts, roughness: 0.8 })
    : new T.MeshLambertMaterial(opts)
  mat.customProgramCacheKey = () => (player ? kind + '-contact' : kind)
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, palette, { windTime: time })
    if (!tree) Object.assign(s.uniforms, { groundMask, maskReady })
    if (player) s.uniforms.grassPlayer = { value: player }
    s.vertexShader =
      (tree ? '' : grassGrowth) +
      'uniform float windTime; varying vec3 plantPos;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      plantPos=position;
      vec2 root=instanceMatrix[3].xz;
      ${
        kind === 'meadow'
          ? `
        float growth=growthAt(root);
        transformed.y*=.49+.58*growth+.11*sin(root.x*2.3+root.y)*cos(root.y*1.7)+.09*sin(root.y*9.);
        vColor.rgb*=mix(vec3(1.33,.92,.63),vec3(.72,1.08,.92),growth);
      `
          : kind === 'rice'
            ? `
        float growth=growthAt(root);
        transformed.y*=.78+.39*growth+.09*sin(root.y*4.3+root.x*3.8);
        vColor.rgb*=mix(vec3(1.32,.86,.68),vec3(.53,.88,.78),growth);
      `
            : ''
      }
      float wave=sin(dot(root,vec2(.68,.48))+windTime*1.53)+.35*sin(root.y*2.3+windTime*3.6+position.x);
      float flex=${tree ? 'uv.x*uv.x*.14' : 'max(0.,position.y)*.22'};
      vec3 delta=vec3(1.,${tree ? '.56' : '0.'},.34)*wave*flex;
      ${player && !tree ? 'delta+=partGrass(root,max(0.,position.y));' : ''}
      // Transform the breeze back to plant space so neighbouring tufts move together.
      transformed+=transpose(mat3(instanceMatrix))*delta/max(.25,dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz));
    `,
      )
    s.fragmentShader =
      surfaceShader +
      'varying vec3 plantPos;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      vec4 cut=texture2D(map,vMapUv${tree ? '' : ',-.85'});
      diffuseColor*=vec4(cut.rgb/max(cut.a,.38),cut.a);
    `,
        )
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      ${
        tree
          ? `bool stem=vMapUv.x<.04;
      float t=(plantPos.y+.28)*.125;
      vec2 bark=vec2(atan(plantPos.z,plantPos.x-1.27*t*t)*.159155,-plantPos.y*.68);
      if(mapped && stem){
        vec3 fiber=sampleColor(bark,7.);
        float ridge=fract(plantPos.y*5.1+fiber.r*1.19+plantPos.x*.37+.043*sin(plantPos.y*37.+bark.x*25.));
        float fleck=sampleColor(bark*vec2(2.,1.45),10.).r;
        float moss=sampleColor(bark*.7,5.).r;
        diffuseColor.rgb*=fiber*vec3(3.24,3.07,2.8)*(.48+.62*smoothstep(.0,.21,ridge)+.22*smoothstep(.80,.99,ridge));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.41,.32),.48*smoothstep(.134,.218,fleck+.32*moss+fiber.r*.16));
        diffuseColor.rgb*=mix(vec3(.65,.86,.53),vec3(1.),smoothstep(.2,.92,plantPos.y+moss));
      }else if(!stem){
        float rib=abs(vMapUv.y-.5);
        float age=smoothstep(.53,1.,vMapUv.x);
        diffuseColor.rgb*=mix(vec3(.79,.86,.75),vec3(1.12,.86,.57),age);
        diffuseColor.rgb*=.78+.24*smoothstep(.0,.17,rib)+.07*sin(plantPos.x*2.+plantPos.z*3.);
        diffuseColor.rgb+=vec3(.069,.064,.016)*(1.-smoothstep(.0,.012,rib));
        diffuseColor.rgb+=vec3(.018,.011,.004)*smoothstep(.06,.55,vMapUv.x);
      }`
          : kind === 'meadow'
            ? `diffuseColor.rgb*=.78+.5*smoothstep(.02,.36,plantPos.y);`
            : `diffuseColor.rgb*=(.64+.6*smoothstep(.0,.46,plantPos.y))*mix(vec3(.69,.82,.62),vec3(1.),.56+sin(dot(plantPos.xz,vec2(3.,2.)))*.39);`
      }
      `,
        )
        .replace(
          '#include <normal_fragment_begin>',
          `#include <normal_fragment_begin>
        ${tree ? 'if(!stem)' : ' '} normal*=faceDirection;`,
        )
    if (palm)
      s.fragmentShader = s.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
      if(mapped && stem && fidelity>=1.)normal=surfaceNormal(normal,-vViewPosition,bark,sampleDetail(bark,7.).rg,.66);`,
      )
    // Thin leaves transmit a little light on their shadowed side.
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      ${tree ? 'if(!stem)' : ''} {
        ${leafTransmission}
      }
      #include <opaque_fragment>`,
    )
  }
  return mat
}

// Intersecting tufts share upward-biased normals to avoid dark vertical seams.
export function tuft() {
  const xyz: number[] = [],
    tex: number[] = [],
    normals: number[] = [],
    indices: number[] = []
  for (let i = 0; i < 2; i++) {
    const a = i * Math.PI * 0.5,
      n = i * 4
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ]) {
      const d = (u - 0.5) * 1.12,
        r = 0.08 * v
      xyz.push(d * Math.cos(a) - r * Math.sin(a), v * 0.52 - 0.048, d * Math.sin(a) + r * Math.cos(a))
      normals.push(0.14 * Math.sin(a), 0.99, 0.14 * Math.cos(a))
      tex.push(u, v)
    }
    indices.push(n, n + 1, n + 2, n + 1, n + 3, n + 2)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(xyz.length).fill(1), 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  geo.setIndex(indices)
  return geo
}

export function fan(banana: boolean, distant = false, horizon = false) {
  const rand = randomSource(banana ? 418 : 845)
  const xyz: number[] = [],
    tex: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const facets = horizon ? 5 : distant ? 7 : 12,
    rings = horizon ? 4 : distant ? 7 : 18
  for (let i = 0; i <= rings; i++) {
    const t = i / rings
    const radius = banana
      ? 0.134 - 0.062 * t
      : 0.135 + 0.112 * (1 - t) + 0.136 * Math.exp(-23 * t) + 0.009 * Math.sin(i * 2.7)
    const shade = (banana ? new T.Color(0xbcca74) : new T.Color(0xb9aaa0)).multiplyScalar(
      0.69 + 0.35 * Math.min(1, t * 4),
    )
    for (let j = 0; j < facets; j++) {
      const a = (j * Math.PI * 2) / facets
      xyz.push(
        radius * Math.cos(a) + (banana ? 0 : 1.27 * t * t),
        banana ? t * 1.9 - 0.13 : t * 8 - 0.28,
        radius * Math.sin(a),
      )
      colors.push(shade.r, shade.g, shade.b)
      tex.push(0.026, 0.94)
      const n = i * facets + j,
        m = i * facets + ((j + 1) % facets)
      if (i) indices.push(n - facets, n, m, m, m - facets, n - facets)
    }
  }
  const sections = horizon ? 3 : distant ? 5 : 9
  for (let i = 0; i < (banana ? 11 : horizon ? 12 : 19); i++) {
    const a = i * 2.4 + rand() * 0.27
    const len = banana ? 2.42 - i * 0.136 + rand() * 0.24 : (3.46 + rand() * 1.04) * (1 - i * 0.023)
    const arch = banana ? 1.37 + 0.21 * i : 0.78 + 0.243 * i
    const bend = banana ? 2.09 - i * 0.057 : 2.98 + rand() * 0.71
    const span = banana ? 0.437 : 0.81 + rand() * 0.24
    const tint =
      i < 2
        ? new T.Color(0x98743d)
        : new T.Color().setHSL(0.21 + rand() * 0.037, 0.25 + rand() * 0.19, 0.32 + rand() * 0.19)
    for (let k = 0; k <= sections; k++) {
      const t = k / sections,
        r = t * len
      const h = (banana ? 1.67 : 7.67) + arch * t - bend * t * t
      for (let j = -1; j <= 1; j++) {
        const w = j * span,
          droop = Math.abs(w) * (0.55 + 0.32 * Math.sin(5 * t + a)) + w * 0.19 * Math.sin(a + 3 * t)
        const n = xyz.length / 3
        xyz.push(
          (banana ? 0 : 1.27) + r * Math.cos(a) + w * Math.sin(a),
          h - droop,
          r * Math.sin(a) - w * Math.cos(a),
        )
        const light = (0.64 + 0.68 * t) * (j === 0 ? 1.1 : 0.93)
        colors.push(tint.r * light, tint.g * light, tint.b * light)
        tex.push(0.063 + 0.937 * t, 0.5 + 0.431 * j)
        if (k && j > -1) indices.push(n - 4, n - 1, n, n, n - 3, n - 4)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
