# Asset slots

The [asset manifest](MANIFEST.md) records licences, sources, adaptations and layer order.

## Arjun's house and the three villagers

The optimized assets ship with the game. To rebuild them from the supplied GLBs, run these commands from the repository root. The character importer uses Python and Pillow for texture encoding. Keep the original downloads outside `public`.

```powershell
npx.cmd --no-install tsx scripts/import-home.ts "$HOME/Downloads/indian_house_old.glb"
npx.cmd --no-install tsx scripts/import-neighbours.ts "$HOME/Downloads"
```

The second command uses `indian_man_in_dhoti.glb` and `south_indian_women.glb`. The imported files have their own names so that rebuilding the original villagers preserves the new models.

## Player

`characters/arjun.glb` combines the supplied Indian Teenager skin with the explorer outfit, boots, watch and backpack. See the [manifest](MANIFEST.md) for credits. No downloads or original files are required for play or production builds.

- Run `npm.cmd run model` to regenerate the hair, beard, wardrobe, rig, grip pose and clips while retaining the imported surfaces in the checked-in GLB. The command also regenerates the twelve original villagers.
- For a fresh character import use `npm.cmd run model -- "path/to/indian_teenager.glb"`. The source used here has SHA-256 `49963C89841458EA44B7EC3D25BCB32EFD7E1BC8938B78F7AAB50FAAE4211426`. The adaptation in `scripts/indian-teenager.ts` targets this model's T pose and material names. Keep the source outside the public directory.
- The wardrobe atlas is `scripts/explorer.jpg`. To regenerate it from the original Tripo references, run `npx --no-install tsx scripts/bake-explorer.ts "path/to/tripo-showcase-4467fed9-e870-4f2f-9cfb-0ea59b44e836.mp4" "path/to/Alternate Arjun_ Olive Kerala Explorer.png"`, then `npm.cmd run model`. This optional step needs Python with OpenCV and NumPy. The new face has its own material and uses no part of this atlas.

Use metres, Y up, local negative Z forward and a foot-level root for actors. A replacement model must match the joint names, limb lengths and clips expected by Avatar or supply an adapter. Run the pedal and handlebar contact tests after changing the rig. Keep colliders separate from visual meshes. Record attribution and usage rights for any future third-party exports here.

## Brass lamps

`props/nilavilakku.glb` is an original one-metre Kerala standing lamp. Regenerate it with `.\node_modules\.bin\tsx.cmd scripts/export-lamp.ts` from the project root. This overwrites the generated GLB. The script builds the turned shaft, oil dish, flared foot and five wicks with Three.js, then runs glTF Transform and Meshoptimizer. The shipped file is 31,720 bytes.

Keep the base at the origin. `src/assets/lamps.ts` draws the nearby lamps in two batches, one for the metal and one for the wicks. If loading fails, `src/world/build.ts` supplies the procedural lamp. The inventory pickup uses that movable version so collecting it removes the correct object.

## Importing a Tripo AI model

Keep the original export outside `public`. Start with an uncompressed, self-contained GLB with embedded textures. Check the usage rights, scale, origin, UVs and triangle count. For example, with the destination directory already present, run this from the project root.

```powershell
npm.cmd run optimize -- "art/boat.glb" "public/assets/props/boat.glb"
```

The offline encoder refuses to overwrite files, re-encode Draco or Meshopt input, or process unknown extensions. Compare file sizes and visually check the result. Compression leaves mesh complexity and texture resolution unchanged. Load the chosen file with `await modelLoader().loadAsync('/assets/props/boat.glb')` from `src/assets/models.ts`. For a static prop, call `propParts(asset.scene, targetHeightInMetres)` from the same module. It bakes nested transforms, keeps material groups and recentres the entire prop at ground level. Register any static collision proxies with the region builder. See `src/assets/planting.ts` for instanced examples. For a skinned or morph-target model, keep its rig and retarget clips separately. Arjun is compressed automatically during a production build when this saves space.

## Material Maker

Use the embedded glTF metallic-roughness material when present. For separate UV textures, pass `{ baseColor, normal, roughness, metalness, occlusion }` to `surfaceMaterial` from `src/assets/materials.ts`. Only base colour is required. Supply an OpenGL normal map. For packed ORM, pass the same texture for occlusion (red), roughness (green) and metalness (blue). Base colour uses sRGB and the other channels carry linear data. For external maps applied to glTF UVs, set `flipY = false` before uploading the textures.
