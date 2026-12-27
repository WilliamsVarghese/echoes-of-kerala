import * as T from 'three'
import { microSurface } from './microSurface.ts'
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js'

// Pack the 4 × 3 transport sheets into WebGL2 array layers. Independent
// mip chains keep tile borders clean even at grazing angles.
export const palette = {
  micro: { value: microSurface() },
  albedos: { value: null as T.DataArrayTexture | null },
  reliefs: { value: null as T.DataArrayTexture | null },
  mapped: { value: false },
  fidelity: { value: 1.4 },
}
async function layers(name: string, color: boolean, pixels: number) {
  const image = await new T.ImageLoader().loadAsync('/assets/surfaces/' + name + '.webp')
  const canvas = document.createElement('canvas')
  const size = (canvas.width = canvas.height = pixels)
  const g = canvas.getContext('2d', { willReadFrequently: true })!
  const bytes = new Uint8Array(size * size * 4 * 12)
  for (let i = 0; i < 12; i++) {
    g.drawImage(image, (i % 4) * 512, Math.floor(i / 4) * 512, 512, 512, 0, 0, size, size)
    bytes.set(g.getImageData(0, 0, size, size).data, size * size * 4 * i)
  }
  const map = new T.DataArrayTexture(bytes, size, size, 12)
  map.colorSpace = color ? T.SRGBColorSpace : T.NoColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}
let wanted = 0,
  displayed = 0
export async function textureQuality(pixels: number) {
  if (pixels === wanted) return
  wanted = pixels
  if (displayed === pixels) return
  try {
    const [a, d] = await Promise.all([layers('albedo', true, pixels), layers('detail', false, pixels)])
    if (wanted !== pixels) {
      a.dispose()
      d.dispose()
      return
    }
    palette.albedos.value?.dispose()
    palette.reliefs.value?.dispose()
    palette.albedos.value = a
    palette.reliefs.value = d
    palette.mapped.value = true
    displayed = pixels
  } catch (error) {
    if (wanted === pixels) wanted = displayed
    console.warn('Surface fallback', error)
  }
}
export async function environment(scene: T.Scene) {
  await Promise.all([
    textureQuality(512),
    new HDRLoader()
      .loadAsync('/assets/surfaces/day.hdr')
      .then((hdr) => {
        // Keep the dynamic sun as the only direct sun. The HDR provides
        // skylight and reflections without a second, stationary hotspot.
        const pixels = hdr.image.data as Uint16Array
        const peak = T.DataUtils.toHalfFloat(5)
        for (let i = 0; i < pixels.length; i++) if (pixels[i] > peak) pixels[i] = peak
        hdr.mapping = T.EquirectangularReflectionMapping
        scene.environment = hdr
      })
      .catch((e) => console.warn('Sky lighting fallback', e)),
  ])
}

export const surfaceShader = `
uniform sampler2D micro;
uniform highp sampler2DArray albedos;
uniform highp sampler2DArray reliefs;
uniform bool mapped;
uniform float fidelity;
vec3 sampleColor(vec2 st,float layer){return texture(albedos,vec3(st,layer)).rgb;}
vec3 sampleDetail(vec2 st,float layer){return texture(reliefs,vec3(st,layer)).rgb;}
// Build a local tangent basis from the actual projected coordinates.
vec3 surfaceNormal(vec3 n,vec3 pos,vec2 uv,vec2 encoded,float amount){
 vec3 a=dFdx(pos), b=dFdy(pos);
 vec2 da=dFdx(uv),db=dFdy(uv);
 vec3 p=cross(b,n),q=cross(n,a);
 vec3 t=p*da.x+q*db.x,bt=p*da.y+q*db.y;
 float scale=inversesqrt(max(1.e-12,max(dot(t,t),dot(bt,bt))));
 vec2 xy=encoded*2.-1.;
 return normalize(n+amount*scale*(t*xy.x-bt*xy.y));
}
`

