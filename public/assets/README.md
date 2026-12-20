# Asset slots

The [asset manifest](MANIFEST.md) records licences, sources, adaptations and layer order.

`characters/arjun.glb` is the olive explorer reconstruction. `scripts/explorer.ts` fits the costume, boots, hands, pack and head to the existing skeleton from `src/player/arjunRig.ts`. `scripts/export-arjun.ts` embeds `scripts/explorer.jpg` in the GLB. Run `npm.cmd run model` from the project root to rebuild it with the Idle, Walk, Run and Jump clips and regenerate the twelve villagers. The runtime loads it through `src/player/Avatar.ts`. The bicycle and most of the environment use original procedural geometry.

The checked-in atlas is sufficient for normal builds. To rebuild it from the same 120-frame, 1080-square showcase, run `npx --no-install tsx scripts/bake-explorer.ts "path/to/tripo-showcase-4467fed9-e870-4f2f-9cfb-0ea59b44e836.mp4" "path/to/Alternate Arjun_ Olive Kerala Explorer.png"` from the repository root, then `npm.cmd run model`. The optional bake expects Python with OpenCV and NumPy for decoding and encoding. It projects frames 0, 30, 60 and 90 onto cylindrical UV strips. The matching 1024 × 1536 olive explorer portrait supplies the front of the head. Facial landmarks are aligned with the bind pose before blending into the side views at the temples. The texture coordinate mapping allocates more space to the eyes and mouth. Profiles are specific to these sources. The portrait SHA-256 is `22E2065CEDC63908873BF1B433441618FA82D17D9BF7B391420D9B16E7F33F1D`. The video SHA-256 is `D9782EC3AF8AF9E79BE81ECD2F849C56FE29916474255DBCC4AA86E9AB43C398`. See [usage and provenance](MANIFEST.md) before redistributing.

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
