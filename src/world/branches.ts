import * as T from 'three'
import { leafTransmission } from '../render/microSurface.ts'
import { randomSource } from './terrain.ts'

// Make a reusable cutout of overlapping branchlets using a single CC0 leaf
// sheet. Draw it once during loading, never in the render loop.
let spray: T.Texture | undefined
export async function prepareBranches() {
  const image = await new T.ImageLoader().loadAsync('/assets/surfaces/leaves.webp')
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')!,
    rng = randomSource(241)
  const cuts = [
    [0, 0, 76, 251],
    [77, 0, 98, 212],
    [180, 0, 65, 195],
    [252, 0, 88, 204],
    [363, 0, 76, 226],
    [7, 302, 85, 205],
    [106, 283, 77, 225],
    [210, 300, 83, 202],
  ]
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4,
      r = 52 + Math.sqrt(rng()) * 142
    const x = 256 + r * Math.cos(a),
      y = 256 + r * Math.sin(a)
    ctx.beginPath()
    ctx.moveTo(256, 288)
    ctx.quadraticCurveTo(x, 275, x, y)
    ctx.strokeStyle = '#503e1b'
    ctx.lineWidth = 3
    ctx.stroke()
    for (let j = 0; j < 13; j++) {
      const [u, v, w, h] = cuts[Math.floor(rng() * cuts.length)],
        len = 28 + rng() * 45
      ctx.save()
      ctx.translate(x + range(), y + range())
      ctx.rotate(a + 1.57 + range() * 0.07)
      ctx.globalAlpha = 0.9 + rng() * 0.1
      ctx.drawImage(image, u, v, w, h, -len * 0.24, -len * 0.83, len * 0.48, len)
      ctx.restore()
    }
  }
  function range() {
    return (rng() - 0.5) * 114
  }
  spray = new T.CanvasTexture(canvas)
  spray.colorSpace = T.SRGBColorSpace
}
export function branchCards(time: T.IUniform<number>, distant = false) {
  if (!spray) return
  const positions: number[] = [],
    uv: number[] = [],
    norm: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const rng = randomSource(879)
  const count = distant ? 6 : 14
  for (let i = 0; i < count; i++) {
    const a = i * 2.4,
      dx = Math.cos(a),
      dz = Math.sin(a)
    const h = distant ? 4.74 + i * 0.26 : 4.07 + i * 0.159,
      r = distant ? 0.76 : 1.55 * Math.sin(((i + 1) * Math.PI) / 17)
    const size = distant ? 2.24 : 1.27 + rng() * 0.62
    const tilt = 0.15 + 0.83 * rng()
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      const extent = r - y * tilt * size
      positions.push(extent * dx - x * size * dz, h + y * size * 0.76, extent * dz + x * size * dx)
      norm.push(dx * 0.48, 0.88, dz * 0.48)
      const shade = (0.69 + (i * 0.77) / count) * (1 + 0.19 * y)
      colors.push(4.5 * shade, 2.93 * shade, 3.72 * shade)
      uv.push(0.5 + x * 0.5, 0.5 + y * 0.5)
    }
    const k = i * 4
    indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(norm, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  const material = new T.MeshLambertMaterial({
    map: spray,
    alphaToCoverage: true,
    alphaTest: distant ? 0.17 : 0.26,
    side: T.DoubleSide,
    vertexColors: true,
  })
  material.onBeforeCompile = (s) => {
    s.uniforms.breeze = time
    s.vertexShader =
      'uniform float breeze;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     transformed.x+=.094*sin(breeze*1.4+instanceMatrix[3].x*.37+position.y)*uv.y;
   `,
      )
    s.fragmentShader = s.fragmentShader
      .replace('#include <opaque_fragment>', leafTransmission + '\n#include <opaque_fragment>')
      .replace(
        '#include <map_fragment>',
        'vec4 cover=texture2D(map,vMapUv);diffuseColor*=vec4(cover.rgb/max(.36,cover.a),cover.a);',
      )
      .replace(
        '#include <alphatest_fragment>',
        `
     #include <alphatest_fragment>
     if(length(vViewPosition)<2.15)discard;
   `,
      )
      .replace(
        '#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\nnormal*=faceDirection;',
      )
  }
  return { geometry, material }
}
