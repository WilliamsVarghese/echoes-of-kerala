import { MeshStandardMaterial, NoColorSpace, SRGBColorSpace, type Texture } from 'three'

// Material Maker metallic-roughness exports for UV-mapped Three.js geometry.
// Pass a packed ORM texture into all three scalar slots, or separate greyscale maps.
export function surfaceMaterial(maps: {
  baseColor: Texture
  normal?: Texture
  roughness?: Texture
  metalness?: Texture
  occlusion?: Texture
}) {
  maps.baseColor.colorSpace = SRGBColorSpace
  for (const t of [maps.normal, maps.roughness, maps.metalness, maps.occlusion]) {
    if (t) t.colorSpace = NoColorSpace
  }
  return new MeshStandardMaterial({
    map: maps.baseColor,
    normalMap: maps.normal ?? null,
    roughnessMap: maps.roughness ?? null,
    metalnessMap: maps.metalness ?? null,
    aoMap: maps.occlusion ?? null,
    roughness: maps.roughness ? 1 : 0.85,
    metalness: maps.metalness ? 1 : 0,
  })
}
