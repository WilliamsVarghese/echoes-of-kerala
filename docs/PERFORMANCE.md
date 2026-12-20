# Performance profile · 19 December 2026

[Frame intervals, memory snapshots and startup marks](performance/iris-xe.json) · [Production bundle sizes](performance/bundles.json) · [Browser runner](../scripts/profile.mjs)

## Findings

This build needs a sustained hardware test before GameNight ’27. The earlier 60 FPS garden capture represents a short still-camera sample. Frame times varied substantially during these production runs, including stalls well beyond the 16.7 ms budget for 60 FPS. The data does not establish a fastest browser.

- **Focus first on drawing and world setup.** Across the six paired hardware runs, the first frame took 7.65 to 17.47 seconds, or 47% to 63% of time to title. World construction took 1.30 to 5.48 seconds. The shared resource phase reached both WASM initialization milestones within 380 ms of its start in all six paired runs. Downloads, parsing and top-level evaluation can also happen earlier. The large physics bundle matters for delivery, but changing physics engines on these measurements would be premature.
- **Use Low as a starting point on this laptop.** In the separate Low orbit test, Edge measured 56.2 FPS with a 21 ms p95 frame interval. Chrome measured 50.5 FPS at 31 ms p95 and Firefox 38.2 FPS at 46 ms p95. Low did not eliminate stutter. On Medium even the smoother Chrome orbit recorded a 182 ms frame.
- **Budget for native and browser memory.** After the Medium orbit, browser private memory ranged from 1,086 to 1,380 MiB, a rise of 812 to 1,157 MiB over the blank browser. Check the full process tree under gameplay load and compare it with a blank browser.
- **Keep hardware acceleration enabled.** SwiftShader is a CPU renderer. Its results describe the cost of falling back to software, not another laptop GPU.

## Browser measurements

Chrome 159.0.8154.108, Edge 159.0.4402.55 and Playwright Firefox 153.0 were tested on the same laptop. Pass A followed Chrome, Edge, Firefox order. Pass B reversed the order for Medium. Low was measured in a separate pass. The CPU renderer ran separately after the hardware views. A system spot check during pass A showed battery power, about 738 MiB of available RAM and a reported CPU frequency of 1.03 GHz. These are uncontrolled measurements. Memory, power and scheduling may contribute to the variance, and the timings alone cannot identify the cause.

### Navigation to playable title

Chrome and Edge reached the title sooner on a repeat load. In Firefox B the repeat was slower and its first frame took 12.89 seconds. First draw and repeat draw are included in their respective totals. The world and navigation columns are from the first navigation.

| Run | First (s) | Repeat (s) | First draw (s) | Repeat draw (s) | Build world (s) | Bake lanes + crowd (s) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Chrome A | 15.48 | 5.84 | 7.65 | 0.81 | 2.19 | 0.48 |
| Edge A | 27.48 | 8.79 | 12.94 | 1.17 | 5.39 | 0.99 |
| Firefox A | 29.40 | 20.20 | 17.47 | 12.32 | 3.15 | 1.06 |
| Firefox B | 13.70 | 16.18 | 8.69 | 12.89 | 1.30 | 0.36 |
| Edge B | 32.29 | 6.54 | 17.47 | 2.72 | 5.48 | 0.99 |
| Chrome B | 14.04 | 5.73 | 7.87 | 0.83 | 2.22 | 0.51 |
| SwiftShader | 9.96 | 8.49 | 2.86 | 2.60 | 2.16 | 0.51 |

### Frame pacing

The still and orbit rows use Medium unless marked Low. The player stays at the same location. Inspect p95 and slow-frame counts alongside the average FPS.

| Workload | FPS | p50 ms | p95 ms | p99 ms | Max ms | Slow frames |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Chrome A · still | 7.9 | 164.1 | 247.5 | 271.1 | 272.1 | 132 |
| Chrome A · orbit | 8.5 | 132.1 | 246.2 | 279 | 487 | 141 |
| Edge A · still | 23.3 | 17.8 | 218.8 | 257.3 | 257.8 | 33 |
| Edge A · orbit | 48.8 | 17.2 | 36.2 | 110.4 | 218.7 | 10 |
| Firefox A · still | 22.2 | 39 | 87 | 115 | 133 | 99 |
| Firefox A · orbit | 20 | 49 | 83 | 131 | 231 | 115 |
| Firefox B · still | 21.2 | 47 | 87 | 97 | 98 | 116 |
| Firefox B · orbit | 18.3 | 50 | 97 | 124 | 277 | 132 |
| Edge B · still | 60 | 16.6 | 19.3 | 27.4 | 34.3 | 1 |
| Edge B · orbit | 54 | 17.1 | 24.8 | 65.9 | 96.4 | 4 |
| Chrome B · still | 59.7 | 16.3 | 23.6 | 26.3 | 33.4 | 1 |
| Chrome B · orbit | 49.3 | 17.4 | 30.3 | 95.8 | 181.6 | 8 |
| SwiftShader · still | 0.2 | 4801.4 | 5117.5 | 5117.5 | 5117.5 | 6 |
| SwiftShader · orbit | 0.2 | 5640.2 | 14642.2 | 14642.2 | 14642.2 | 6 |
| Chrome · orbit Low | 50.5 | 16.7 | 31 | 100.8 | 191.1 | 6 |
| Edge · orbit Low | 56.2 | 16.7 | 21 | 75.7 | 120.4 | 3 |
| Firefox · orbit Low | 38.2 | 21 | 46 | 66 | 134 | 61 |

