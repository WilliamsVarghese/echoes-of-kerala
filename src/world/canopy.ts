import * as T from 'three'
import { leafTransmission } from '../render/microSurface.ts'
import { randomSource } from './terrain.ts'

// One seamless, mipmapped leaf pattern shared by the plantation and forest.
// Stamp overlapping pairs of light and dark halves along a central vein.
function leafTile() {
  const n = 256,
    pixels = new Uint8Array(n * n).fill(55),
    rand = randomSource(801)
  for (let i = 0; i < 3200; i++) {
    const x0 = Math.floor(rand() * n),
      y0 = Math.floor(rand() * n),
      a = rand() * Math.PI
    const c = Math.cos(a),
      s = Math.sin(a),
      tone = 84 + rand() * 132,
      size = 3 + rand() * 5
    for (let v = -8; v <= 8; v++)
      for (let u = -8; u <= 8; u++) {
        const x = (c * u - s * v) / size,
          y = (s * u + c * v) / size
        if (Math.abs(y) * 2.46 + x * x < 1)
          pixels[((y0 + v + n) % n) * n + ((x0 + u + n) % n)] = tone * (y < 0 ? 0.72 : 1.09)
      }
  }
  const tex = new T.DataTexture(pixels, n, n, T.RedFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.needsUpdate = true
  return tex
}
const foliage = leafTile()
// The trunks share one instanced draw. Fade their height under distant
// crowns before their leaf clusters drop out of the visible range.
export function barkMaterial(range: T.IUniform<number>) {
  const mat = new T.MeshLambertMaterial({ color: 0x64412b })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.groveRange = range
    shader.uniforms.barkGrain = { value: foliage }
    shader.vertexShader =
      'uniform float groveRange; varying vec2 barkUV;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float d=distance(instanceMatrix[3].xyz,cameraPosition);
      transformed.y*=1.-smoothstep(groveRange-26.,groveRange-11.,d);
      barkUV=uv+instanceMatrix[3].xz*.11;
    `,
      )
    shader.fragmentShader =
      'uniform sampler2D barkGrain; varying vec2 barkUV;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      float grooves=texture2D(barkGrain,barkUV*vec2(2.5,.34)).r;
      float patches=texture2D(barkGrain,barkUV*vec2(.22,.29)).r;
      diffuseColor.rgb*=.42+.88*grooves+.39*patches;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.052,.087,.024),.65*smoothstep(.56,.82,patches));
    `,
      )
  }
  return mat
}
export function canopyMaterial(tea = false) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: tea ? T.DoubleSide : T.FrontSide })
  mat.customProgramCacheKey = () => (tea ? 'tea' : 'rainforest')
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.leaf = { value: foliage }
    shader.vertexShader =
      'varying vec3 grove;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     grove=position;
     #ifdef USE_INSTANCING
       grove=(instanceMatrix*vec4(position,1.)).xyz;
     #endif
   `,
      )
    shader.fragmentShader =
      'uniform sampler2D leaf; varying vec3 grove;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
     #include <color_fragment>
     vec2 uvLeaf=grove.xz+vec2(.24,.78)*grove.y;
     float clusters=texture2D(leaf,uvLeaf*.058).r;
     vec2 faceUV=vec2(grove.x+.56*grove.z,grove.y-.47*grove.z);
     float flecks=texture2D(leaf,faceUV*${tea ? '.425' : '.247'}).r;
     float mottling=.29+clusters*.75+flecks*.91;
     diffuseColor.rgb*=mottling;
     diffuseColor.rgb+=vec3(.092,.111,.012)*smoothstep(.57,.91,flecks)*clusters;
     ${tea ? '' : 'if(length(cameraPosition-grove)<2.15)discard;'}
   `,
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      leafTransmission + '\n#include <opaque_fragment>',
    )
    if (tea)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <fog_fragment>',
        '#ifdef USE_FOG\n float pathToTea=vFogDepth*(1.-.29*smoothstep(9.,41.,grove.y));gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-exp(-fogDensity*fogDensity*pathToTea*pathToTea));\n#endif',
      )
  }
  return mat
}
export function treeCrown() {
  const crown = new T.DodecahedronGeometry(1)
  const { position, normal } = crown.attributes
  const ramp = []
  for (let i = 0; i < position.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(position, i)
    const r = 1 + 0.114 * Math.sin(v.x * 11 + v.y * 6 - v.z * 14)
    const light = 0.79 + 0.43 * v.y
    ramp.push(light, light, light)
    normal.setXYZ(i, v.x, v.y + 0.16, v.z)
    position.setXYZ(i, 2.55 * v.x * r, 5.25 + 1.68 * v.y * r, 2.3 * v.z * r)
  }
  crown.setAttribute('color', new T.Float32BufferAttribute(ramp, 3))
  return crown
}
