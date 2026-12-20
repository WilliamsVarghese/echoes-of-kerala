# Phase 8 landscape comparison

Open [the comparison page](visual-comparison.html) locally. Select a location and drag the divider, or focus the divider and press the arrow keys. All twelve images are live Three.js captures. The PNGs and comparison page live outside the production game. No reference image is rendered in the world.

## Measured views

The table gives before → after results on Intel Iris Xe using Chrome WebGL 2 through ANGLE and Direct3D 11, Medium, 1162 × 644. Each sample covers 120 consecutive animation frame intervals. Draw calls and submitted triangles come from the middle frame, including instanced and shadow draws. These short runs vary with power state, GPU load, and camera direction.

| Location and frames | FPS | Median ms | 95th percentile ms | Draw calls | Triangles |
| --- | ---: | ---: | ---: | ---: | ---: |
| Vellara home lane [before](screenshots/landscape/lane-before.png) · [after](screenshots/landscape/lane-after.png) | 59.7 → 46.1 | 16 → 20 | 22 → 30 | 137 → 132 | 644,114 → 583,277 |
| Arjun’s Garden [before](screenshots/landscape/garden-before.png) · [after](screenshots/landscape/garden-after.png) | 50.6 → 52.9 | 17 → 18 | 26 → 24 | 199 → 191 | 851,562 → 760,837 |
| Vellara crossroads [before](screenshots/landscape/hills-before.png) · [after](screenshots/landscape/hills-after.png) | 60.0 → 59.7 | 17 → 17 | 23 → 19 | 156 → 150 | 696,698 → 695,649 |
| Paddy path [before](screenshots/landscape/paddy-before.png) · [after](screenshots/landscape/paddy-after.png) | 60.3 → 50.2 | 16 → 20 | 19 → 25 | 185 → 175 | 759,562 → 714,888 |
| Rice terraces [before](screenshots/landscape/fields-before.png) · [after](screenshots/landscape/fields-after.png) | 60.0 → 58.9 | 17 → 17 | 20 → 21 | 120 → 105 | 468,482 → 442,466 |
| Canopy Trail [before](screenshots/landscape/forest-before.png) · [after](screenshots/landscape/forest-after.png) | 59.8 → 57.1 | 16 → 17 | 20 → 21 | 114 → 112 | 485,180 → 568,720 |

Windows reported 324 MiB of shared GPU memory at the lane and 618 MiB in the garden on the subsequent navigation, with zero dedicated allocation in both samples. These figures cover the isolated Chrome GPU process and can include retained resources from earlier pages. The original capture did not record GPU memory. No per-scene VRAM delta is available.

In a separate preset-switching test on the home lane, Low (871 px drawing width) ran at 60.0 FPS, Medium (1162 px) at 42.2, High (1347 px) at 29.3 and Ultra (1464 px) at 32.5. Each used a short sample while the clock and NPCs advanced. These results do not establish a speed advantage for Ultra. Low is the recommended starting point for stable pacing on this machine.

## Repeating the comparison

Run `npm.cmd run dev` and append `/?start=lane`, `/?start=garden`, `/?start=hills`, `/?start=paddy`, `/?start=fields` or `/?start=forest` to the local origin in a fresh browser profile. These are development-only previews with saving disabled. Leave controls untouched. The camera pitch is 0.155 radians, zoom 5.15 m, and vertical field of view 54°. The preview keys fix the spawn and yaw. The lane faces Arjun toward the viewer. The clock starts near 08:00 and weather is clear. Villagers, wind and idle animation can move between images.

Wait for the loading overlay to disappear, then allow 1.1 seconds before capture. For the table, a browser test counted WebGL 2 triangle draws through `drawArrays`, `drawElements` and both instanced variants. The timing sample started after screenshot capture. The [production profiler](PERFORMANCE.md) uses a separate checkpoint-based workload.

## Changes and limits

- The [asset manifest](../public/assets/MANIFEST.md) lists the two new optimized Poly Haven GLBs, their adaptations and the existing HDR and packed PBR layers. Tree trunks retain their planting anchors. The nearby shrub budget selects the closest plants. Distant canopies reduce the number of sprays. Ground cover uses instanced cutout geometry with root-anchored wind.
- Palms, banana plants, bamboo, rice, houses and Arjun remain original game assets. The game uses the existing Tripo-compatible loader and Meshopt pipeline. An imported character still needs compatible bones and motion retargeting. No new Tripo building or human model was supplied.
- The optional **Ground ambient occlusion** setting controls soft static footprint shading. Contact shadows for actors are separate. Camera preferences from earlier versions default to enabled. The checkpoint and portable-save formats are unchanged.
- The lane and paddy path still have lower throughput after adding denser foliage. Fine leaves can shimmer, intersect or show detail transitions during fast turns. More trees also raise triangle counts along Canopy Trail. The architecture, people and distant tea hedges remain stylized. Further work should focus on leaf coverage at distance, UV detail on close trunks, and broader sustained hardware testing.