### Memory in MiB

The playing snapshot follows the Medium orbit. The blank-to-playing delta is rounded to whole MiB. Other snapshots show one decimal place.

| Run | Blank | Title | Repeat title | Playing | Playing minus blank | JS playing |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Chrome A | 273.5 | 1052.6 | 1192.2 | 1085.6 | 812 | 17.6 |
| Edge A | 226.7 | 1016.3 | 1212.9 | 1138.1 | 911 | 64.5 |
| Firefox A | 383.6 | 1172.1 | 1411.6 | 1359.3 | 976 | n/a |
| Firefox B | 394 | 1212.9 | 1415.9 | 1378.8 | 985 | n/a |
| Edge B | 223.6 | 1002.2 | 1365.5 | 1380.1 | 1157 | 93.9 |
| Chrome B | 260.9 | 1043.5 | 1184 | 1174.6 | 914 | 42.4 |
| SwiftShader | 280.1 | 937.2 | 959.5 | 945.4 | 665 | 16.3 |

### Test limitations

An intermediate run finished Medium sampling but hit an ambiguous selector switching to Low. The trial showed the same variability. Chrome measured 59.3 FPS still and 9.2 during orbit, Edge 5.0 and 8.8, Firefox 22.4 and 20.4. Those partial runs are excluded from the paired tables. The second attempt kept the full Medium samples, but exact label matching failed at the Low step. Those automation errors remain in the raw file. Low was rerun independently using the preset's unique option and a drawing-buffer size assertion. The initial 24-frame SwiftShader still sample measured 0.2 FPS with a 4.86 second median. The longer software orbit hit the four-minute browser limit, so the repeat uses a short diagnostic.

## Initial bundle review

The [bundle audit](../scripts/bundle-report.mjs) reads the production HTML and checks the emitted chunks and embedded WebAssembly binaries. Sizes are **bytes**. Gzip uses Node defaults and Brotli uses quality 6. These are independent compression estimates, not observed network bytes.

| Initial chunk | Raw | Gzip | Brotli | Base64 WASM text | Decoded WASM |
| --- | ---: | ---: | ---: | ---: | ---: |
| Game | 307,010 | 115,400 | 108,112 | - | - |
| Three.js | 635,329 | 164,249 | 149,250 | - | - |
| Rapier | 2,216,108 | 825,614 | 704,526 | 2,073,436 | 1,555,075 |
| Recast | 767,589 | 228,633 | 203,524 | 453,464 | 340,097 |
| Total | 3,926,036 | 1,333,896 | 1,165,412 | 2,526,900 | 1,895,172 |

- **Three.js 0.180.0.** The scene, WebGL renderer, GLTFLoader, Meshopt decoder and HDR loader are used before the title is ready. Keep the shared chunk. Moving a required loader behind an import at the moment it is needed could serialize startup. The most useful follow-up is a first-frame trace separating shader linking, HDR filtering and texture uploads. Compare a small title scene against the cost of deferring work to the first playable frame.
- **Rapier 0.19.0.** The compatibility package inlines a WASM binary. Base64 accounts for 93.6% of the raw physics chunk, which represents 61.9% of all initial gzip JS. Physics is required for terrain, collision and the Recast obstacle probes. Test a compatible external WASM build in isolation before changing the existing package. Compare compressed bytes, decode/compile time, save restoration and bicycle contact. Merely splitting the same Base64 string into another JS file leaves the cost intact.
- **Recast 0.44.0.** Its compatibility module accounts for a second inlined binary. The installed WASM package exposes a separate `@recast-navigation/wasm/wasm` entry. Verify the wrapper imports, avoid shipping both builds, and check WASM MIME handling before switching. Separate initialization from the synchronous lane bake. A precomputed lane mesh keyed by the terrain and collision layout could avoid repeated probes while retaining live crowd movement. Recheck all twelve residents and dialogue access before enabling it.
- **Delivery.** Unwrapping both Base64 payloads removes 631,728 bytes of raw encoding overhead before loader changes. Actual compressed savings would differ. The 17 GLBs, three WebPs and one HDR also occupy 8,536,463 bytes on disk. Check hosting compression and caching for the assets as well as JavaScript. Use long immutable caching only for content-hashed names. The public models and textures have stable URLs.
- **Memory.** The two 12-layer RGBA8 texture arrays alone hold 24 MiB before mipmaps and about 32 MiB with full mip chains. The 24 MiB of source typed arrays, temporary canvas copies and decoded textures can coexist. This allocation estimate follows [palette.ts](../src/render/palette.ts) and is separate from the browser process observations. Profile texture lifetimes before increasing resolution.

