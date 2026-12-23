import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { palette, surfaceShader } from '../render/palette.ts'

// Bake the original rest pose into a single weighted mesh for each actor.
// Blend where sleeves, elbows and knees overlap. Keep accessories rigid.
export function bindActor(root: T.Group) {
  root.updateMatrixWorld(true)
  const bones: T.Bone[] = [],
    parts: T.BufferGeometry[] = []
  root.traverse((part) => {
    if (part instanceof T.Bone) bones.push(part)
  })
  for (const [index, bone] of bones.entries()) {
    for (const mesh of [...bone.children]) {
      if (!(mesh instanceof T.Mesh)) continue
      const geo: T.BufferGeometry = mesh.geometry
      const p = geo.attributes.position
      const ids = new Uint16Array(4 * p.count),
        weights = new Float32Array(4 * p.count)
      const parent = bones.indexOf(bone.parent as T.Bone)
      const hinge = /^(knee|elbow)/.test(bone.name)
      for (let i = 0; i < p.count; i++) {
        const blend = hinge ? 0.46 * T.MathUtils.smoothstep(p.getY(i), -0.072, 0.024) : 0
        ids[i * 4] = index
        ids[i * 4 + 1] = Math.max(0, parent)
        weights[i * 4] = 1 - blend
        weights[i * 4 + 1] = blend
      }
      geo.applyMatrix4(mesh.matrixWorld)
      geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids, 4))
      geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
      parts.push(geo)
      bone.remove(mesh)
    }
  }
  const geometry = mergeGeometries(parts)
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 })
  const body = new T.SkinnedMesh(geometry, mat)
  body.name = 'Costume'
  root.add(body)
  body.bind(new T.Skeleton(bones))
  return root
}

export function fabric(part: T.Mesh) {
  part.castShadow = part.receiveShadow = true
  const mat = part.material
  // Imported skin, lashes and clothes have their own materials.
  // The procedural weave shader classifies untextured actors by vertex colour.
  if (!(mat instanceof T.MeshStandardMaterial)) return
  if (mat.map) {
    mat.map.anisotropy = 4
    return
  }
  if (!mat.vertexColors) return
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, palette)
    s.vertexShader =
      'varying vec3 bindPoint;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n bindPoint=position;')
    s.fragmentShader =
      surfaceShader +
      'varying vec3 bindPoint;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
   #include <color_fragment>
   vec2 weave=vec2(bindPoint.x+.52*bindPoint.z,-bindPoint.y+.4*bindPoint.z);
   vec3 textile=vec3(.5,.5,.77);
   if(mapped){
     float leather=step(diffuseColor.g*1.9,diffuseColor.r);
     vec2 st=weave*(1.36+leather*.74);
     float layer=8.+leather;
     vec3 cloth=sampleColor(st,layer);
     textile=sampleDetail(st,layer);
     float face=step(1.42,bindPoint.y)*leather;
     float forearm=smoothstep(.205,.245,abs(bindPoint.x))*(1.-smoothstep(1.06,1.18,bindPoint.y));
     float skin=max(face,forearm*leather);
     float pack=smoothstep(.14,.23,bindPoint.z)*leather;
     diffuseColor.rgb*=1.-.24*pack*(1.-smoothstep(.0,.07,abs(bindPoint.y-1.34)));
     float hair=1.-smoothstep(.013,.044,max(diffuseColor.r,diffuseColor.g));
     float fibre=sampleColor(weave*vec2(4.,.68),7.).r;
     diffuseColor.rgb*=mix(.59+4.3*max(cloth.r,cloth.b),1.02+.16*fibre,skin);
     diffuseColor.rgb*=mix(1.,.64+2.74*fibre,hair);
     textile.xy=mix(textile.xy,vec2(.5),skin*.95);
     textile.b=mix(textile.b,.66,skin);
     textile.b=mix(textile.b,.50,hair);
     float wear=sampleColor(weave*7.3,9.).r;
     diffuseColor.rgb*=mix(1.,.78+3.22*wear,pack);
     textile.xy=mix(textile.xy,sampleDetail(weave*5.,9.).rg,pack);
     textile.b=mix(textile.b,.53+.12*wear,pack);
     float twill=sin(280.*weave.x-131.*weave.y)*sin(233.*weave.y);
     diffuseColor.rgb*=1.+.061*twill*(1.-leather);
   }
  `,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(textile.b,.48,.9);')
        .replace(
          '#include <normal_fragment_maps>',
          'if(fidelity>=1.) normal=surfaceNormal(normal,-vViewPosition,weave,textile.xy,.35);',
        )
  }
}
