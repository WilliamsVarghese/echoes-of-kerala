# Echoes of Kerala asset manifest

The game serves these files locally. Original project work retains the project's existing terms. The listed Poly Haven, ambientCG and MakeHuman source assets are CC0 1.0. The player texture has separate provenance below. See [Poly Haven's asset licence](https://polyhaven.com/license), [ambientCG's licence](https://docs.ambientcg.com/license/) and [CC0](https://creativecommons.org/publicdomain/zero/1.0/). These terms cover the individual art assets.

## Supplied Sketchfab models

### Backwaters and waterfall trail

- [Boat](https://sketchfab.com/3d-models/boat-5cdc4fc134e84a8d97fb2d3ffaf5c5fb) by [DJMaesen](https://sketchfab.com/bumstrum), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). `props/boat.glb` combines the paddle and hull, scaled to six metres and instanced at three moorings with animated pitching and rolling.
- [Rock Mountain with cave (realistic version)](https://sketchfab.com/3d-models/rock-mountain-with-cave-realistic-version-184293c4ef6f49daa06ea2654a40b6ed) © [Jungle Jim](https://sketchfab.com/jungle_jim), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The Sketchfab listing and supplied download screenshot identify the licence. The original GLB carries an older title and copyright notice for the same model ID. Both are preserved in the adapted metadata. `props/cave.glb` follows the Stone Hollow descent and chamber, with diffuse and gloss maps converted to metallic-roughness shading.
- [Angkor Temple in Kampong Cham Cambodia](https://sketchfab.com/3d-models/angkor-temple-in-kampong-cham-cambodia-88eb6f8836544b53976a5cd696f77b5a) by [3DKapture](https://sketchfab.com/3DKapture), [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). **Noncommercial only.** `props/ridge.glb` is a cropped portion of the scan, adapted as a fictional ruined shrine on the Upper Falls trail.

All three adaptations use resized textures, combined meshes and Meshopt compression. The original downloads stay outside the repository.

### Lotus Temple and villagers

- [Indian Male Character](https://sketchfab.com/3d-models/indian-male-character-a311adcb82a3457db16a548a8d261114) by [Kalakar](https://sketchfab.com/Kalakar), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). `characters/Elder.glb` fits Madhavan. The conversion binds hair to the head, reduces the control rig, bakes the expression, tints the iris rings, adapts garment weights, omits covered skin and resizes textures.
- [Indian Woman in Saree](https://sketchfab.com/3d-models/indian-woman-in-saree-b5965a93b03440dea65160f7cbac1fc7) by [Nodeaxis Interactive](https://sketchfab.com/ar.jethin), credited as Pixel_Monster in the file. [Sketchfab Free Standard](https://sketchfab.com/licenses). Local Suma adaptation with reduced hair, sari and texture detail and game-driven poses. Keep the generated module and the private build containing it out of public repositories and asset downloads.
- [Hindu Temple Pillar](https://sketchfab.com/3d-models/hindu-temple-pillar-3603511f971e4379aa5ef9ec5b3b1052) by [Rush At Games](https://sketchfab.com/rushat_saiyush), credited as Rushat Saiyush J Narayan in the file. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). `props/lotus-pillar.glb` contains one shaft and bracket from the set. The game fits four instances to the gate and applies the local stone material.
- [Free India Wall Temple](https://sketchfab.com/3d-models/free-india-wall-temple-42b9445ff1604799898dadeb0e8aacb6) by [Mega 3D](https://sketchfab.com/3dlandscape), [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). **Noncommercial use only.** `props/lotus-relief.glb` preserves the carving with reduced PBR maps. Four instances flank the gate. Omit or separately license this work before commercial use.

### Previously integrated models

The following supplied GLBs identify their respective creators and [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/) in their asset metadata. Preserve these credits with distributed copies. The adapted files retain the embedded credits.

- [Indian House Old](https://sketchfab.com/3d-models/indian-house-old-3beb064c1ae841c5beb556b5aa267036) by [bhagathartworks](https://sketchfab.com/bhagathartworks), CC BY 4.0. `props/arjun-home.glb` fits the existing homestead. Removed the enclosed yard, opened the front wall and interior, adjusted the plaster material and applied Meshopt. The game supplies the interior, open doors, shutters and garden.
- [Indian Man In Dhoti](https://sketchfab.com/3d-models/indian-man-in-dhoti-54b9e050d0d6424b848a04bec02a85d0) by [anandmohan662](https://sketchfab.com/anandmohan662), CC BY 4.0. `characters/Dhoti.glb` has corrected bind transforms, adjusted cloth fit, orientation and Meshopt compression. Nikhil uses the original skeleton with gameplay poses and the spice basket.
- [South Indian Women](https://sketchfab.com/3d-models/south-indian-women-b41952593518455cb17a996d1428d760) by [alnmathew](https://sketchfab.com/alnmathew), CC BY 4.0. `characters/Neighbours.glb` centres both rigs, reduces selected meshes and textures, adjusts fabric and hair materials and uses Meshopt compression. Leela and Fathima use separate gameplay poses and share the texture resources.

- [Indian post box old ( FREE )](https://sketchfab.com/3d-models/indian-post-box-old-free-c38f8da07f09440095dd5ddd059d5b72) by [Ajay S Anil](https://sketchfab.com/ajaysanilhhp), CC BY 4.0. The local file `props/indian-post-box.glb` uses Meshopt, smaller texture maps and a metallic-roughness conversion for painted metal. The game fits and batches the original eight pieces.
- [Anushka Shetty 3d model](https://sketchfab.com/3d-models/anushka-shetty-3d-model-395fb6a55e134a1badf62abb7daa5753) by [dk8026854](https://sketchfab.com/dk8026854), CC BY 4.0. The local file `characters/Meera.glb` uses Meshopt, smaller secondary textures and a recoloured red sari and blouse. The game scales and poses the existing skeleton for the fictional character Meera. No endorsement is implied. Permission to use the depicted person's likeness has not been independently verified.

## Lighting and packed materials

- [Kloofendal 48d Partly Cloudy, Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) by Greg Zaal and Jarod Guest supplies `surfaces/day.hdr`. The 1K sky is lighting and reflection data. The runtime limits highlights for the moving directional sun.
- `surfaces/albedo.webp` and `surfaces/detail.webp` are two 2048 × 1536 transport sheets. Each contains twelve 512-square layers in row-major order. Albedo is sRGB with occlusion baked in. The linear detail sheet stores OpenGL normal X and Y in red and green, roughness in blue. Three.js builds separate mip chains for the layers. The original inputs are 1K colour, normal and ARM maps, or the ambientCG Color, NormalGL, AmbientOcclusion and Roughness maps.

| Layer | Source | Artist | Use |
| --- | --- | --- | --- |
| 0 | [Grass 004](https://ambientcg.com/view?id=Grass004) | ambientCG | Turf |
| 1 | [Stony Dirt Path](https://polyhaven.com/a/stony_dirt_path) | eye-candy.xyz | Paths |
| 2 | [Red Mud Stones](https://polyhaven.com/a/red_mud_stones) | Rob Tuytel | Damp earth |
| 3 | [Rocky Gravel](https://polyhaven.com/a/rocky_gravel) | Dario Barresi and Dimitrios Savva | Road aggregate |
| 4 | [Clay Roof Tiles 02](https://polyhaven.com/a/clay_roof_tiles_02) | Amal Kumar | Terracotta |
| 5 | [Worn Cracked Plaster](https://polyhaven.com/a/worn_cracked_plaster) | Amal Kumar | Plaster and weathering |
| 6 | [Dark Wooden Planks](https://polyhaven.com/a/dark_wooden_planks) | Amal Kumar | Beams and woodwork |
| 7 | [Palm Bark](https://polyhaven.com/a/palm_bark) | Charlotte Baglioni | Palm trunks and fine fibres |
| 8 | [Denim Fabric](https://polyhaven.com/a/denim_fabric) | Rob Tuytel | Garments |
| 9 | [Fabric Leather 01](https://polyhaven.com/a/fabric_leather_01) | Rob Tuytel | Backpack, straps and leather |
| 10 | [Brown Mud Rocks 01](https://polyhaven.com/a/brown_mud_rocks_01) | Rob Tuytel | Banks, cliffs and stone |
| 11 | [Clay Roof Tiles](https://polyhaven.com/a/clay_roof_tiles) | Amal Kumar | Darker roofs |

## Imported objects and foliage

The static props use selected meshes from the 1K glTF releases, metre units and embedded textures. Colour maps were resized to 512 px, normals and ARM maps to 256 px. The plant masks are packed into the alpha channel. Meshoptimizer reduces dense objects and glTF Transform writes the Meshopt-compressed GLBs.

| File | CC0 source | Adaptation |
| --- | --- | --- |
| `props/fern_02.glb` | [Fern 02](https://polyhaven.com/a/fern_02) by Rob Tuytel and Rico Cilliers | fern_02_a, 784 triangles |
| `props/periwinkle_plant.glb` | [Periwinkle Plant](https://polyhaven.com/a/periwinkle_plant) by Amal Kumar | Variant 05, 1,569 triangles |
| `props/bananas.glb` | [Bananas](https://polyhaven.com/a/bananas) by Alexander Shulha | Fruit bunch, 3,362 triangles |
| `props/island_tree_02.glb` | [Island Tree 02](https://polyhaven.com/a/island_tree_02) by Rob Tuytel and Rico Cilliers | Simplified and reshaped 1,269-triangle trunk. The 116 replacement leaf sprays use positions sampled from the original crown and the shared leaf sheet below. |
| `props/shrub_01.glb` | [Shrub 01](https://polyhaven.com/a/shrub_01) by Rico Cilliers | One bush isolated from the group, simplified to 899 triangles with leaf alpha, normal and ARM maps. |
| `surfaces/leaves.webp` | [Island Tree 02](https://polyhaven.com/a/island_tree_02) by Rob Tuytel and Rico Cilliers | Leaf colour and alpha only. The game assembles its own branch clusters. |

## Character anatomy and original game assets

- `characters/guest.glb` uses the static local `Full_Character.glb` matching the supplied portrait and turntable. The face pass restores the eyes from the first 1080 × 1080 frame of the supplied Tripo showcase, adjusts the facial surface and normals, fills the missing hair and fits ear surfaces from the same CC0 MakeHuman mesh credited below. The gold hoops reuse the existing jewellery material. The finished GLB has 61,958 triangles, eight materials and a 2048 × 2048 portrait atlas. There is no skeleton or authored animation. The source has no embedded licence. Confirm redistribution and likeness rights before publication.
  - For an offline rebuild on Windows with PowerShell 7 and Node 22, use the base GLB from commit `2105785` or regenerate it with `npx tsx scripts/import-guest.ts path/to/Full_Character.glb` and keep that intermediate file separately.
  - Run `npx tsx scripts/refine-guest.ts base-guest.glb turntable-frame.jpg base.obj public/assets/characters/guest.glb` with the first frame and the MakeHuman OBJ identified below. The offline sources are not needed at runtime.

- Villager heads and hands are adapted from the [MakeHuman base mesh](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj), CC0, Data Collection AB, Joel Palmius and Jonas Hauquier. See the [licence for MakeHuman core assets](https://www.makehumancommunity.org/about/license.html). Only these mesh portions are included. No MakeHuman application code is bundled.
- The source OBJ used for this pass had SHA-256 `8E761E6624B8F54536409135D1636DA63B32486A90D4897F84E121D144F6FB4C`. To rebuild the checked-in geometry, run `node scripts/extract-anatomy.cjs path/to/base.obj` from the project root. Meshoptimizer reduces the head to 3,270 triangles and one hand to 990. `scripts/anatomy.json` stores indexed positions at 1/10,000 of an OBJ unit. The offline portrait builder mirrors one hand, fits mesh parts to the existing metre-scale skeletons and adds vertex colours, eyes, hair and accessories. The game loads only the finished GLBs.
- Arjun's head, neck, outer eye surfaces, eyelashes, forearms and hands are adapted from [Indian Teenager](https://sketchfab.com/3d-models/indian-teenager-b2804b40f671431ca7b5cc53b239175e) by [Nodeaxis Interactive](https://sketchfab.com/ar.jethin), credited as Pixel_Monster in the supplied GLB, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The import keeps the source face UVs and textures, fits the neck and wrists, adds a bicycle grip shape and binds the visible surfaces to the game's 13 bones. The source clothing, covered body, internal eye and teeth meshes and bundled animation are omitted. Attribution and changes are also embedded in the asset.
- Arjun's additional scalp hair, short beard and moustache use original procedural geometry and a shared cutout texture generated by `scripts/arjun-hair.ts` on the fitted head. They have no separate third-party texture source.
- Arjun's olive outfit and backpack use the original game's 1024 × 1024 atlas derived from the supplied [Tripo character showcase](https://studio.tripo3d.ai/3d-model/4467fed9-e870-4f2f-9cfb-0ea59b44e836). The legacy head tile is unused. The outfit's commercial and redistribution rights remain unverified. The licence for Indian Teenager covers the imported components only.
- `characters/arjun.glb` has 36,142 triangles across six skinned meshes sharing the Idle, Walk, Run and Jump clips. The production build applies Meshopt. The game also drives waking, gestures, mounting, hand closure and pedal contact.
- `characters/{Anju,Biju,Devika,Fathima,Jose,Leela,Madhavan,Mary,Nikhil,Rajan,Suma,Unni}.glb` are the project's 11-bone resident skins. Runtime animation follows each Recast walker. Regenerate the original actors with `npm.cmd run model`.
- `props/nilavilakku.glb` is an original standing lamp. See [rebuilding and importing assets](README.md).
- Houses, palm and banana plants, bamboo, fallback canopy geometry, tea rows, terrain, boats, bicycle, water and weather are code-built. No original Tripo GLB or Mixamo animation files are bundled. The static glTF/GLB loader accepts compatible Tripo exports.
- `src/world/botany.ts` generates cutouts for coconut and banana leaves, grass and rice from strokes at load time. These are original plant textures on wind-animated meshes. Hibiscus, exposed roots and fallen leaves use custom mesh instances. Water has a generated, mipmapped 128 × 128 linear RG slope map. The supplied game and realism screenshots are visual references only.
- Surface texture quality changes the GPU array layers to 256 or 512 pixels. The same WebP sheets are downloaded in both cases. No KTX2 conversion or Basis transcoder is included. Photorealistic full-body scans, facial rigs and bespoke Kerala building GLBs remain missing.

### Water slopes

`surfaces/kerala-water-305.rg` is an original 256 × 256 linear RG8 tile generated with `scripts/Kerala_T4.ipynb` on a Colab Tesla T4 (seed 305). Fourier derivatives of directional filtered noise at 2048 × 2048 are averaged before encoding the two slopes. The river and pond share the texture and retain procedural waves as fallback. No third-party asset inputs.

### Terrain blending

`surfaces/ground497.r8` is an original 256 × 256 periodic linear R8 mask generated with `scripts/Kerala_T4.ipynb` on a Colab Tesla T4 (seed 497). The notebook filters a 2048 × 2048 height field before quantization. The terrain samples it at two scales for path edges, turf density and exposed soil. Grass and rice use the same mask. No external inputs.
