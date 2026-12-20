# Vellara Hills and Arjun’s Garden

[Five matching camera comparisons](visual-comparison.html?pass=cinematic) · [Asset sources and reconstruction](../public/assets/MANIFEST.md) · [Earlier landscape pass](LANDSCAPE.md)

The reference looks southwest across the lane at Arjun’s house. The development view `?start=concept` places Arjun 19 m from the bicycle, facing the house in clear 08:37 light. The coast remains visible west of the house. The concept's mountain backdrop there would contradict the explorable shoreline. The game retains the existing terrain sampler, road and river layout, building entrances, story triggers, Recast walkers, physics and 360° camera.

## What changed

- The lane has a leaning coconut palm at the original tree anchor, new planting beds, layered foliage, hibiscus, exposed roots and dry leaves. Palm bark uses the existing colour and normal sheets plus weathering. Grass height varies with position. Wind, alpha cutouts and near/far tree meshes remain active. Small details share three instanced draws near the player. Distant terrain and planting groups retain their own culling.
- Houses use individual tile shading with raised ridges, stained plaster, timber grilles, eaves, vessels and cups. The garden has jointed laterite paving. Temple and ruin stonework gained relief details. Tea rows have instanced shoots and distant ridges retain their atmospheric perspective.
- All 13 actor GLBs now use simplified, fitted MakeHuman head and hand surfaces with custom hair, eyes and features. Arjun keeps his teal shirt, dark trousers and leather satchel. The production pack reduces his 1,056,804-byte source GLB to 466,704 bytes. Nearby villagers load first, followed by batches of three after the initial draw. Inspecting objects adds a short arm gesture to the existing clip mixer and procedural bicycle poses.
- Sky illumination uses the existing local HDR, weather-driven sunlight and camera-area soft shadows. Ground occlusion, character contact shadows and screen-space occlusion are separate effects. High and Ultra reconstruct local geometry from the depth buffer for SSAO. The optional composite grades highlights and shadows and adds restrained HDR bloom on Ultra. The default Medium path renders directly to the canvas.
- Water uses moving geometry, two-channel wave slopes, depth tint, a Fresnel response and wet banks. Additional normal layers are sampled on Medium and High. The falls have a broken edge, moving streaks, foam and spray.

## Controls and cost

Open **Pause → Controls & graphics → Advanced graphics**. Selecting a preset resets all six advanced overrides. Resolution, shadow size, surface texture size, vegetation, MSAA and SSAO can then be changed independently. These device settings live in `kerala.camera.v1`, independently of story progress and portable saves. Legacy preference arrays remain readable.

| Preset | Render scale at DPR 1 | Shadow map | PBR layer | SSAO taps | Bloom |
| --- | ---: | ---: | ---: | ---: | --- |
| Low | 75% | Off | 256 | 0 | Off |
| Medium | 100% | 1280 | 512 | 0 | Off |
| High | 116% | 2048 | 512 | 8 | Off |
| Ultra | 126% | 3072 | 512 | 12 | HDR only |

The browser may limit multisampling and floating-point targets. Lowering surface resolution reduces memory for the two GPU texture arrays from about 32 MiB to 8 MiB including mips. Both settings download the same WebP sheets. The surface switch does not resample embedded prop textures.

## Test method

Baseline from `e02beea` with the inspection camera and clock lock added, before the art changes. Capture at Medium with a clean profile using `npm.cmd run dev` and `/?fixedSun&start=concept`. Substitute `garden`, `backwaters`, `temple` or `tea` for the other pairs. The debug flag freezes the climate clock only during development previews. People, wind and water can still move between captures. Normal gameplay and production builds advance the clock.

Measurements used headless Chrome on Intel Iris Xe via ANGLE D3D11, 1162 × 644 at DPR 1. Each stationary sample followed the loading screen and a short warm-up. FPS uses elapsed time for 120 animation frames. The 95th percentile uses whole milliseconds. Calls and triangles represent the 61st frame including shadow draws, before GPU clipping. To repeat in DevTools use `await (await import('/scripts/measure-world.js')).measureWorld()`. These short samples are sensitive to browser load and power state. They do not establish sustained performance or represent other GPUs.

