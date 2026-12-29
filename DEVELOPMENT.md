# Echoes of Kerala – The Hidden Treasure

## Touch controls and rendering

The opening menu keeps the bedroom in the live scene and groups the main action, save information, settings and credits. On touch devices the portrait screen holds the simulation until landscape. Fullscreen and orientation lock are requested from a user gesture. Neither is required to keep playing. The on-screen stick and camera use separate pointer IDs so movement, looking and braking can overlap. Pause, dialogs, focus loss and orientation changes clear held input.

- The existing PBR atlas is combined with a deterministic 128 × 128 grain texture. Red and green encode wrapped slopes, blue controls roughness and alpha modulates colour. Wet roads flatten rough patches and catch stronger reflections.
- Daylight warms at low solar angles. Leaves use a thin-sheet subsurface scattering approximation. Soft PCF shadows, ground contact shading and ACES remain enabled where supported by the chosen preset. The interface stays outside the postprocessing pass.
- High and Ultra integrate mist along the camera ray to scene depth in six or twelve steps. Sun shadow samples modulate the haze under trees. The effect skips the night and the separate Tide Gardens scene. Advanced graphics exposes independent fog, bloom and screen-space AO controls.
- Ultra renders a 512 × 320 reflection when the camera is near and facing open water. It requires a floating-point render target. Other presets retain the HDR environment on the river. Live water reflections cost an additional scene render. Low and Medium skip volumetric fog and bloom by default.

The production build and 143 automated tests passed. Chrome touch emulation at 390 × 844 and 844 × 390 covered rotation, starting in fullscreen, leaving and re-entering fullscreen, jumping, moving while turning the camera, opening the book and settings, mounting and dismounting. Chrome declined fullscreen in a background session, and landscape play still worked. Physical phone performance and orientation locking on Android and iOS remain unverified.

## Conversations and controls

Village and story exchanges share a brass frame and the original backwater illustration in `src/ui/backwaters.svg`. The lit diamond marks the current line. Click or tap the story panel to advance one line or finish the exchange. **F** still advances a story line or leaves a village chat. Numbered choices require an explicit selection. Changing the language keeps the current line.

The conversation camera frames both speakers and backs up on narrow screens. Nearby quest characters turn toward Arjun while physics and quest timers stay paused. A little reflected daylight softens faces in shade. High and Ultra soften distant scenery during conversation when the existing ambient occlusion or bloom pass is active. The expedition tents use draped fabric, seams and anchors at their existing sites.

On foot, the bottom movement guide stays hidden. The controls still work, and the bicycle guide and nearby interaction prompts remain available. Story dialogue, village chats and short discoveries use a compact bottom panel up to 560 pixels wide with 16-pixel body text. The journal, inventory, shops, maps and puzzles retain their larger layouts.

For a quick check, talk to Leela, advance with **F**, switch between English and Malayalam, then open the map with **M**. Check a separate village conversation with Meera and use **1** or **2** to choose a topic. Both panels should fit a narrow screen, and closing them should restore the normal HUD.

## Chapter 10 · The Tide Gardens

The pool uses one 512 × 384 reflection pass on Medium and above with floating-point render targets. Low and unsupported devices use the same animated surface normals with a sky tint and skip the reflection pass. The falls share the wave texture. Pads and flowers use two instanced draws. To check, look north from the entrance, switch quality and confirm the lamps reflect on Medium, the paths remain clear and **R** still returns to the palace.

Opening the royal vault with the emblem and key takes Arjun into a memory held in the seal. Head west from the first junction for the coins, then north to the necklace, east to the manuscripts and south to the guardian. Use **F** at each plinth to record the clue. **M** opens the garden map. Gold marks the current shrine and mint marks completed shrines. The lotus changes colour when all four clues have been recorded.

Press **R** on the ground at any time or use **F** at the southern arch to return to the palace. Use **F** at the glowing ring in the open vault doorway to visit again. After the guardian, search the expedition pack in the palace to continue the existing investigation.

The garden uses a separate Three.js scene, built on first entry, with the same Arjun, camera, movement controller and graphics settings. `tidePlan.ts` supplies the routes and shrine coordinates to the renderer, physics, story and maps. The shallow pools and raised paths occupy a separate height band at 90 metres. Collision geometry is installed once per simulation, including when loading directly into the garden. The village scene stays in memory during the visit.

Existing saves keep their ordered objective IDs. A player who saved partway through the old collection can enter the seal and continue at the next shrine. A player already past the collection can revisit without repeating it. The journey route test covers the locked gate, wading, a partial return, re-entry, portable saves, the four clues and onward progress through the final rooms.

## Backwaters, Stone Hollow and the ridge shrine

Stone Hollow widens towards the west to preserve the eastern route to the Old Courtyard. The imported mouth spans about 7.6 metres with 6.9 metres of clearance at the centre. The chamber spans about 10.6 metres near the second puzzle. The floor, rain mask, camera bounds, recovery area and sliding barriers follow the expanded passage. Test both edges of the locked doors as well as the normal pressure plate sequence.

The hillside wraps over the broken ends of the ridge shrine. The rock texture follows the slope, and fern clusters use the existing vegetation batch. Weathering is applied to the scan at load time according to its distance from the soil. Check the shrine from the waterfall trail and from both flanks after changing the terrain.

The three open boats share one mesh and material. Ravi's ferry, the fishing canoes and their story sequences remain separate. The Stone Hollow replacement follows the existing descent and widens around the lamps and tablet. Its collision bounds leave the eastern route to the courtyard open. The pressure plates, equipment, chamber lights and rear seal are independent of the streamed shell.

Krishnan's 2 July diary entry mentions the ruined shrine on the left when walking east from the tea estate. Look north near the bend at (43, −103). The scan sits at (43, −121) with a blocked doorway. It is a visual landmark with no new interaction, waypoint or save flag. Lotus Temple and the Old Courtyard retain their existing roles.

Run `node_modules\.bin\tsx.cmd scripts/import-landmarks.ts "$HOME\Downloads"` in PowerShell with the original three GLBs and Python with Pillow available. Append `boat`, `cave` or `ridge` to rebuild just one. Reimport the cave after changes to its terrain profile. The three compressed models total about 11 MB and stream independently on approach. The game retains simple scenery if a download fails. See [the asset manifest](public/assets/MANIFEST.md) for the credits and noncommercial restriction on the ridge scan.

Run `npm test` and `npm run build`. The asset tests check the source links and licences, hull dimensions, cave clearances and the ridge footprint. The journey tests exercise the pressure plates and eastern return path with the new colliders. For visual checks, inspect all three moorings, the climb from the tea rows, the cave mouth and the lamp-lit panel at the bottom.

## Chapters VII–X · The Lost Kingdom

After joining the five fragments in Chapter VI, open **M → Treasure map → Trace the waterway**. Older journey saves with a joined map resume at this step. The classic grandfather quest stays separate. If a village job or custom pin is active, **J → Track story** restores the main waypoint.

Use **F** on foot to inspect objects and speak. The marker points to the courtyard entrance or palace stairs when a goal is on the other floor. **R** returns to the courtyard from anywhere in the palace. A bicycle, purchases and village work are optional. **J → Memories** includes the two new memories and recovered recordings. The recordings use English and Malayalam dialogue captions without new voice audio.

<details>
<summary>Show puzzle answers and ending spoilers</summary>

7. **The Lost Kingdom** — Keep east of the cave cliffs on the walk south from Upper Falls, then turn west around the ridge to the fork. Meet Meera at the southeast bend. Enter the eastern courtyard from the south. Read the well, canal and tide stones. Set **Lotus → Wave → Moon** at the north wall. Collect the emblem inside.
8. **The Guardian’s Trial** — Inspect the beam source. From the initial alignment leave mirror 1 alone, turn mirror 2 south and mirror 3 east. Each press flips a mirror. Touch the pillars with **2 → 3 → 1** rings and take the exposed key at the single-ring pillar. Use the royal key, read the copper plates and inspect the register.
9. **The Man Behind the Mystery** — Return outside. Study the diary and sale list at the canvas camp. Talk to Meera. Inspect both red markers on the way west. Untie the matching red cloth at the shelter. Play the tape, face Devan, escape east and return through the courtyard. Inspect the north wall beyond the register.
10. **The Guardian’s Legacy** — Use the key and emblem. Inspect the coins, necklace, manuscripts and sculpture in the Tide Gardens. Return to the palace and search the pack. Enter **Fish → Bird → Boat → Lamp**. Play the last reel and present the **Signed sale list**. Leave the palace, follow the trail west and head north to the two houses. Speak to Krishnan twice.

Choose **1**, **2** or **3** and confirm separately. Preserving the kingdom keeps the collection on its plinths. Entrusting it to the archaeology department clears the plinths. The family ending also clears them and adds Mother’s brass boat to the backpack. The completion screen returns to free exploration. **J → Replay ending** reopens the chosen epilogue. Use a separate manual save before confirming to try other outcomes.

</details>

### Implementation and verification

- `src/story/kingdom.ts` extends the ordered objectives with 41 steps. `Journey` validates the completed sequence, mirror angles, partial pillar sequence and final decision. Local and portable saves retain their existing format. The palace floor is restored only for unlocked rooms.
- `src/world/regions/kingdom.ts` builds the story sites once after assembly. Existing terrain and courtyard buildings stay in place. The new rooms have their own floor, local light, gated passages and interaction points below the courtyard. The surface props and their collision volumes switch off for earlier saves.
- Meera uses her existing walker. Devan uses a separate instance of Rajan’s rig. Krishnan uses his existing memory actor based on Unni. The original villagers keep their roles. No new asset downloads or dependencies are needed.
- `tests/kingdom.test.ts` covers the old Chapter VI boundary, puzzle failures, every objective checkpoint and all endings. `tests/journey-world.test.ts` walks a Rapier character from the falls through the palace, camp and refuge, then restores an underground save and a completed portable save. Chrome checks use test positioning between objectives and exercise the field book, encounters, completion options and local storage.

## Arjun’s walk and sprint

The game passes the horizontal distance between rendered positions to `Avatar.update`. The inspection viewer uses speed and elapsed time so the same character can walk in place. A full left-to-left stride on level ground covers 1.81 m at a walk and 3.25 m at a sprint. The controller still targets 3.15 and 6.4 m/s.

`src/player/gait.ts` describes the ankle path in metres. During stance the shoe rolls about its toe. Running adds a flight phase and a higher heel recovery. The existing rig handles knee bends, arm swing and transitions to the saddle. Each half-stride triggers a footfall in `Soundscape`. Jumping, riding and large position corrections skip the step clock.

The tests in `tests/graphics.test.ts` check the GLB toe contact, opposite arm swing, heel clearance and footfall counts at 30, 60 and 120 Hz.

### Slopes and stairs

`src/player/footing.ts` samples the heel, middle and toe of each shoe against fixed Rapier surfaces. The higher tread supports a shoe that spans a stair edge. On hills, each ankle follows its own surface normal. The pelvis lowers to keep the downhill leg within reach. A seventh probe during movement adjusts stride length along the grade. Jumping and cycling bypass these probes.