// Project building materials in each structure's local frame, so roof tiles
// and shutters stay aligned even on a house rotated to follow the lane.
export function architecture() {
  const m = new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 0.81 })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, palette)
    s.vertexShader =
      'attribute float wallHeight; varying float altitude; attribute vec3 finishUV; varying vec3 layerUV; varying vec3 worldPt;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n altitude=wallHeight; layerUV=finishUV; worldPt=position;',
      )
    s.fragmentShader =
      surfaceShader +
      'varying float altitude; varying vec3 layerUV; varying vec3 worldPt;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
 #include <color_fragment>
 vec3 packedSurface=vec3(.5,.5,.84);
 float layer=layerUV.z;
 vec2 st=layerUV.xy;
 if(mapped && layer>0.){
    vec3 texel=sampleColor(st,layer);
    packedSurface=sampleDetail(st,layer);

    float grime=sampleColor(worldPt.xz*.19+worldPt.y*vec2(.19,.31),5.).g;
    if(layer==4. || layer==11.){
       vec2 tileUV=st*vec2(17.,13.);
       vec2 cell=fract(tileUV);
       float mottled=fract(sin(dot(floor(tileUV),vec2(32.7,81.3)))*4287.);
       float shoulder=sin(cell.x*6.283);
       float ridge=smoothstep(.69,.96,cell.y);
       float seam=smoothstep(.90,.998,cell.y)+.38*smoothstep(.42,.492,abs(cell.x-.5));
       diffuseColor.rgb=texel*vec3(.99,.94,.83)*mix(.70,1.27,mottled)*(.84+.22*shoulder+.36*ridge-.55*seam);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.067,.078,.022),.58*smoothstep(.25,.55,grime*.52+mottled*.14)*ridge);
       packedSurface.xy+=vec2(.18*cos(cell.x*6.283),.28*ridge-.11);
    }else if(layer==5.){
       vec4 pores=texture2D(micro,st*3.3);
       packedSurface.rg+=(pores.rg-.5)*.43;
       packedSurface.b=mix(packedSurface.b,pores.b,.37);
       diffuseColor.rgb*=.93+.13*pores.a;
       vec3 weather=sampleColor(st*.67+vec2(.19,.31),2.);
       float damp=1.-smoothstep(.44,.91,altitude-.92*weather.r);
       float bloom=smoothstep(.115,.24,weather.r+grime*.19+.065*damp+texel.r*.052);
       float edge=1.-.31*smoothstep(2.42,3.15,altitude);
       diffuseColor.rgb*=(.58+texel*1.22)*edge;
       diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.52,.46,.36),bloom*.85);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.087,.098,.034),.45*damp*bloom);
    }else if(layer==6.){
       diffuseColor.rgb*=.42+texel*6.3; diffuseColor.rgb*=.88+.24*sampleColor(st*vec2(3.,.61),7.).r;
       packedSurface.b=clamp(.54+.18*texel.g+.14*packedSurface.b,.46,.8);
    }else if(layer==8.){
       diffuseColor.rgb*=.62+2.9*texel.b;
    }else if(layer==10.){
       diffuseColor.rgb*=.57+texel*4.;
       float wetBank=1.-smoothstep(-.10,.23,worldPt.y+texel.r*.13);
       diffuseColor.rgb*=1.-.44*wetBank;
       packedSurface.b=mix(packedSurface.b,.29,wetBank);
       float lichen=smoothstep(.23,.63,grime+texel.g*.76);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.059,.098,.021),lichen*.53);
    }
    float moss=smoothstep(.41,.72,grime)*smoothstep(.27,.54,1.-packedSurface.b);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.046,.079,.022),.42*moss);
 }
 `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          'float roughnessFactor=clamp(packedSurface.b,.29,1.);',
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
 if(mapped && layer>0. && fidelity>=1.)normal=surfaceNormal(normal,-vViewPosition,st,packedSurface.rg,layer==5.?.31:.72);
 `,
        )
  }
  return m
}
