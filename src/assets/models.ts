import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

// Shared loader configuration for local characters, props and buildings.
// glTF metallic-roughness materials and texture colour spaces are handled by GLTFLoader.
export function modelLoader() {
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
}
