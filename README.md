<p align="center"><img src="public/crest.svg" width="80" alt=""></p>

# Echoes of Kerala – The Hidden Treasure

Arjun wakes up in a house he can’t remember. As he follows his father’s trail through the fictional village of Vellara, each piece of a torn map brings back a memory. Explore Kerala’s backwaters, tea hills and temples, solve the puzzles, and decide what should happen to the treasure.

**[Play at echoesofkerala.live](https://echoesofkerala.live/)** · [Controls](#controls) · [Run locally](#run-locally) · [Code and asset licences](#code-and-asset-licences)

## Start your journey

Talk to Leela, pick up your bag and journal, and follow the village road. The main story has ten chapters and three endings. You can explore on foot throughout the game. For longer trips, take on village jobs and buy a bicycle from Nikhil at the spice market.

- **Clues** · Check the journal for discoveries and replay unlocked memories. Use the map to set a waypoint or put together the map fragments.
- **Language** · Switch between English and Malayalam for story dialogue in the journal under **Subtitles**.
- **Daylight** · Each 24-minute cycle gives you 18 minutes from sunrise to sunset and 6 minutes from sunset to sunrise.
- **Progress** · The game saves in your browser. Use the pause menu to make a manual save, or export a save before changing devices or clearing browser data. Import it on the other device to continue.
- **Performance** · Use a WebGL 2 browser with hardware acceleration. If movement feels slow, try Low or Medium under **Controls & graphics**.

## Controls

**On a phone**, turn on auto-rotate and hold the device sideways. Tap **Start adventure** or **Continue game**. The game requests fullscreen on supported browsers. If fullscreen is unavailable, stay in landscape and play in the browser.

Drag the left stick to walk and push to its edge to run. Swipe the scene to look around, pinch to zoom and tap the crosshair to centre the camera. Tap nearby prompts to interact and tap story dialogue to advance. The book opens the journal, inventory and map. At the bicycle, tap **Ride**. Use the stick to pedal and steer, hold **Brake** to stop and tap **Get off** to dismount.

Choose **Settings → Advanced graphics** to adjust fog, bloom and ambient occlusion. High enables sunlit mist and screen-space ambient occlusion. Ultra adds bloom and live river reflections. To see late-afternoon lighting, choose **Golden hour** under **Time of day** when the story allows it.

| Action | Keyboard or mouse |
| --- | --- |
| Walk, run, jump | **W A S D**, hold **Shift**, **Space** |
| Look around, zoom, centre camera | Drag or use arrow keys, scroll, **C** |
| Talk or inspect | **F** |
| Advance a conversation | Click or tap anywhere, **Enter** or **F** |
| Choose a reply | Number keys or click |
| Inventory, journal, map | **I**, **J**, **M** |
| Mount or dismount a bicycle | **E** |
| Pedal, steer, brake, reverse | **W**, **A / D**, **Space**, **S** |
| Use a light when available | **L** |
| Recover or return in caves and special areas | **R** when prompted |
| Close a panel or pause | **Esc** |

## Run locally

Use Git, Node.js 22.12 or later in the 22.x series, and npm. The repository includes the assets used by the standard build.

```sh
git clone https://github.com/WilliamsVarghese/echoes-of-kerala.git
cd echoes-of-kerala
npm ci
npm run dev
```

Open [the local game](http://127.0.0.1:5180/) or the address printed by Vite if the port is busy. The local game and the hosted game have separate browser saves.

| Command | Purpose |
| --- | --- |
| `npm test` | Run the automated tests, including story routes, saves, physics and model credits |
| `npm run build` | Check TypeScript, build the site into `dist/` and compress the player model |
| `npm run preview` | Serve the production build locally |

## Inside the project

The game uses TypeScript, Three.js and Vite. Rapier handles physics, Recast guides villagers, FastNoiseLite shapes the landscape, and three-mesh-bvh helps the camera avoid obstacles.

- [World regions](src/world/regions/) and [village life](src/life/) contain the locations and their residents.
- [Story](src/story/) contains the chapter sequence, clues and save system. [Interface](src/ui/) contains the journal, conversations, maps and credits.
- [Development notes](DEVELOPMENT.md) cover implementation and testing **with story and puzzle spoilers**.
- [Asset preparation](public/assets/README.md) and [performance notes](docs/PERFORMANCE.md) cover the optional development tools.

## Code and asset licences

**Original source code and accompanying documentation** are available under the [MIT License](LICENSE). Keep the copyright and licence notice with copies or substantial portions of the software.

**Art, models, textures, fonts, screenshots and third-party software** have separate terms. The MIT licence does not grant rights to those materials. See the [asset manifest](public/assets/MANIFEST.md) for creator names, source links and changes, and the [runtime notices](public/THIRD-PARTY-NOTICES.txt) for libraries and fonts. Model credits are also available from the title and pause menus.

Before distributing a build, check the individual files you plan to include.

| Material | Terms and steps to take |
| --- | --- |
| Attributed Sketchfab models | Keep the creator credits, source links, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) links and modification notes. |
| Temple wall relief and ridge shrine | `lotus-relief.glb` and `ridge.glb` are [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Replace them or get separate permission before commercial use. |
| Character materials | Redistribution rights for Arjun’s outfit texture and the guest model remain unverified. Review those files and the likeness permissions flagged in the manifest before publishing a build. |
| Optional local Suma model | Only the local development server uses the private Sketchfab Standard adaptation. Production uses the included Suma model even when the local file exists. |

### Publishing safely

Run `npm run build` and publish only `dist/` after a successful build. The release check rejects private filenames, source maps and missing browser security rules. Cloudflare applies `public/_headers` to static files. The game runs as a top-level page and requires WebAssembly. Keep credentials outside browser code and the public directory. Anything bundled into the game, including puzzles and door combinations, is visible to players.

Please keep the asset manifest and runtime notices with the game so the artists and library authors receive credit.

### Cloudflare deployment

The connected Workers build runs `npm run build` and deploys with the repository's `wrangler.jsonc`. Keep the Worker entry point alongside the static assets when deploying to Cloudflare. It reads the site-wide rules from `public/_headers` and adds a fresh random nonce to the script policy for each HTML response. Cloudflare uses that nonce for its injected challenge script. The HTML response is never cached. The game assets still use static delivery.

Keep the header file as one site-wide block. Test with `npm test` and check two uncached page loads after deployment. Their script nonces should differ, no inline script permission should be added, and the game should open without CSP errors.
