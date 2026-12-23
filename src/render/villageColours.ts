import { Mesh, MeshStandardMaterial, type Object3D } from 'three'

// Select dyes by the original albedo, before lighting. These GLBs share
// textures across different surfaces, including embroidery and bare skin.
const shades = {
  limewash: `
    float blue = smoothstep(.48, .78, (base.b - base.r) / peak);
    float plaster = 1.0 - smoothstep(.14, .52, (base.r - base.b) / peak);
    vec3 walls = dot(base, vec3(.28,.56,.16)) * vec3(1.37, .94, .51);
    vec3 glaze = base.b * vec3(.055, .53, .37);
    diffuseColor.rgb = mix(mix(base, walls, plaster), glaze, blue);`,
  saffron: `
    float dye = smoothstep(.40, .79, (base.r - max(base.g,base.b)) / peak);
    diffuseColor.rgb = mix(base, base.r * vec3(1.0, .39, .025), dye);`,
  plum: `
    float dye = smoothstep(.12,.38,(base.b - base.r) / peak);
    diffuseColor.rgb = mix(base, base.b * vec3(.65,.075,.43), dye);`,
  rose: `
    float dye = smoothstep(.12,.45,(base.g - base.b) / peak);
    diffuseColor.rgb = mix(base, peak * vec3(1.12,.075,.23), dye);`,
  teal: `
    float dye = smoothstep(.08,.34,(base.b - base.r) / peak);
    diffuseColor.rgb = mix(base, base.b * vec3(.032,.57,.47), dye);`,
}

function shade(source: MeshStandardMaterial, key: keyof typeof shades) {
  const material = source.clone()
  material.customProgramCacheKey = () => 'village-' + key
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
       {
         vec3 base = diffuseColor.rgb;
         float peak = max(.003, max(base.r,max(base.g,base.b)));
         ${shades[key]}
       }`,
    )
  }
  return material
}

export function paintHome(shell: Mesh) {
  if (!(shell.material instanceof MeshStandardMaterial && shell.material.map)) return
  shell.material.map.anisotropy = 4
  shell.material = shade(shell.material, 'limewash')
}

const outfits: Record<string, Record<string, keyof typeof shades | number>> = {
  Leela: { Skirt: 'saffron', Blouse: 'plum' },
  Fathima: { Kurta: 'rose' },
  Nikhil: { Material: 'teal', 'Material.001': 0xffefcf, 'Material.002': 0xd09235 },
}

export function dressNeighbour(actor: Object3D, name: string) {
  // SkeletonUtils.clone shares materials. Give each altered fabric its own
  // material but reuse the imported maps and all untouched materials.
  const copies = new Map<MeshStandardMaterial, MeshStandardMaterial>()
  actor.traverse((part) => {
    if (!(part instanceof Mesh && part.material instanceof MeshStandardMaterial)) return
    const original = part.material
    const dye = outfits[name]?.[original.name]
    if (dye === undefined) return
    let cloth = copies.get(original)
    if (!cloth) {
      cloth = typeof dye === 'number' ? original.clone() : shade(original, dye)
      if (typeof dye === 'number') cloth.color.setHex(dye)
      copies.set(original, cloth)
    }
    part.material = cloth
  })
}