## Matched Medium results

| View | FPS before → after | p95 ms before → after | Draw calls before → after | Triangles before → after |
| --- | ---: | ---: | ---: | ---: |
| Vellara lane | 56.6 → 37.3 | 22 → 38 | 132 → 134 | 575,892 → 648,054 |
| Arjun’s Garden | 57.5 → 47.6 | 21 → 26 | 191 → 192 | 760,837 → 852,843 |
| Coir Bridge | 59.7 → 48.7 | 23 → 27 | 162 → 165 | 649,519 → 670,041 |
| Lotus Temple | 59.8 → 54.8 | 19 → 21 | 108 → 109 | 520,128 → 520,312 |
| Tea Hills | 59.8 → 50.7 | 20 → 28 | 74 → 75 | 499,962 → 502,952 |

The new foliage and surfaces cost frame time, especially along the lane. The two main views initially submitted 141 and 198 draws with 707,028 and 906,357 triangles during the dense planting pass. Compacting nearby details and tuning the plant counts brought both down. FPS also varied in distant areas with relatively little change in geometry. These samples cannot isolate a single bottleneck.

## Garden preset sweep

| Preset | Buffer | FPS | Median / p95 ms | Calls | Triangles |
| --- | --- | ---: | ---: | ---: | ---: |
| Low | 871 × 483 | 60.2 | 17 / 19 | 141 | 618,713 |
| Medium | 1162 × 644 | 50.2 | 20 / 23 | 191 | 830,415 |
| High | 1347 × 747 | 33.0 | 30 / 42 | 210 | 984,227 |
| Ultra | 1464 × 811 | 20.8 | 47 / 58 | 217 | 975,867 |

The preset sweep changed quality in the same scene while villagers kept walking. A repeat Medium sample measured 48.9 FPS. Windows reported about 1094.6 MiB shared and zero dedicated GPU usage for the entire isolated Chrome GPU process after visiting the five locations. This includes browser overhead and earlier scenes. No equivalent baseline memory sample was taken for this pass.

Start with **Medium** on Iris Xe at this viewport. Low has the most headroom. The lane exceeded 33 ms at p95 even on Medium. Ultra fell below the 30 FPS goal. Higher native resolutions, long rides, discrete GPUs and other browsers still need measurement.

## Validation and limits

- The production build passed. Vite continues to warn about large Three.js, Recast and Rapier chunks. The game still depends on WebGL 2. No runtime or development dependencies were added.
- All 89 automated tests passed, including skinned asset checks, preset overrides, repeatable water samples, gesture recovery, foot placement, collision, navigation, bike traversal, saving and puzzles.
- An isolated Chrome session played the opening, walked outside, toggled AO, exercised rain and evening lighting, cycled and dismounted, spoke to Madhavan, found the box and used the inventory and map. Development checkpoints covered the temple, seals, vault and Chapter II completion. This was a checkpoint-based test. The production preview separately loaded all 19 GLBs and restored a saved game after reload.
- Portable save checks covered export, invalid files, cancellation, title and in-game import, restoring a backup and retaining the manual save. The graphics checks covered rotation, changing all six overrides, texture array dimensions, reload persistence and preset reset.
- There is still a visible gap to the reference. Heads and hands are fitted to the game’s original skeletons. Bodies, cloth and hair remain stylized, with no facial animation or motion capture. Roof seams are shader relief. Palms, tea and grass use procedurally built meshes and cutouts. Distant scenery can show LOD changes. The falls still read as animated sheets, and reflections use sky lighting instead of a mirrored scene render.
- No full-body photorealistic actor, custom Kerala house scan or new Tripo or Mixamo rig was supplied. KTX2 remains deferred. See the manifest for the shipped originals and licensed sources. Inspecting gestures blend in after dismissing modal puzzle text because that UI pauses simulation.