A second Vite build with writes disabled reproduced the same four chunk hashes. Rollup attributed the Three.js chunk to core, renderer, GLTFLoader, Meshopt decoder, BufferGeometryUtils, HDRLoader and RoundedBoxGeometry. The physics chunk contains only the Rapier compatibility module. The navigation chunk combines the Recast WASM compatibility layer, core, generators and Vite preload helper. FastNoiseLite and three-mesh-bvh are in the game chunk.

The production build and all 81 regression tests passed. No production dependency, chunk splitting, quality setting or warning threshold changed during the review.

## What the measurements cover

- Windows laptop, Intel Iris Xe driver 32.0.101.5542, 7.68 GiB visible RAM. Chrome and Edge reported Iris Xe through ANGLE D3D11. Firefox returned a generic Intel D3D11 label. Windows enumerated only one display adapter. There is no measurement from a second physical GPU.
- Headless Playwright 1.62.1, Vite production preview on loopback. No network shaping. Each pass launches a fresh browser and opens the same build twice. The first navigation starts with a fresh browser profile. The repeat shares that browser and its caches. Neither pass flushes the OS disk cache or includes launching the browser. Browsers differ in resource timing and cache behaviour. Do not assume the repeat transfers zero bytes.
- Startup runs from the navigation time origin to `kerala/ready`, when the first title draw has returned and the loading screen is hidden. This is a CPU-side readiness marker. It does not measure display presentation, GPU completion, or the scripted wake-up. `entry` includes top-level imports and height-field generation. The span from `draw` to `ready` includes the entire first frame, so shader compilation cannot be isolated from uploads, scene updates or driver work here.
- The runner loads a synthetic Chapter I checkpoint through **Continue game** in a temporary browser profile. Arjun stands at the garden gate at 08:00 in clear weather. The camera starts at yaw -0.46, pitch 0.155, zoom 5.15. The game clock, crowd, animation and autosave run normally. No existing saves are read or written.
- After 1.8 seconds, sample 180 animation-frame intervals with the camera still and another 180 while holding the right arrow to orbit. The separate Low pass uses one navigation and switches from Medium to Low after resuming the same save, then waits another 1.5 seconds before orbiting. The viewport is 1162 × 644 at device scale 1. Low reduces the drawing buffer to 871 × 483. Low has a different warm-up history, so this is a sensitivity check. The optional CPU-only SwiftShader smoke test is limited to six frames per view and skips Low. Frame times include scheduling and application work. They are not GPU timers. Percentiles use nearest rank. Slow frames exceed 33.33 ms. FPS is total intervals divided by elapsed time.
- Memory is a snapshot of summed Windows private committed bytes for the dedicated browser process tree, including the browser and GPU processes. It is neither a resident set nor a VRAM reading. Deltas from a blank page include browser caches. The V8 column measures used JavaScript heap separately when available. It excludes many native and WebGL allocations. No forced garbage collection. Two navigations are insufficient for a leak diagnosis.

## Repeating on another GPU

Use Node 22, the project dependencies and an external Playwright installation. The profiling scripts are outside the production build. There is no new application dependency. On this workstation the following PowerShell commands use the bundled Playwright and its isolated Firefox download. On other machines set `PLAYWRIGHT_PATH` to an existing Playwright package directory or omit it when Playwright is already resolvable. Set `PLAYWRIGHT_BROWSERS_PATH` only if using a non-default browser cache.

```powershell
npm.cmd run build
node scripts/bundle-report.mjs
$env:PLAYWRIGHT_PATH = "$env:USERPROFILE\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\node_modules\playwright"
$env:PLAYWRIGHT_BROWSERS_PATH = "$PWD\.vite\pw-browsers"
$env:RUNS = "3"
node scripts/profile.mjs chrome edge firefox
```

Select only installed browsers. The default run includes a Low orbit following Medium. Set `$env:LOW_ONLY = "1"` before running the script for a separate Low-only pass, then clear it with `$env:LOW_ONLY = $null`. This pass writes to `.vite/profile-low-<browser names joined with hyphens>.json`. Use `node scripts/profile.mjs swiftshader` for an optional software comparison. Logs go to `.vite/profile-<browser names joined with hyphens>.json`. Repeating the same selection replaces that file. Each browser result is saved before the next. The runner stops each browser after four minutes if necessary. Windows private memory is blank when CIM is inaccessible. The script checks for a valid save, active garden objective, working WebGL context, resource failures and browser errors.

For event qualification, run the same build on a lower-end integrated adapter and a discrete GPU. Record the reported renderer, driver, AC or battery state, available RAM and native display refresh rate. Repeat in a visible browser on the actual event laptop with a sustained village ride. Keep thermal and background workload conditions comparable.