The walking controller allows automatic steps up to 20 cm with 24 cm of clear landing width. The existing climb angle limit still applies. Decorative geometry without a collision surface cannot support a foot. No stairs were added to the map.

`tests/footing.test.ts` checks the player GLB on tilted surfaces, walking and running in both directions on a simulated 42° grade, standing across two treads, traversing a five-step test staircase and stopping at a high ledge. The bridge check covers sensor filtering. Local Chrome checks used the lookout hillside and Vellara Bridge.

## Bake ground and water with the VS Code Colab extension

1. Run `npm run colab` in the local project. It opens `scripts/Kerala_T4.local.ipynb` in VS Code and watches for a new result for 15 minutes. The first run copies the clean template. Further runs keep the working notebook and its settings.
2. Select the existing **Colab T4** kernel in the upper right, click **Run All**, then save with **Ctrl+S** once both tiles are ready. See the [Colab extension guide](https://github.com/googlecolab/colab-vscode/wiki/User-Guide) for kernel selection. If the watcher has stopped or you ran the notebook independently, use `npm run colab:import` to process the saved output.
3. The local importer checks the device label, byte count, checksum and channel values. It backs up changed assets under `.colab-backups/`, replaces only `public/assets/surfaces/ground497.r8` and `public/assets/surfaces/kerala-water-305.rg`, then runs the tests and production build locally. A failed check during installation restores both source files. Rebuild before using a failed build's output.

The single cell checks CUDA with a matrix multiplication before baking two periodic 2048 × 2048 signals on the T4. It filters them to the existing 256 × 256 linear formats for ground and vegetation (R8) and water slopes (RG8). The new sampling changes the pattern, so compare the garden, paddy and river at fixed sunlight before publishing. The earlier individual notebooks remain available to reproduce the original tiles.

The saved Jupyter output carries the 192 KiB result. Keep outputs enabled when saving. The working notebook and backups are ignored by Git. No game upload, Drive mount, remote shell, or local Python GPU installation is required. The importer reads the saved data without executing any notebook code locally.

The first VS Code run reported a Tesla T4 with 14.6 GiB and passed the CUDA check. The local watcher imported both textures. All 122 tests and the production build passed. The combined SHA-256 of the packaged ground and water bytes, in that order, matched the remote result (`2b74ac32eb44db344294e84b9745c654fba74debc809430efac27d40ffe5228b`). Local Chrome checks confirmed the loaded ground mask and 256-pixel water tile in Arjun’s Garden, the Rice Terraces and at Coir Bridge.

## Grass, rice and tropical foliage

The terrain, grass and rice share one linear R8 texture from the combined T4 bake. `src/render/groundMask.ts` owns the loader and world projection. If the tile is unavailable, terrain keeps its procedural variation and vegetation uses neutral growth. The optional `scripts/Kerala_Growth.ipynb` reproduces the earlier mask and previews its height multiplier.

Medium, High and Ultra add a single instanced layer of curved blades within 6.5, 8.5 and 10 metres respectively. Low uses only the existing grass panels. The near layer copies visible grass anchors after the path and house exclusions. The limit is 1,700 patches of 36 blades, each with three triangles. This is a geometry budget, not a measured frame rate.

Grass and rice bend around the player within 56 cm. The vertex shaders use the interpolated player position every frame and reduce the bend when the player is above the plants. Instance lists still refresh every 25 cm or on quality changes. Only the active portion of the transform and colour buffers is uploaded.

For visual checks, run the development build with `?start=concept&fixedSun=1`, `?start=garden&fixedSun=1` and `?start=paddy&fixedSun=1`. Check the road edge, hedge height, banana leaves and grain heads. Chrome walking checks passed at the paddy on all four presets.

In headless Chrome on Intel Iris Xe at Medium (960 × 640 window), a 60-frame forward walk from the concept view with a fixed 1/30 s simulation step produced 19 near-grass uploads. The matrix and colour buffers transferred 477,812 bytes, down from 2,454,800 bytes for full buffers. Both trials reproduced the byte counts. Median frame times varied between 16.8 and 33.3 ms before and between 33.1 and 33.2 ms after. The longer warm-up trial averaged 33.9 ms before and 30.8 ms after. These short samples do not establish an FPS gain. The standing view added one draw call and 40,716 triangles for 377 patches.

## Model credits

Players can select Credits on the title screen or in the pause menu. Back and Escape return to the screen that opened the credits. The ten Sketchfab entries in `src/ui/credits.ts` link each model, creator and individual licence. See the [asset manifest](public/assets/MANIFEST.md) for the source records and adaptation notes.

### Madhavan, Suma and the Lotus Temple

Madhavan uses Kalakar’s character at the village fork. Suma uses the saree model at the market tea stall. Both use their existing walkers, dialogue, collision and save indices. The game drives gestures and movement in place of the showcase clips. The elder uses 15 pose joints derived from the original 497 control and deformation joints. The sari retains the original skeleton, including its extra forearm joints.

Run `node_modules\.bin\tsx.cmd scripts/import-temple.ts "$HOME\Downloads"` in PowerShell to regenerate these adaptations from the four named downloads using the existing tools and Python with Pillow. The original files remain in Downloads. The private Suma module `src/life/suma.local.js` is ignored by Git. A local Vite build includes this module when present, so keep that build private. A clean checkout without the module loads the previous Suma model. The wall relief is restricted to noncommercial use. Review these two licences before public deployment.

The carved gate reuses one shaft and bracket pair four times and keeps the central walking route open. The reliefs share one set of texture maps that load within 50 metres of the gate. The stage puzzles and their marker positions remain unchanged. `tests/temple-art.test.ts` checks the fitted gate, relief clearance and actor movement. `tests/journey-world.test.ts` checks the entrance and pillars against the walking controller.

## Arjun's home and three village residents

The starting house uses the supplied Indian House Old exterior at the original plot. The importer removes the duplicate fence and yard, opens the closed front door and fits the veranda to the garden path. The bedroom, cabinet puzzle, bed, bicycle and gate remain in place. The room has its own collision walls, roof camera planes and open green doors. The warm limewash and green trim complement the original tile roof. The banana clumps behind the room have extra clearance for their leaves.

Leela, the flower grower, wears a saffron drape and patterned skirt with a plum blouse. Fathima, the tailor, wears a rose kurta. Nikhil, the spice merchant, wears a teal shirt and an ivory dhoti with a gold border. The runtime colours in `src/render/villageColours.ts` preserve the imported texture maps. The existing villagers retain their identities, routes, dialogue and save indices. The supplied rigs have no clips. They use the game's walking and conversation poses, with a free hand for gestures while carrying baskets. Clothing follows skin weights without cloth simulation. The dhoti and body needed different bind transforms, and the patterned skirt retains its original geometry to avoid stretching the textile pattern.

The optimized files total about 9 MB. The two women share a single GLB. If an asset fails to load, the game logs a warning and uses the original house or corresponding villager. See the [asset guide](public/assets/README.md) for the import commands and [manifest](public/assets/MANIFEST.md) for attribution.

The production build and all 115 tests passed. Chapter I and village navigation tests use the fitted house. Additional tests check the open passage, side and rear walls, roof coverage, skinning, actor height and gestures. Chrome checks covered the bedroom and veranda, bicycle mounting and dismounting, and conversations with all three villagers. Dense foliage can still obscure an outside camera behind the house.

## Arjun · Indian Teenager

Arjun now uses the head, eyes, eyelashes, neck, forearms and hands from Pixel_Monster’s *Indian Teenager*. The original olive overshirt, T-shirt, cargo trousers, boots, watch and leather backpack remain on the existing 13-bone gameplay rig. The importer fits the lower neck to the collar and the arms to the rolled sleeves. The face has a fixed expression. The hands use a grip morph that follows the bicycle mount and dismount animations.

The swept hair, short beard and moustache share one mesh attached to the head bone. `scripts/arjun-hair.ts` places curved strips on the fitted surface and builds a 256 × 256 strand texture. The original face geometry and maps remain intact. Individual beard clumps can be visible at close inspection zoom.

The [asset guide](public/assets/README.md) covers rebuilding the character. Repeated exports produced identical files. Meshopt reduced the updated GLB from 4,861,424 to 3,108,144 bytes. The production build and all 113 tests passed. Chrome checks covered multiple angles and mounting and dismounting the bicycle.

## Earlier supplied models · Meera and the spice market

- **Meera** wears a red sari and a darker red blouse. She walks between the garden lane and the village fork near the first village objective. Approach on foot and press F. Choose 1 or 2 to talk about childhood, then F or Esc to leave. Her recollections change after the second map fragment and the ending. J → Subtitles selects English or Malayalam. Her village conversations are optional through Chapter VI. She joins the investigation in Chapter VII.
- **Indian post box** stands at the roadside corner of Nikhil’s spice stall. It is decorative only. Its original eight parts are drawn as one 1.32 m prop, seated just below the terrain surface with contact shading and the existing shadow settings. It loads within 52 m of the player. It has no interaction, quest or collision registration.
- **Previous Arjun model** used a fitted game mesh with a separate head and neck because the original Tripo GLB was unavailable. The supplied male FBX is a static base mesh with separate eyebrows. Its archives lack a matching skin and eye texture set, rig and explicit licence. Neither the FBX nor those textures were added to the game.

### Asset handling

The [asset manifest](public/assets/MANIFEST.md) lists authors, originals, adaptations and licensing. Both GLBs specify CC BY 4.0. The female model depicts a real person. Separate likeness rights have not been verified for public release.

| Asset | Supplied bytes | Shipped bytes | Adaptation |
| --- | ---: | ---: | --- |
| Indian post box | 11,316,092 | 858,996 | Converted the previous specular/glossiness material to painted metal with roughness derived from gloss alpha. Retained albedo and normal detail at reduced resolutions. |
| Meera | 7,313,032 | 3,113,596 | Preserved the 74-joint skin, ten meshes, UVs and 1K head maps. Recoloured only the fabric atlas, reduced secondary textures and encoded the geometry with Meshopt. |

Meera loads after the first frame. The supplied model has a T-pose with no animation clips or facial blend shapes. The game drives the actual bones with breathing, weight shifts, short steps linked to distance travelled and conversation gestures. The sari follows the exported skin weights without cloth simulation. No lip-sync or substitute model is used. A missing model is logged, and its interaction and collision are disabled. Her meeting flag follows the twelve original flags, keeping existing save indices intact.

The optimized files ship with the project. Only re-importing requires Python with Pillow and the existing glTF Transform and Meshoptimizer tooling. Use `npx tsx scripts/import-village.ts postbox "path/to/indian_post_box_old__free.glb"` or `npx tsx scripts/import-village.ts meera "path/to/anushka_shetty_3d_model.glb"`. The original actor export command skips Meera.

### Validation

The production build and 111 automated tests passed. Vite still warns about large Three.js, navigation and physics chunks. Separate Chrome checks covered the box, first and repeat conversations, both subtitle languages, and Meera’s walking and speaking poses. Arjun’s inspector was checked in 45° increments around the full head. The source and compressed actor tests cover neck attachment, pose changes, normals, UVs and texture retention. The existing six-chapter quest tests ran without adding Meera as a prerequisite. In the production build a test save with the original twelve meeting flags loaded successfully, and talking to Meera saved her new flag. The post box loaded on approach to the market.

[Arjun, front](docs/screenshots/explorer/rounded-front.png) · [Three-quarter](docs/screenshots/explorer/rounded-angle.png) · [Profile](docs/screenshots/explorer/rounded-profile.png) · [Meera in red](docs/screenshots/meera/red-sari.png) · [Meeting Meera](docs/screenshots/meera/meeting.png) · [Malayalam dialogue](docs/screenshots/meera/malayalam.png) · [Market placement](docs/screenshots/meera/market.png) · [Post box detail](docs/screenshots/meera/post-box.png)

## Chapters I–VI · The Forgotten Past

Choose **New game · A Forgotten Morning** on the title screen. Enter continues an existing save if one is present. The special Vite `?start=...` URLs are still classic development previews with saving disabled. Use the root URL to play the expansion.

### Playing

| Input | Action |
| --- | --- |
| WASD, Shift, Space | Walk, run, jump. Dismount to talk or inspect. |
| F | Interact, advance the first dialogue choice or skip a cinematic. Use 1 or 2 to choose, or click the buttons. |
| J | Field notes, English or Malayalam story subtitles, village work and memory replays. Track story removes a job guide and custom pin. |
| I | Quest items and supplies. Use Find the shop to mark Nikhil at the spice market. |
| M | World map, manual markers and fragment assembly. Use Reset to try a different seal order. |
| E | Mount or park the bicycle after purchase. |
| L, R | Toggle a light. Inside Stone Hollow, R returns to the current safe point or exits after the fifth find. |
| Esc | Close the current page or pause for manual saves, backup recovery, import and export. |

The story is playable with an empty purse. A selected job shows beneath the main objective and temporarily redirects the waypoint. Jobs pay once. Coconuts and firewood pay ₹150 each, groceries ₹100, the harvest and fishing net ₹200 each. The total is ₹800. The bicycle costs ₹650, flashlight ₹150, lantern ₹100 and fritters ₹40. Each is sold once. Spending more than ₹150 on other goods leaves too little for the bicycle. The lamp by the waterfall is free if you have no light.

### Route and puzzle checks

<details>
<summary>Show locations, answers and ending spoilers</summary>

1. **A Forgotten Morning** — Wake, cross the rug, talk to Leela, take the bag at the wardrobe and the journal at the desk, then leave via the veranda. Walk up the village lane.
2. **Father’s Secret** — Visit Madhavan at the fork. Return to Krishnan’s desk, examine the photograph and note, and slide the sunset painting. The photograph gives two palms, three boats and seven birds. Enter **237** and take the house fragment.
3. **The Forgotten Temple** — Read the inscription and trace the marks around the courtyard. Dawn opens the flower and the river carries the petals. Set **Sun → Lotus → Wave**. Enter the east archive for the second piece.
4. **Secrets Beneath the Water** — Find Ravi, gather coir and resin, repair the canoe and board on foot. Examine the register inside the fishing hut. Choose the **Float** to open the drawer. Read the letter and collect the third piece. Return from the jetty. If you leave early, Ravi’s landing still offers passage.
5. **Beyond the Mist** — Speak to Anju and Jose on the tea path. Enter the bungalow from the south. Read the register and all three diary pages. The last page supplies the brass key. Interact with the safe and take the fourth piece.
6. **The Hidden Cave** — Stand between the cairn and the rock ring at Upper Falls. Press F to cross the rocks, then wade into the spray. If you have no light, climb back at the rocks and collect the lamp on the cairn. Return through the spray. Read the threshold. Step on **Moon → Lotus → Wave**. Walk around the middle plate between Moon and Lotus. Turn the next seals in order of ray count, **Lotus → Wave → Moon**. Search the pack for the compass and final piece.
7. **Map assembly** — In M, assemble **House → Wave → Lotus → Lantern → Tea leaf**. Join the map. The eastern forest location appears on the atlas. Skipping the closing shot still leaves the world and outstanding jobs available. Open the treasure map again to begin Chapter VII.

</details>

### Implementation and save compatibility

- `src/story/chapters.ts` defines the ordered objectives, inscriptions, lock answers, subtitles and memories. `Journey.ts` enforces the sequence. `VillageTrade.ts` calculates the purse from paid jobs and purchases. `QuestRuntime.ts` resolves nearby interactions, transit, checkpoints and plates. `Memories.ts` directs the existing camera and scene doubles.
- `src/world/regions/{errands,storySites,camps,underfall}.ts` add props, doors with movable Rapier colliders, a canoe using the existing hull, the island hut, estate and cave equipment. Only the bungalow footprint is masked from existing grass after sampling. The renderer and character assets are unchanged by this expansion.
- `src/main.ts`, `ChapterOne.ts`, `VillageLife.ts`, `Bicycle.ts` and `Soundscape.ts` integrate the journey with movement, Recast residents, purchasing and audio. `src/ui/journey.ts`, `fragments.ts`, `journey.css` and existing story, HUD, session and atlas views reuse the field book and instruments.
- `src/story/Saves.ts` writes to `kerala.progress.v2.*`. Original `kerala.progress.v1.*` slots are read-only. The grandfather story starts with bicycle access and has different quest flags, so it resumes as **Classic journey** instead of guessing a point in the new story. Use a new game for Krishnan’s story. Export a checkpoint before replacing a newer autosave or backup.
- Completed step IDs determine permanent inventory, solved puzzles, discovered map entries and memories. Checkpoints include work, purchases, tracked job, light, language, island, plate sequence and failed attempts. Save validation checks the ordered prefix, wallet arithmetic, purchases and required tools. The portable JSON wrapper remains version 2. Loading resumes after a completed beat. Scene playback, half-entered dials and unconfirmed map layouts are transient.

### Checks and limitations

- Before implementation, 93 tests passed. Chrome checks covered the existing opening, free movement, jumping, cycling, elder, box and save/reload. The 107-test suite now includes `tests/journey.test.ts` and `tests/journey-world.test.ts`. Run `npm.cmd test` and `npm.cmd run build`. Both passed. The existing Three.js, physics and navigation chunks still trigger Vite’s size warning.
- A Chrome development run used test-only positioning between objectives and real keyboard and page interactions. The run reached all five memories and the ending at ₹0 with no jobs or purchases, reloaded, replayed a memory, completed the five jobs, bought and rode the bicycle and restored its parked coordinates and ₹150. The test also returned early from the island, reboarded, tried a wrong plate and used recovery. No QA hooks ship in the game.
- Separate checks against Vite’s production preview loaded all 19 GLBs, watched the opening through to player control, walked to Leela, saved and reloaded, and checked subtitle selection. A test checkpoint at the last puzzle verified map assembly, the unskipped ending and reopening the atlas.
- Rapier tests drive movement through the new doors, hut and bungalow, over the falls crossing in both directions and through the actual plate sequence. The first walking test caught a blocked approach at the boulder ring. The F crossing now connects the two accessible sides. Checkpoint and portable-file tests cover each objective boundary, rejected invalid progress and retention of the original v1 save. A continuous manual walk over every metre of the six chapters has not been performed.
- One short stationary sample after the ending in headless Chrome on Intel Iris Xe, 842 × 528 viewport, measured 16.6 ms median and 16.9 ms p95 across 25 animation-frame intervals. The renderer reported 46 calls, 327,010 triangles, 189 geometries and 49 textures. The browser reported about 160 MiB of JS heap. These are single-view diagnostics. GPU memory, other browsers, mobile performance and long-session stability remain unverified.
- The crossing follows a short fixed canoe animation. The waterfall passage connects to the existing Stone Hollow by a cinematic transition. Flashbacks reuse a villager for Krishnan and a scaled Arjun for the childhood shot. The equipped backpack remains part of the preserved character mesh before the pickup unlocks the quest item. Story and job dialogue have English and Malayalam subtitles. Menus, written clues and older incidental conversations are in English. Audio uses the existing synthesized sound system, with no new voice recordings.

### Gameplay captures

[A Forgotten Morning](docs/screenshots/journey/opening.png) · [Leela](docs/screenshots/journey/leela.png) · [Market shop](docs/screenshots/journey/market.png) · [Temple memory](docs/screenshots/journey/mem2.png) · [Canoe crossing](docs/screenshots/journey/boat.png) · [Stone Hollow](docs/screenshots/journey/plates.png) · [Map assembly](docs/screenshots/journey/map.png) · [Ending](docs/screenshots/journey/ending.png) · [Final atlas](docs/screenshots/journey/discovery.png)

## Arjun · Facial inspection

Run `npm.cmd run dev` and open `/inspect.html` on the Vite server. [Preview the inspector](docs/screenshots/explorer/inspection.png). Drag to orbit, scroll or pinch to zoom and right-drag to pan. Switch between face and full-body framing. Still, idle, walk, run, jump and cycle show the actual player mesh. Jump shows the airborne pose and cycle drives the leg and arm targets without spawning the bike. Clay, normals and wireframe isolate geometry from the painted details. The page is separate from the game and excluded from production.

**Compare Tripo video** opens the four-second, 1080-square showcase from a local file. It stays in a separate video element. The five camera presets seek to approximate matching angles. The head turns about 24° relative to the torso, so full-body comparison uses a different offset. Zoom and elevation are free on the model side. The MP4 cannot supply depth, a bind pose, texture maps or information about the source mesh's normals.

| View | Video frame | Observation |
| --- | --- | --- |
| Front | 112 | The in-game brow and beard are heavier and the eyes more open. |
| Three-quarter | 7 | The cheek and jaw are squarer. Most eyelid and beard detail vanishes in clay mode. |
| Profiles | 22 and 82 | The hair and ear outlines differ, and a hard edge remains under the jaw. |
| Rear | 52 | The nape and hair silhouette are more angular in the game. |

The project's fitted GLB uses a 414 × 201 head region in a shared 1024² atlas. The original Tripo GLB was unavailable, so the comparison cannot diagnose a defect in that source. No new face was generated. At the time of this inspection the project GLB was unchanged. The subsequent jaw and profile adjustments are described above. Only the tagged olive explorer receives angle-weighted head normals, a slight resting chin lift and forward neck pose, a spine-to-head weight transition, and linear colour corrections confined to the neck and hands. The neck and head remain separate surfaces. The in-game lighting, weather and camera settings are unchanged.

The regression tests in `tests/explorer.test.ts` check the source and Meshopt builds for unchanged vertex coordinates, UVs, texture binding, unit normals, continuity at duplicate vertices, and neck attachment throughout the five poses. They also check that a different model retains its material opacity through camera fades.

## Arjun · Olive explorer

[Before](docs/screenshots/explorer/face-before.png) | [Corrected face from six angles](docs/screenshots/explorer/face-after.png) | [In-game front view](docs/screenshots/explorer/arjun.png) · [Walking](docs/screenshots/explorer/pack.png) · [Cycling](docs/screenshots/explorer/cycling.png) · [Rebuild the asset](public/assets/README.md)

Arjun now wears the olive overshirt, cream tee, cargo trousers, watch, hiking boots and brown backpack seen in the supplied Tripo turntable. Tripo requested a paid upgrade for the original GLB export. The playable character is a new fitted mesh with a 1024-square atlas projected from four views of the MP4 and the matching olive explorer portrait. The original three-quarter projection displaced the eyes and mouth. The corrected head aligns both eyes, nose and lips to the portrait, blends at the temples and models each ear on the same continuous surface. The facial expression remains fixed. Fine facial details, finger poses, lighting in the fabric and surfaces hidden by the backpack are approximate. See the [manifest](public/assets/MANIFEST.md) for usage limitations.

- The 21,120-triangle model uses one skinned mesh, 13 existing bones and the four existing motion clips. Meshopt packaging reduces 1,025,676 bytes to 525,332. The procedural fallback has a matching colour palette. Villagers and saved progress are unchanged.
- The production build and 90 tests passed, including face projection, skin weights, atlas metadata, source and compressed rig animation, grip positions and pedal contact. Node tests substitute a texture object for browser-only JPEG decoding. Chrome playtests covered the real embedded texture, walking, jumping, cycling, dismounting, Madhavan, box discovery and a production save reload.
- Use `?start=lane` for a front view or `?start=concept` for the rear view in development. Scroll in for a closer look. These previews disable saves. Earlier phase notes show previous versions of Arjun.

## Phase 8 · Vellara cinematic pass · 20 December 2026

[Five before-and-after comparisons](docs/visual-comparison.html?pass=cinematic) · [Measurements, test method and remaining issues](docs/CINEMATIC.md) · [Asset manifest](public/assets/MANIFEST.md)

Work on `codex/vellara-cinematic` began from `e02beea`. The lane and garden were captured first. Subsequent checks covered the backwaters, tea hills, temple, falls and ruins. Use `?start=concept` on the Vite development server for the 19 m bicycle view or `?fixedSun&start=concept` to freeze the climate at 08:37. Development previews disable progress saves.

- Updated all 13 actor GLBs with fitted head and hand surfaces, new portrait details and revised clothing. Added a reach gesture to story and treasure interactions. Kept the existing skeletons, story data, controls and bike poses. Distant residents load after the first draw.
- Added layered planting, worn paving, hibiscus, roots, leaf litter, weathered building surfaces, temple relief, fine tea shoots, wet stone, animated water slopes and spray. Leaf litter, roots and hibiscus now draw only nearby instances. A cycling check caught ferns growing in the asphalt. The road mask now excludes them.
- Added six advanced graphics overrides and optional screen-space ambient occlusion. Legacy preferences and portable progress remain compatible. No dependency changes.
- Production build and 89 tests passed. Chrome checks covered the opening, cycling, dialogue, discovery, Chapter II checkpoints, weather, preset switching, save recovery and portable saves. All 19 GLBs loaded in production. The comparison viewer passed five image-pair checks, keyboard adjustment and mobile layout.

Medium averaged 37.3 FPS in the lane and 47.6 FPS at the garden on Iris Xe at 1162 × 644. Ultra fell to 20.8 FPS in the garden. Use Medium or Low here. The game still has stylized characters and procedural scenery. See the measurement notes for the remaining differences from the reference.

## Phase 8 · Vellara landscape and character pass · 20 December 2026

[Compare six camera positions](docs/visual-comparison.html) · [Frame times, draw calls, GPU memory and limitations](docs/LANDSCAPE.md) · [Asset sources and adaptations](public/assets/MANIFEST.md)

Started at Arjun’s Garden and Vellara Hills. Captured matching views before changing the rendering, checked walking and bicycle use, then expanded the work to the rice terraces, forest, and uplands. The development previews now include `?start=lane`, `?start=hills` and `?start=paddy`. The game still uses Three.js, Rapier and Recast. No package changes were needed.

- Added two locally served Meshopt GLBs using glTF Transform, instanced wind-blown vegetation, per-distance foliage budgets, and camera culling for small garden props. Grass placement uses the same painted bend data as the asphalt.
- Added irrigated soil and rice rows, finer palm leaves and banana blades, weathered rocks, northern erosion, broken-up dirt paths and height-dependent haze. Adjusted the HDR, hemisphere and sun balance. The pause menu can toggle ground ambient occlusion independently of actor contact shadows.
- Re-exported the original Arjun with revised head and hair proportions, garment folds, a shaped pack and a rolled sleeping mat. The 13 bones, clip names, controls, story and save formats are preserved. The production model is 530,936 bytes.
- The production build and 85 automated tests passed. Isolated Chrome checks covered walking, cycling, the elder and box, inventory, puzzle checkpoints through Chapter II, weather, all four presets, manual save, autosave fallback, export, import and recovery. The production build loaded all 19 GLBs. The comparison viewer passed keyboard, mobile layout and image dimension checks.

Medium measured 46.1–59.7 FPS across six short Iris Xe samples. Submitting fewer draws in each view improved the garden result, but the home lane and paddy path remain slower than before. Use Low for smoother play on this hardware. See the measurement notes for remaining visual and performance issues.

## Portable saves

During play, press **Esc → Export save** to download the current checkpoint as JSON. At the title, **Settings → Export continue save** downloads the autosave or falls back to the manual save. Copy the file to another device and choose **Import save** in either menu. Check the chapter and date before confirming. File transfer is local and requires no account. Graphics, audio and control preferences stay on each device.

Import replaces the autosave and immediately resumes play. **Restore backup** swaps the current journey with the previous one when available. There is one recovery slot, separate from the manual save. Export any older backup you want to keep by restoring it and exporting before another import. Imports require writable browser storage. During play, wait for solid ground and finish mounting or dismounting. Development landmark previews disable these controls.

The local checkpoint schema and storage keys remain v1. The [portable codec](src/story/portable.ts) accepts bare v1 checkpoints and wraps them as v2 files with a game identifier, file version and checkpoint. New migrations should advance one version at a time and include fixtures for every supported source format. Files over 128 KiB, unknown versions and invalid checkpoints are rejected before confirmation. The existing checkpoint validator checks world bounds, puzzle dependencies and journal text. Chrome production checks covered download, invalid input, cancellation, import from play and title, recovery and manual save preservation.

## Production performance review · 19 December 2026

[Browser results, bundle sizes and reproduction steps](docs/PERFORMANCE.md) · [Raw frame intervals](docs/performance/iris-xe.json)

Profiled the production game on Chrome, Edge and Firefox using the laptop’s one physical GPU, Intel Iris Xe. The first title draw accounted for 47% to 63% of initial startup. Total time to title ranged from 13.70 to 32.29 seconds, including world generation. The previous short garden sample did not establish sustained frame pacing. A CPU-only SwiftShader check ran at about 0.2 FPS.

Added fixed startup marks and optional browser and bundle reports. The initial JS chunks total 3.93 MB raw or 1.33 MB with gzip. Rapier accounts for 62% of that gzip estimate. Physics and navigation initialize in parallel with asset loading. The review prioritizes the first draw, world setup and asset lifetime before considering a packaging change. No gameplay logic, save format, engine dependency or Vite warning threshold changed.

## Phase 8 · Graphics overhaul · 19 December 2026

[Arjun's Garden before](docs/screenshots/overhaul-before.png) · [Same camera after](docs/screenshots/overhaul-garden.png) · [Backwaters](docs/screenshots/overhaul-backwaters.png) · [Tea Hills](docs/screenshots/overhaul-tea.png) · [Upper Falls](docs/screenshots/overhaul-falls.png) · [Canopy Trail](docs/screenshots/overhaul-forest.png)

### Art and gameplay

- Started at the garden gate. Replaced the flat lawn and worn path with blended turf, gravel, dirt, rock and wet mud. The painted lane, bridge approaches, foundations and puzzle locations keep their original coordinates. Filtered the height field away from these sites so Rapier and rendering follow the same slopes. Extended the northern ridges and kept the horizon visible through layers of haze.
- Extended the temple gate trim slightly beyond the red wall to prevent flicker. The houses share terracotta, timber and cracked plaster materials. The garden now has bed borders, periwinkles, ferns and lanterns. Door panels, glazed windows, furniture and small household objects add detail inside. Preserved door clearances and the painting interaction.
- Instanced leaf clusters, coconut palms, banana plants, bamboo, tea shoots and ground cover use seeded variation, wind and distance limits. The river has rippled sky reflections, stones, reeds and floating plants. The waterfall has irregular rocks, ferns and spray.
- Arjun and twelve villagers use original weighted GLBs with runtime joint controls. Arjun retains his clothing and backpack. His stride follows distance travelled, and gestures blend with the existing idle, jump, wake-up and cycling poses. The villagers still follow their Recast routes.
- [Asset sources and licences](public/assets/MANIFEST.md) cover the local Poly Haven and ambientCG materials, sky and props. [Import instructions](public/assets/README.md) describe the existing glTF Transform and Meshoptimizer tools, including static Tripo exports. No Tripo art was supplied. The character rigs and most structures are project-built. No dependencies were added.

### Rendering and performance

Albedo uses sRGB. Normals and roughness use linear data in a second WebP sheet. Each of twelve layers has its own mip chain. HDR sky lighting complements the moving sun. Limiting the sky hotspot fixed glare on the riverbanks. ACES filmic tone mapping, anti-aliasing, soft shadows, ground occlusion and instanced contact shadows apply to the 3D scene. Ultra adds a graded HDR pass with highlight bloom when floating-point colour buffers are supported. The interface stays separate.

Tested on Intel Iris Xe in Chrome WebGL 2 on Windows. The paired garden captures are at 08:03 in clear weather, with the default camera and a 1162 × 644 viewport. The earlier Balanced setting and current Medium use the same drawing resolution here. Low reduces resolution and draw distance. High and Ultra increase resolution and detail. Their results are from switching presets without moving the player, so the clock and nearby villagers advance slightly.

| Garden sample | Draw buffer | Calls | Triangles | FPS | Median ms | p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Before, Balanced | 1162 × 644 | 250 | 928,097 | 59.9 | 17 | 19 |
| Low | 871 × 483 | 140 | 617,065 | 59.8 | 17 | 18 |
| Medium | 1162 × 644 | 199 | 851,562 | 60.0 | 17 | 19 |
| High | 1347 × 747 | 209 | 883,453 | 55.2 | 18 | 22 |
| Ultra | 1464 × 811 | 210 | 883,455 | 44.1 | 23 | 26 |

The garden used 20.4% fewer draw calls and 8.2% fewer submitted triangles at matching resolution. Medium is the starting point for this laptop. Low gives more headroom. The samples are short and frame pacing varies with browser scheduling.

To repeat the measurement, run `npm.cmd run dev`, open `/?start=garden` on the printed local URL and wait until the garden is playing. Keep the camera still and DevTools undocked. In the browser console run the following command.

```js
await (await import('/scripts/measure-world.js')).measureWorld()
```

The [measurement script](scripts/measure-world.js) counts WebGL submissions including shadow passes and instances on frame 61. It calculates FPS from the sum of 120 animation frame intervals rounded to milliseconds. This explains small deviations around the display refresh rate. It restores the canvas methods afterward and stays out of the production bundle.

| Medium view | Calls | Triangles | FPS | Median ms | p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Home | 167 | 730,611 | 59.9 | 17 | 20 |
| Backwaters | 172 | 674,911 | 59.7 | 17 | 20 |
| Vellara Bridge | 152 | 617,240 | 59.8 | 17 | 19 |
| Canopy Trail | 114 | 485,180 | 59.9 | 17 | 19 |
| Upper Falls | 80 | 441,687 | 59.8 | 17 | 19 |
| Tea Hills | 73 | 446,015 | 60.4 | 17 | 22 |
| Lotus Temple | 121 | 506,861 | 60.0 | 17 | 20 |
| Stone Hollow | 92 | 459,483 | 59.9 | 17 | 19 |

Added near-field leaf clusters after inspecting the Tea Hills. In that view they increased submissions from 68 to 73 draws and from 378,965 to 446,015 triangles. The median remained 17 ms and p95 rose from 19 to 22 ms. Rechecking the garden and temple after this change showed unchanged draw and triangle counts. The repeat samples measured 59.0 and 58.5 FPS respectively.

### Verification and limits

- `npm.cmd run build` passed, including TypeScript and Meshopt packaging. Production Arjun went from 1,207,692 to 525,896 bytes. `npm.cmd test` passed **81 of 81 tests**. New assertions cover skinning and bone weights, nested static GLB materials and transforms, contact shadows and palm detail levels. In the sampled stance intervals the planted foot moved less than 12 mm at steady 3 and 6 m/s on level ground.
- Used isolated Chrome profiles and development checkpoints for the opening, tutorial, bike ride, elder conversation, painting, hidden box, temple, inventory combination, seals, treasury and restored chart. Checked map pin persistence, audio controls, rain at night, [morning mist](docs/screenshots/overhaul-mist.png), [sunset](docs/screenshots/overhaul-temple.png), manual and automatic saves and recovery from a corrupt autosave. Continuous route coverage comes from the simulation tests. Production preview served all 17 GLBs and restored the saved objective after a reload.
- The art still has stylized faces, trees and distant mountain silhouettes. Foliage switches detail at distance. Slopes, sharp turns and transitions can still cause foot drift or clipping. Water reflects the environment sky and uses moving normals. It does not mirror nearby objects. Occlusion combines baked texture detail, a ground map and character shadows.
- Vite still flags large engine chunks and the physics library emits an initialization deprecation warning. Sustained frame pacing on the event hardware remains unverified.

The following section records the earlier Phase 8 pass. Its timings, assets and test totals predate this overhaul.

## Phase 8 · Visual quality and gameplay refinement

[Garden](docs/screenshots/phase8-garden.png) · [Backwaters](docs/screenshots/phase8-backwaters.png) · [Temple](docs/screenshots/phase8-temple.png) · [Tea Hills](docs/screenshots/phase8-tea.png) · [Stone Hollow](docs/screenshots/phase8-chamber.png)

### Changes to the playable world

- The reference map places home in the southwest, the sea to the west, canals in the northwest, rice and the temple in the centre, tea to the north, the falls and cave to the northeast and ruins under eastern forest. Kept the existing region coordinates, doorways, bridge decks, NPC routes and puzzle triggers. Added a rideable fork from Falls Ridge at (31, −100) south to the eastern temple loop at (24, −81). The quest hint now explains the return route. The road mask leaves the garden entrance clear, follows the market bend and fades into the bridge ramps.
- FastNoiseLite shapes the higher northern ridges away from the paths. Continuous hedges follow the plantation contours. The same generated leaf texture shades the canopy and tea. Mountain colours fade in layers while the western horizon stays open. Wind and current patterns break up the river surface. Upper Falls adds a single batch of drifting spray.
- Timber trim, shutters, roof finials, weathered walls, houseboat panels, flower garlands and brass bells give each stop a clearer silhouette. Stone Hollow has an irregular rock passage, and a stepped lintel and vines frame the ruins. The new [nilavilakku](public/assets/README.md) uses an original Meshopt-compressed GLB with brass and emissive wicks. Nearby lamps share two instanced draws. The collectible retains its separate transform.
- Arjun shifts weight into a turn, settles on landing and balances his head when cornering. Steering eases at speed. The bike coasts with slope, drag and rolling resistance. The camera looks ahead on bends and follows the incline, with manual orbit taking priority. Existing saves keep their schema. When terrain height changes, loading lifts a buried player and resamples the bicycle’s wheel contacts.
- The renderer shares vertex data between 16 individually culled terrain patches. Each patch derives its own bounds from the height field. Distant palms use simpler fronds, and grass, rice, forest and shadows have distance limits. The gameplay simulation still uses the full terrain. No packages or external asset licences were added.

### Regression and rendering checks

Before editing, ran the 72 existing tests and an isolated headless Chrome playthrough on Windows. The continuous travel tests exercise the routes between quest locations. Chrome used development starts for the separate chapters and interaction checkpoints. The original captures showed repetitive tree crowns, simple shop fronts, unmarked dirt roads, a boxy cave and regular ripples on the water.

After editing, `npm.cmd run build` and **77 of 77 tests** passed. The new checks cover the compressed lamp, painted lane alignment, terrain bounds and palm detail, a ride from a stale saved height along the ridge, freewheeling and camera pitch. Chrome exercised the title, wake-up, movement, sound controls, weather, manual and automatic saves, map pin, corrupt-autosave fallback, mounting and dismounting, Madhavan’s conversation, painting, box, temple, inventory combination, seals, treasury and restored chart. All browser tests used temporary profiles.

Checked on 19 December 2026 using Chrome WebGL 2, Balanced at 1162 × 644, clear morning. For each `?start=` development view, counted the WebGL draws and submitted triangles including shadows on frame 13 of a 24-frame sample after loading. The last column gives the median requestAnimationFrame interval in milliseconds, rounded to whole milliseconds. Timing varies with browser scheduling.

| View | Triangles before | Triangles after | Draws before → after | Median ms before → after |
| --- | ---: | ---: | ---: | ---: |
| `garden` | 1,133,940 | 928,097 | 256 → 250 | 24 → 16 |
| `home` | 909,296 | 745,543 | 197 → 198 | 36 → 16 |
| `market` | 871,068 | 644,041 | 211 → 207 | 25 → 17 |
| `bridge` | 809,296 | 614,165 | 207 → 202 | 16 → 17 |
| `backwaters` | 981,434 | 783,499 | 245 → 232 | 18 → 19 |
| `tea` | 549,293 | 392,278 | 90 → 95 | 18 → 17 |
| `falls` | 545,272 | 406,216 | 89 → 94 | 21 → 17 |
| `temple` | 708,133 | 524,883 | 140 → 143 | 17 → 17 |
| `chamber` | 576,652 | 466,718 | 98 → 106 | 17 → 17 |
| `ruins` | 607,613 | 488,829 | 123 → 128 | 17 → 17 |
| `fields` | 658,048 | 457,480 | 160 → 157 | 17 → 17 |
| `coast` | 660,666 | 480,329 | 116 → 116 | 17 → 17 |
| `forest` | 615,775 | 489,650 | 113 → 120 | 20 → 17 |

The mean triangle count fell from 740,499 to 570,902 per sample (22.9% fewer). Average draw calls changed from 157.3 to 157.5. The chamber has extra draws for details. The backwaters took 1 ms longer in this sample. An earlier 24 ms median at Upper Falls fell to 17 ms in each of three repeat samples.

Also checked the rice fields in rain on Performance, Vellara Bridge in mist on High, the temple at sunset and the garden at night. Blocking the lamp GLB still produced a playable temple with the built-in lamps. The packaged game served both GLBs and restored a save after reloading. In the final weather check, distant ridges now blend into mist and rain. Three longer 120-frame samples at Upper Falls each measured a 17 ms median frame interval, with 95th percentiles of 21, 19 and 19 ms.

### Remaining work for GameNight ’27

- Validate continuous play on the event machine at its display resolution, including a long ride through rain and sunset. These short headless samples cannot establish sustained FPS, input latency, thermal stability or speaker balance.
- Arjun was the only supplied GLB. Buildings, bicycle, boats, most vegetation and villagers are still stylized procedural models. Tea rows and trees can repeat up close. The far ridges are scenery beyond the playable terrain. Check transitions between palm detail levels and foliage clearance when orbiting close to branches.
- The build still reports large JavaScript chunks. Rapier emits its existing initialization deprecation warning during tests. Check cold load time on the venue network before the event.

## Phase 7 · Final polish

Checked 19 December 2026 on Windows with Node 22 and Chrome WebGL 2. Both chapters run in the same world. The new title screen uses the bedroom camera. The game waits for input there, so leaving it open does not advance the clock, villagers or tutorial.

[Title screen](docs/screenshots/continue.png) · [Settings](docs/screenshots/settings.png) · [Sunset](docs/screenshots/sunset.png) · [Night](docs/screenshots/night.png) · [Rain](docs/screenshots/monsoon.png)

### Start, save and continue

- **Enter** starts a new game on first launch. When a valid save exists, **Enter** chooses **Continue game**. **New game** asks before replacing the autosave. The manual slot stays intact.
- **Esc** opens the pause menu during exploration. **Save game** writes a separate manual checkpoint. **Load save** restores it. From the title screen use **Settings → Load save** to choose that slot. **Return to title** leaves the autosave available.
- The game autosaves on chapter and puzzle changes, mounting or parking, waypoint and weather changes, at 15-second intervals during play, on pause and when leaving the page. It waits for stable ground or a seated rider. During a jump or mounting transition, the last stable checkpoint remains available. Riding resumes at rest. A partially moved door or chest settles into its unlocked state.
- Both slots retain Arjun’s position, facing, camera, bicycle, story, items, journal, puzzle state, map pin, time, weather and which villagers he has met. Villagers restart their routes. Dialogue and unfinished seal combinations reopen from the last completed step.
- Saves use this browser’s local storage for the exact site, including port. Use the same address and browser profile to continue. Clearing site data removes the saves. Private browsing or storage restrictions may prevent saving. There is no cloud sync. Development landmark previews disable saving to keep test progress separate.

### Weather, graphics and sound

- The world clock runs through a full day in 24 minutes of simulated play. Daylight (06:00–18:00) lasts 18 minutes and night lasts 6. The clock pauses with the field book or pause menu. Weather and save timers still use elapsed play time. The box discovery holds sunset until the lotus is solved. At other times **Esc → Time of day** jumps to sunrise, noon, sunset or night. The clock then continues.
- Click or tap the scene or dialogue text, or press Enter (including the numeric keypad), to advance one line. Timed memories keep their automatic playback and separate Skip control. Reply lists, puzzles and the ending choice require an explicit selection. Switching language keeps the current line.
- **Weather** defaults to **Auto**. Conditions change every 105 seconds and blend gradually. Choose **Clear**, **Mist** or **Rain** to override the cycle. The chosen mode is part of each save.
- The sky, sunlight, fog, distant ridges, stars, moon and nearby warm light respond to time. Rain darkens soil and creates patches of standing water. A footprint mask shelters houses, shops, temple, cave and treasury. The mask approximates roof edges. Fireflies appear at twilight and night.
- Music and sound effects have separate sliders. The first keyboard or pointer gesture enables Web Audio. An original pentatonic flute-style melody plays over a drone and drum pulse. Synthesized effects include wind, birds, insects, waves, rain, footsteps, bicycle gears and bells, wooden mechanisms and discoveries. Nearby water, village distance and overhead cover affect the mix. Pausing or hiding the tab fades the audio.
- **Performance** lowers pixel resolution, disables directional shadows, shortens vegetation draw distance and reduces grass and rain density. **Balanced** and **High** keep dynamic shadows. High extends the visible vegetation range. These settings leave physics, navigation and quest checks unchanged.

### Phase 7 implementation and verification

- `src/story/Saves.ts` validates versioned records before restoring the world. Invalid autosaves fall back to a valid manual slot. The gate collider moves before the player settles. `src/ui/session.ts` connects both menus, browser storage and the game lifecycle.
- `src/world/Climate.ts` drives `src/render/landscape.ts` and `src/render/Weather.ts`. Rain uses one line batch and fireflies use one point batch. The shaders reuse the game clock. `src/audio/Soundscape.ts` builds its own sound sources and gain controls. No new packages or third-party recordings were added.
- TypeScript, the Vite production build and **72 of 72 tests** passed. The previous 65 tests remain green. New cases in `tests/polish.test.ts` and `tests/story.test.ts` cover daylight, weather transitions, rain coverage and density, audio geography, mounted and indoor checkpoints, the open treasury, malformed records and blocked storage.
- In an isolated Chrome profile, checked the Web Audio context and gain values, manual and automatic saves, volume persistence, reload, map pin persistence, recovery from an intentionally damaged autosave in the production preview, night, rain, mist and sunset. Repeated the temple, cave, courtyard and restored chart checks using development starts.
- In one WebGL sample at the rice fields, Balanced submitted 160 draw calls and 658,048 triangles at 1162 × 644. Performance submitted 98 calls and 480,100 triangles at 871 × 483. These are individual frame samples, including shadow work. Frame rates and audio quality still need checks across different devices.

## Phase 6 · Chapter 2 — The Last Light

Last checked 18 December 2026. Open [Grandfather’s box](#play-the-opening-chapter) in the bedroom to begin. The letter and western map fragment go into Arjun’s satchel. The light fades to dusk as the story starts. Follow the gold diamond across Vellara Bridge to Lotus Temple. You can ride between landmarks. Dismount to search on foot.

[Temple courtyard](docs/screenshots/stone-lotus.png) · [Inventory](docs/screenshots/inventory.png) · [Journal](docs/screenshots/journal.png) · [World map](docs/screenshots/world-map.png)

### Using Arjun’s field book

- **I** opens the inventory. Select an item to inspect it. A button appears when two pieces fit together or when the selected tool can be used nearby.
- **J** opens the journal. The current objective has an optional hint. Field notes keep the newest discovery at the top.
- **M** shows a north-up map with landmarks, Arjun, his parked bicycle and the active destination. Use **+** and **−** to zoom, scroll to pan and click to mark a point. A mint marker takes priority over the gold diamond until you reach it or press **Clear marker**. Pins show direction and distance. They can be placed on water or inaccessible ground, so use roads and bridges to plan the journey.
- **F** examines the nearest highlighted clue. **E** also works when the bicycle is outside mounting range. Click a choice or press **1–4**. Use **F** to confirm a single action. Leaving a puzzle lets you return later. A wrong answer costs no items.
- The field book pauses movement and releases the mouse. **Esc**, the close button or pressing the current tab’s key again returns to play. Use **Continue game** after a reload to recover the latest checkpoint.

<details>
<summary>Chapter 2 route and puzzle solutions</summary>

1. Examine the lotus in the temple paving. Turn the petal **west** toward the setting sun. Read the palm-leaf manuscript.
2. Collect the brass lamp on the south side of the temple lamp tower and the polished mirror on the cairn south of Upper Falls. Either order works. Follow the road around the temple to the north and take the eastern branch along the ridge.
3. In the inventory, select either part and **Fit mirror to lamp**. Return to the road east of the temple and approach Stone Hollow from the south. Shine the reflecting lamp on the diamond on the far wall.
4. The [four groups of cuts](docs/screenshots/stone-seals.png) read 3, 1, 4, 2. The manuscript translates them to **Palm, Lotus, Sun, Wave**. Press **2, 4, 1, 3** to release the lotus key.
5. Leave the cave, turn east and enter the Old Courtyard. Turn the key in the north wall, close the prompt and walk through the opening. The chest holds a ferryman’s coin and the other half of the chart.
6. Select either fragment and **Join the map fragments** to finish the chapter. The restored chart traces the family journey in gold. It connects landmarks schematically. Free exploration continues, and Biju has a new greeting if you visit him in the backwaters.

</details>

### Phase 6 implementation and verification

- `src/story/TreasureHunt.ts` owns the item catalogue, combinations, story gates, hints, journal and puzzle answers. Interactions require a grounded player on foot, proximity and an unobstructed view. The box awards its contents once. Reading the letter again preserves progress.
- `src/world/regions/treasure.ts` adds the moving petal, lamp, cairn, mirror, illuminated cave panel and a treasury with a hinged chest. The existing courtyard has a new opening. Its moving wall uses a Rapier collider that descends with the mesh. The static camera BVH excludes that wall so the open passage stays clear.
- `src/ui/book.ts` handles tabs, item inspection and puzzle controls. `src/ui/atlas.ts` shares the terrain canvas with the minimap and converts clicks back to world coordinates at the current zoom. `src/render/landscape.ts` blends the sky, light and fog for the chapter. The Phase 7 clock resumes once the lotus opens. No new dependencies were added.
- Vite development checkpoints include `?start=chapter2` at the temple, `?start=seals` with both lamp parts in the cave and `?start=vault` with the key at the courtyard. These are isolated fixtures with partial journal history. Production and restart begin in the bedroom.
- TypeScript and the Vite production build passed. **65 of 65 automated tests passed**. The 62 existing tests cover earlier systems. `tests/treasure.test.ts` adds three tests covering invalid actions, both pickup orders, wrong answers, combination rules, map pins, the optional greeting and reset. The route test walks continuously from Vellara Bridge to the temple, falls, cave and treasury and back out. It checks camera clearance before and after the door moves.
- Headless Chrome WebGL checks used development checkpoints to exercise the box handoff, inventory, hint toggle, pin placement, zoom, puzzle retries, passage, chest, restored chart and restart. These checks ran on desktop, with broader GPU and browser testing still pending. The production preview ignored `?start=chapter2` and passed the bedroom opening, walk to the bicycle objective, field book tabs and pause/resume checks.

## Phase 5 · Chapter 1 — An Ordinary Day

Last checked 18 December 2026. The game starts in Arjun’s bedroom in the southwest. A single 224 m east–west by 288 m north–south terrain connects the coast, 15 furnished homes, market, paddy fields, four bridges, temple and forest. Coordinates are in metres. North is negative Z and west is negative X.

### Play the opening chapter

1. Click **New game** or press **Enter** on first launch. Arjun sits up and the camera settles behind him. Use WASD to cross the room. Holding W from the initial view takes him through the open doors.
2. Find the bicycle just off the veranda and press **E** beside it. Follow the gold marker north into the village. Use W to pedal, A and D to steer and Space to brake. If you step off early, the objective points back to the bicycle.
3. Follow the marker to Madhavan. Press **E** to stop and dismount, walk close and press **F**. Choose **3** to ask about Grandfather. His other two questions still work. Leaving early lets you come back for the clue.
4. Return home by bicycle or on foot. Inside the bedroom, approach the sunset painting and press **F** to slide it aside. Press **F** again to open the box. Esc at the closed box backs out without losing the discovery.
5. Read the letter and inspect the torn map. The message “A forgotten treasure awaits.” marks the Chapter 2 unlock. Continue exploring with **F** or **Esc**. Return to the open box to reread both items.

Chapter 2 begins when the box opens. Continue from the title screen or load a manual save from Settings.

[Opening scene](docs/screenshots/chapter-one.png) · [Hidden box](docs/screenshots/hidden-box.png) · [Letter and map](docs/screenshots/letter-and-map.png)

### Run locally

Use a WebGL 2 browser and Node.js 22.20 or compatible. From the project root in PowerShell, run `npm.cmd ci` on a fresh checkout and `npm.cmd run dev` to start Vite. Open [the game](http://127.0.0.1:5180/) or use the address printed by Vite if that port was busy.

| Command | Purpose |
| --- | --- |
| `npm.cmd test` | Run the chapter, simulation, navigation, conversation, camera and asset tests with tsx |
| `npm.cmd run model` | Regenerate the bundled Arjun GLB after changing the source rig or clips |
| `npm.cmd run optimize -- source.glb new-output.glb` | Compress a self-contained GLB into a new file. Keep the original for editing |
| `npm.cmd run build` | Check TypeScript, build into dist and compress the production copy of Arjun when smaller |
| `npm.cmd run preview` | Serve the built site using the local URL printed by Vite |

### Controls

| Input | Action |
| --- | --- |
| Enter at the title | Continue the latest autosave or start Chapter I on first launch |
| WASD | Walk relative to the camera |
| Hold Shift | Run |
| Space | Jump |
| F on foot | Talk to a nearby villager or use the highlighted story object |
| I / J / M | Inspect inventory, consult the mission journal or open the world map |
| 1–4 in a puzzle | Choose a direction or press a symbol |
| Esc in the field book | Close the book and resume exploration |
| 3 during Madhavan’s story conversation | Ask about Grandfather’s box |
| 1 / 2 or click a topic | Ask either question during a conversation |
| F / Esc or click Leave | Finish talking and return to play |
| E | Mount when grounded within 2 m of the bicycle, or stop and dismount. Interact with a nearby treasure clue when the bicycle is out of reach |
| W while riding | Pedal up to about 31 km/h on level ground. Release to coast |
| W + Shift while riding | Sprint up to about 43 km/h on level ground |
| A / D while riding | Steer left / right relative to the bicycle |
| Space while riding | Brake to a stop |
| Hold S while riding | Slow down, then back up after a short delay |
| Left drag or arrow keys | Orbit and tilt |
| C | Smoothly centre the view behind Arjun or the bicycle. Manual look cancels the turn |
| Click the scene | Request pointer capture where supported |
| Wheel | Zoom |
| Escape or pause icon | Pause, release the pointer, manage saves, adjust settings, resume or return to the title screen |

The compass follows the camera. The circular trail map keeps north at the top. Its arrow shows the viewing direction. The walking guide fades after movement and reappears after resuming. The riding guide and speed display stay visible while cycling. Smaller windows hide secondary labels to keep the view clear.

### Phase 5 implementation and verification

- `src/story/ChapterOne.ts` tracks the chapter at the same fixed step as movement. Progress depends on moving across the floor, passing the veranda threshold, mounting, riding into the village, choosing the elder’s story question and inspecting the cabinet in person. Animation timers only control the rise, sliding panel and hinged lid.
- `src/story/StoryView.ts` coordinates the bedroom and inspection cameras with Arjun’s articulated wake-up pose and folding coverlet. `src/world/regions/heirloom.ts` builds the shutters, teak cabinet, painting, brass-bound box and sealed letter in the existing house. The cabinet blocks the player and the camera. Inspection checks the room boundary, grounded state, bicycle, distance and BVH sight line.
- `src/ui/story.ts` provides prompts, directions and a rereadable letter with an original [map fragment](public/fragment.svg). The gold diamond follows Madhavan’s position. He walks his normal route and waits at the fork while the clue is pending. He takes priority within clear talking range so a passing villager cannot intercept the story prompt. Asking the story question releases him to resume his errands.
- Development URLs support `?start=meeting` for the special conversation, `?start=painting` for the cabinet and `?start=garden` for the previous outdoor start. Other landmark starts remain available. New games always begin in the bedroom.
- The TypeScript check, Vite production build and **62 automated tests** passed. `tests/story.test.ts` plays from bed to discovery without teleporting, checks interrupted interactions, rejects premature or out-of-reach attempts, verifies review and restarts the chapter. The home camera test separately checks the cabinet and exposed rear wall. All earlier systems remain covered. The existing large-chunk and Rapier initialization warnings remain.
- Headless Chrome WebGL checks covered both the opening and the later story interactions using development checkpoints. The full continuous route runs in the simulation tests. No new package dependencies were needed.

### Exploring Vellara

| From | Route |
| --- | --- |
| Arjun’s garden | Enter through the open front doors or take the lane past the bicycle. The first eastward turn leads to the paddy fields and market roads. |
| Fishing village | Follow the western loop between the two coastal cottages and the sea. Turn towards the sand to see the fishing canoes and lift nets. |
| Boat landing | The two covered sheds overlook the estuary. Cross Coir Bridge, then turn west for the lighthouse or continue north and turn east over Canal Bridge. |
| Canal Bridge | Follow the road southeast to Paddy Bridge for the market or stay on the north bank to reach Temple Road. |
| Spice Market | Walk west past the well to the lotus pond or east to the six rice plots. Follow the side paths back to the village. |
| Main street | Continue north between the shops. Cross the timber bridge and climb through the gate into the Lotus Temple courtyard. |
| Northern bridgehead | Turn east and follow the forest path. The ruined courtyard is east of the fork. A trail leads north to the Stone Hollow. |
| Temple Road | Follow the road behind the shrine. Take the uphill path north through the tea rows or turn east at the fork for the waterfall viewpoint. |

Arjun can wade in the pond, on the beach and along shallow banks. Deep water returns him to his last safe footing. Release and press movement keys again to continue. Swimming is outside this phase.

## Phase 4 · NPCs and village life

### Villagers and their routes

| Residents | Where to find them |
| --- | --- |
| Madhavan, village elder · Leela, flower grower | Arjun’s gate and the fork towards the rice fields |
| Rajan, fisherman · Biju, boatman | Fishing cottages, beach lane, boat landing and Coir Bridge |
| Mary, coir weaver · Devika, rice farmer | Canal Bridge and Paddy Bridge |
| Suma, tea seller · Nikhil, spice merchant | Spice Market stalls |
| Unni, temple drummer · Fathima, tailor | Vellara Bridge and the path past Lotus Pond, respectively |
| Jose, farm hand · Anju, tea picker | Eastern paddies and the upland path to the falls, respectively |

Each villager has a first greeting, a return greeting and two questions with individual answers. The other villagers keep walking while Arjun speaks. Pause stops the whole simulation. Returning to the starting point or reloading clears greetings and restarts the routes. The conversations include local directions and family stories. Madhavan also has a Chapter 1 question after the village ride. [Earlier conversation preview](docs/screenshots/conversation.png)

### Phase 4 implementation

- **Navigation** — [Recast Navigation JS](https://github.com/isaac-mason/recast-navigation-js) 0.44.0 and its core, generator and WebAssembly packages are pinned together. The [license notices](public/THIRD-PARTY-NOTICES.txt) cover the MIT wrapper and identify the [underlying Recast and Detour license](https://github.com/recastnavigation/recastnavigation/blob/main/License.txt). Three.js and Rapier remain in place.
- **Walkable geometry** — `src/navigation/lanes.ts` builds a single mesh at startup after static colliders enter Rapier. It filters the shared terrain to lanes and shoulders, removes water and the waterfall basin, checks capsule clearance and adds the four bridge interiors. Recast uses 0.2 m horizontal cells, 0.1 m vertical increments, 1.8 m clearance, 0.4 m erosion, 0.3 m climb and a 39° slope limit. Reset reuses this mesh. Future changes to static roads or structures need a fresh bake.
- **Movement** — `src/life/residents.ts` stores stops, pace, costume and dialogue. Detour Crowd chooses routes between stops and handles local avoidance at 60 Hz. `VillageLife.ts` supplies Arjun and the bicycle as nearby obstacles, updates Rapier capsules and samples the higher of the bank and deck at bridge joins. Residents vary their pace from 0.94 to 1.46 m/s, slow down, wait and turn towards Arjun. Their outdoor loops repeat independently of the time of day.
- **Appearance** — `VillagerView.ts` uses the shared joint builder in `src/player/joint.ts`. Stride follows distance travelled. Baskets, palm hats, folded towels and patterned borders distinguish roles. Speaking blends in a hand gesture. Models beyond 68 m are hidden while navigation continues.
- **Interaction** — BVH and Rapier sight checks prevent conversation through walls. Arjun must be grounded and off the bicycle. The selected speaker suspends their errand and resumes it on exit. The camera checks both sides for space, frames both faces and supports manual orbit. Talking releases pointer lock. Click the scene again after leaving to recapture the mouse.

### Phase 4 verification · 18 December 2026

- Strict TypeScript and the Vite production build passed. All 59 tests passed, including the 39 earlier tests. `tests/life.test.ts` checks every route segment and both directions of every bridge. In 200 simulated seconds all 12 villagers completed their circuits. The test checks ground height, dry footing, movement continuity and sampled obstacle clearance.
- Tested blocked and airborne conversations, riding restrictions, both replies, return greetings, camera framing, pedestrian separation, physical collision and resuming interrupted walks. Rode from the garden across three western bridges to the market with villagers active, dismounted and verified remount availability.
- In headless Chrome with WebGL, walked from spawn in the production build, opened Madhavan’s conversation, chose both questions, left with Esc, spoke again, paused and reset. The temporary development and preview servers were stopped.
- The navigation chunk adds about 229 kB compressed to startup. Vite flags the Three.js, navigation and physics chunks as large. Rapier’s existing initialization warning remains. No cross-device frame-rate benchmark was performed.

### Terrain, camera and performance · 18 December 2026

The first architecture pass keeps Three.js 0.180.0 and Rapier 0.19.0. Walking, indoor collision, cycling, water recovery and bridge tests passed on the existing engine. Jolt is unnecessary for this pass.

- **Terrain** — `src/world/relief.ts` uses seed 761031 and three FastNoiseLite OpenSimplex2S layers for rolling ground, ridges and fine detail. The strongest relief is in the northern hills and eastern forest. Road shoulders, water, paddy fields and building foundations fade the displacement to zero. `terrain.ts` samples once when building the shared 1 m grid used by rendering, Rapier and height queries. Keep new foundations in the protected areas when expanding a region.
- **Routes** — `src/world/regions/uplandsPlan.ts` extends the route from behind the temple at (0, −93). The north branch winds through tea to Z = −163. The east branch approaches the falls at (71, −103). The terrain, minimap and vegetation clearance share the road segments. The new trails were tested on foot in both directions. Steep sections can stop the bicycle.
- **Queries** — `src/spatial/StaticQueries.ts` builds one world-space BVH after assembly. Register fixed boxes with `Build.collider` and sloped roof faces with `Build.panel`. Adding geometry invalidates the tree. `pick` returns the nearest structure, distance and point. `occluded` checks a finite segment for bicycle visibility and access. The camera uses the closest static hit to limit a Rapier sphere sweep that also catches terrain, trunks, corners and the parked bike. Keep moving objects in Rapier.
- **Performance** — `src/spatial/PlanGrid.ts` limits exact road and vegetation distance checks to nearby candidates. Foliage skips empty tiles and repeats distance culling after 25 cm of movement. A local three-run benchmark of 580,608 minimap road samples on the original network dropped from a median 185 ms to 41 ms with an identical checksum. The expanded network measured 42 ms. This measures one startup calculation. Frame rate still needs GPU profiling.

#### Libraries and next steps

The dependency review covered package metadata, licenses and compatibility before installation. Exact integration versions are locked in `package-lock.json`. The added runtime notices ship in [THIRD-PARTY-NOTICES.txt](public/THIRD-PARTY-NOTICES.txt).

| Integration | Scope and compatibility |
| --- | --- |
| [FastNoiseLite](https://github.com/Auburn/FastNoiseLite/tree/master/JavaScript) 1.1.1 · MIT | ESM runtime package with a local TypeScript declaration for the subset used. No frame-time noise sampling. |
| [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) 0.10.1 · MIT | The Three.js peer range starts at 0.159.0. Indirect indexing keeps triangle owners stable. |
| [glTF Transform](https://gltf-transform.dev/modules/extensions/classes/EXTMeshoptCompression) core and extensions 4.2.1 and [Meshoptimizer](https://github.com/zeux/meshoptimizer) 0.22.0 · MIT | Node-only encoder. The browser uses the decoder bundled with Three.js. The two glTF Transform packages share the same version. |
| [Material Maker](https://github.com/RodZill4/material-maker) | `surfaceMaterial` maps base colour, normals and separate or packed ORM channels to [MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html). See the [asset guide](public/assets/README.md) for Tripo GLB import and texture conventions. |

The asset checks used Arjun and test textures. Artist-supplied Tripo and Material Maker exports still need visual checks and usage-rights review. Rain and fireflies use native Three.js shaders. Effekseer is optional for future authored effects.

#### Verification

- Started with 30 passing tests. The terrain stage passed 32 and the BVH and camera stage passed 35. The final strict TypeScript and Vite production build succeeded and all 39 tests passed. The existing Vite chunk-size and Rapier initialization warnings remain.
- Compared all 65,025 terrain vertices to the prior map. The final relief changed 37,574 elevations, with zero changes on road or mapped water samples. Inspected the [tea trail](docs/screenshots/tea-hills.png) and [production starting view](docs/screenshots/production-garden.png) in headless Chrome with WebGL. Both temporary servers were stopped.
- The production Arjun GLB shrank from 493,524 to 250,216 bytes. The loader retained all four animation clips. Both versions passed hand and foot contact checks over two crank revolutions. The source file remains in `public/assets/characters`.

### Regional implementation

- The supplied map guides the arrangement of the regions. The environment is real-time 3D with original procedural meshes, surface shaders, lighting and collision. The reference image is not loaded at runtime.
- `src/world/regions/west.ts` defines the southwest home, bicycle, coastal plots, shore profile, inlet, road junctions and three western bridges. `home.ts` adds the garden, boundary wall, entrance and lamps. `coast.ts`, `boats.ts` and `backwaters.ts` build the striped lighthouse, fishing nets, canoes, fish stalls and three thatched kettuvallams.
- `src/world/plan.ts` joins the regional roads and plots to the earlier village. The older starting house remains as Copper House. The hill lookout, market, pond, original bridge and temple retain their locations. The cave and courtyard now sit in the northeast and east. `terrain.ts` keeps the original grid spacing and extends its northern edge by 64 m.
- Bridge coordinates and orientations feed the rendered planks, deck height query, Rapier deck and rail colliders, vehicle checks and minimap. The ocean, river and canal use a shared animated surface with a shallow-water colour gradient. Deep water recovery and bicycle braking cover all three.
- `src/world/regions/uplandsPlan.ts` and `highlands.ts` establish the northern ridge, curved rows of tea and the rocky waterfall. Later work includes more varied plantation and forest assets, waterfall pool interactions and temple expansion. The lighthouse and boats are exterior landmarks. Boats are stationary and cannot be driven. Tea bushes, reeds and rice allow passage.
- The game keeps the existing desktop controls, camera collision, character rig, mounting and riding animations, settings and daylit atmosphere. The terrain, road network, water and foliage batches are built at startup. Moving between regions requires no scene reload.

### Original regional verification · 18 December 2026

- Strict TypeScript checking, the Vite production build and all 30 automated tests passed. The Vite bundle-size and Rapier initialization warnings remain. The local development server was stopped after testing.
- Walked the road segments in both directions with the Rapier controller and tested all 15 interiors, the four crossing decks and rails, sea and canal recovery, and the eastern cave and courtyard. Tested a full camera orbit at three pitches at the gate, indoors, on the beach and over the canal.
- Tested the opening walk with the initial camera heading, then mounting and riding. Separate bicycle runs reached the lighthouse by the beach road, the market via all three western bridges and the temple via the original crossing. These checks use the real simulation with scripted input.
- Inspected WebGL renders in headless Chrome. Screenshots from the game show [Arjun’s garden](docs/screenshots/garden.png), [the beach](docs/screenshots/coast.png) and [Coir Bridge](docs/screenshots/backwaters.png). These capture the current stylized art. Higher-fidelity vegetation, surface materials and lighting remain longer-term work.

### Phase 3 implementation

- **Village spacing** — House centres remain at least 25 m apart. The well stands west of the market. Road markings, the trail map and vegetation clearance use the revised plot plan. The six market stalls remain close together.
- **Arjun** — `src/player/arjunRig.ts` builds the original stylized jointed model with a collared shirt, watch, boots, backpack and bedroll. `scripts/export-arjun.ts` exports the model with Idle, Walk, Run and Jump tracks. `Avatar.load()` loads the local GLB with GLTFLoader and falls back to the same source rig on error. AnimationMixer blends the clips using measured travel speed, stride phase and airborne state. A short compression softens landings.
- **Rider** — The 0.78 s mount and dismount transitions blend the standing and seated poses and lift the far leg over the frame. Two-link inverse kinematics place hands on the turning bars and shoes on the moving pedals. Lean, head direction and shoulder reach respond to motion and steering. The wheels spin while coasting and the pedals stay still.
- **Vehicle** — `src/vehicles/Bicycle.ts` runs at 60 Hz. It tracks speed, heading, steering, grade, lean and wheel travel independently of walking. Terrain samples at both wheels follow the bridge and hills. Rapier sweeps an oriented volume against solid obstacles. The parked frame has its own collider. Water and steep terrain stop the bicycle. Back up or turn to clear an obstacle.
- **Parking** — A dismount request brakes first. The controller checks both sides and offset positions for a clear step onto dry ground. If all exits are blocked, Arjun stays seated and the game displays a hint. Reset returns both Arjun and the bicycle to their original positions.
- **View and controls** — `src/vehicles/BikeView.ts` builds the frame, fork, wheels, crank, pedals and kickstand. The camera moves back and up for cycling, allows manual orbit and resumes following the moving bicycle after 1.35 s. The local map marks the parked bicycle. A distance marker appears when it is in view within 32 m.

### Phase 2 implementation

- `src/world/plan.ts` defines road segments, plots, building entrances, the river channel and clearance for vegetation. Road distances feed the terrain shader, ground cover and local map. The map also shows roof footprints, the bridge, water and paddies. The location caption follows the player.
- `src/world/build.ts` batches static geometry by structure and transforms local collision boxes into the same world space. `village.ts` builds the accessible homes with tiled hip roofs, timber verandas, shutters and furniture. Six awning-covered stalls and a well line the market area.
- `terrain.ts` sculpts the riverbed, banks, village plain, temple rise, pond and chamber descent. `groundHeight` samples the terrain mesh. `height` includes the bridge deck. The basic simulation installs the bridge deck and rails so the crossing also works in physics-only tests.
- `water.ts` draws the planked bridge, cross rails, piers and lamps. Shader time drives surface displacement and ripples on the river and pond. The water level is fixed.
- `landmarks.ts` builds the layered temple, gateway, brass lamps and courtyard, ruined house and descending rock chamber. The shrine doors stay closed. The stone panel responds to the reflecting lamp in Chapter 2.
- `foliage.ts` and `details.ts` add banana plants, broadleaf forest, coconut groves and rows of rice. The placement pass excludes active routes, water and structure footprints. Major tree trunks have collision. Leaves and crops remain permeable.

#### Development inspection points

In Vite development, append `?start=backwaters` to the local address to inspect Coir Bridge. The other views are `home`, `bike`, `coast`, `harbour`, `canal`, `lighthouse`, `lookout`, `market`, `fields`, `pond`, `bridge`, `temple`, `forest`, `ruins`, `chamber`, `tea` and `falls`. The production title screen offers a bedroom start or a saved checkpoint.

### Phase 1 systems retained

- **Scene and game loop** — `src/main.ts` initializes Three.js and Rapier. Simulation advances at 60 fixed steps per second with interpolated rendering. Long frames are capped to prevent excessive catch-up work.
- **Terrain** — `src/world/terrain.ts` defines a 224 × 288 m grid with a protected perimeter. Both rendering and Rapier use the same triangles. The ground-height query interpolates their vertices. Positive Y is up, negative Z is north, and one unit represents one metre.
- **Physics** — `src/physics/Simulation.ts` controls a kinematic capsule, gravity, acceleration, slope limits, contact sliding, ground snapping, jump buffering, a short grace period after walking off a ledge, boundary walls and recovery. The trail remains passable in the test scene.
- **Camera and input** — `src/render/FollowCamera.ts` and `src/input.ts` support an unrestricted horizontal orbit, bounded pitch, damped vertical tracking and wheel zoom. A Rapier sphere sweep shortens the camera arm before a collision. Arjun fades when the camera is very close.
- **Player view** — `src/player/Avatar.ts` keeps the pose and visual model separate from the physics controller. Stride time uses actual travel speed.
- **Environment** — `src/render/landscape.ts` provides a continuous shader sky, moving clouds, distant ridges, haze, hemisphere fill and directional shadows. `src/world/details.ts` and `foliage.ts` supply seeded scale references, rock hulls, segmented trunk colliders, wind, instanced batches and distance-based grass density.
- **Interface** — `src/ui` contains the movement guide, compass, local trail view, pause dialog and settings. Camera settings, render quality, sound volumes and save slots use localStorage. Fonts ship locally. The original crest is in `public/crest.svg`.

### Phase 1 verification

- Passed strict TypeScript checking and the production build.
- All seven automated tests passed. `tests/motion.test.ts` covers camera-relative movement, speed, diagonal input, airborne jump rejection, landing, slopes, wall contact, camera obstruction and bounds. `tests/scene.test.ts` checks landmark collision, a run down the trail, camera clearance at 72 headings for each of four pitches, and animation changes.
- Fixed a first-update camera clearance failure by initializing the pivot at the player's actual shoulder height.
- Checked the local Vite game in the embedded browser. The scene rendered, movement and jumping responded, drag orbit and scroll zoom changed the view, and pause, resume and reset worked. No runtime errors appeared in the final browser check.

### Phase 2 verification

- Final run on 16 December 2026 passed strict TypeScript checking, the production build and all 15 tests (7 foundation tests and 8 village integration tests). The Vite size warning and Rapier initialization warning remain.
- Ran the original seven tests before the expansion and retained them. Added `tests/village.test.ts` to assemble the village with Rapier and exercise the same fixed-step character controller used during play.
- Checked doorways in both directions for all ten homes, wall collision, bridge rails, market access, both riverbanks, safe recovery, the pond, farm, ruins and cave. Bidirectional route testing exposed a road crossing a rear temple wall. The loop now goes around the wall.
- Inspected the starting scene and all nine development locations in the browser. Fixed daylight gaps in the chamber, cleared foliage from the pond viewpoint and retested pause and reset from the temple.

### Phase 3 verification

- On 16 December 2026, strict TypeScript checking, the Vite production build and all 25 automated tests passed. The 15 earlier tests still pass. The additional tests cover minimum home spacing and nine bicycle, rig and camera scenarios.
- `tests/bicycle.test.ts` uses the village colliders and the fixed-step controller. It checks the diagonal walk from spawn, mounting, steering, leaning, coasting, braking, reversing, blocked exits, parking, remounting and reset. Route checks cover the bridge, temple wall and riverbank. The camera test covers the change in follow distance and manual orbit.
- The shipped GLB test measures both hand and shoe targets over two crank revolutions with steering, pitch and lean. A full-lock test exposed a 2.8 cm reach gap. Shoulder movement now keeps the hand targets within 1.2 cm of the grips and the shoe targets within 4 mm of the pedals in the sampled poses.
- In the embedded browser, walked to the bicycle from the hill, mounted, inspected the seated pose from the side, pedalled, braked and stepped off. Confirmed the remount prompt, the direct bicycle start, pause help and return to spawn while riding. No browser errors appeared. The startup and bundle warnings below remain.

### Known issues and limits

- Pointer lock depends on browser support and embedding permissions. The embedded browser did not confirm capture. Drag and arrow control remain available. Recheck click capture and Escape release in a standalone desktop browser.
- Rapier compat emits a deprecation warning inside its initialization wrapper. The application uses the package's typed zero-argument initializer. The Three.js, Recast and Rapier chunks load at startup.
- The surrounding ridges are scenery. The boundary limits travel to the test terrain. Grass, flowers, small stones and palm crowns are decorative. The camera can pass through leaves.
- Arjun uses rigid articulated meshes and procedural animation. Steep ground can show small foot gaps while walking. The seated pose and interaction reach currently apply to the bicycle. The sunset painting and hidden box are interactive. Other furniture is decorative.
- The bicycle uses a kinematic steering model with automatic balance. It has no simulated falls, suspension or independent wheel dynamics. Tight spaces can require reversing before getting off. Checkpoints record the parked position.
- The [browser profile](docs/PERFORMANCE.md) covers one integrated laptop GPU and software rendering. The game assumes desktop keyboard and mouse controls.
- The houses share a furniture kit and their upper roof rooms are exterior detail. The market vendors can talk. Trading is pending. The temple courtyard and colonnade are accessible. The cave puzzle and treasury unlock as Chapter 2 progresses.
- Building collision uses simplified volumes. The camera can approach the character closely in doorways. Leaves can pass between the player and the camera. Water shading approximates flow and reflections.

### Pending work

1. Repeat the [production benchmark](docs/PERFORMANCE.md) on a second integrated GPU and a discrete GPU. Trace first-frame shader and upload costs on event hardware.
2. Listen to the synthesized mix on speakers and headphones and refine regional ambience. Check rain coverage at complex eaves and review night visibility on dim displays.
