import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'
import { MeshoptEncoder } from 'meshoptimizer'

// Offline only. Keep node names, animation tracks, PBR textures and skeletons.
// No welding, transform baking, mesh simplification or texture transcoding.
export async function compressModel(source: Uint8Array) {
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
  const data = await io.binaryToJSON(source)
  const supported = new Set(ALL_EXTENSIONS.map((ext) => ext.EXTENSION_NAME))
  for (const extension of data.json.extensionsUsed ?? []) {
    if (
      extension === 'EXT_meshopt_compression' ||
      extension === 'KHR_draco_mesh_compression' ||
      !supported.has(extension)
    ) {
      throw new Error('Use the original uncompressed GLB. Unsupported input extension ' + extension)
    }
  }
  await MeshoptEncoder.ready
  const doc = await io.readJSON(data)
  if (!doc.getRoot().listMeshes().length) throw Error('The GLB contains no mesh.')
  doc
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE })
  return io.writeBinary(doc)
}
