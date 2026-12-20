# Asset slots

The [asset manifest](MANIFEST.md) records licences, sources, adaptations and layer order.

`characters/arjun.glb` is an original skinned model generated from `src/player/arjunRig.ts`. Run `npm.cmd run model` from the project root to rebuild it with the Idle, Walk, Run and Jump clips and regenerate the twelve villagers. The runtime loads it through `src/player/Avatar.ts`. The bicycle and most of the environment use original procedural geometry.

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
