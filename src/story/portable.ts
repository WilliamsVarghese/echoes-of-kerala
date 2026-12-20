import { decode, type Save } from './Saves.ts'

const format = 'echoes-of-kerala'
const current = 2
const maxBytes = 128 * 1024

// Version 1 was the bare local checkpoint. Version 2 identifies the game
// independently of the checkpoint schema. Add one step per older file version.
const migrations = new Map<number, (value: unknown) => unknown>([
  [1, (checkpoint) => ({ format, version: 2, checkpoint })],
])

export function exportSave(checkpoint: Save) {
  if (!decode(JSON.stringify(checkpoint))) throw Error('Cannot export this checkpoint.')
  return JSON.stringify({ format, version: current, checkpoint })
}

export async function importSave(file: Blob): Promise<Save> {
  if (file.size > maxBytes) throw Error('Save files must be 128 KiB or smaller.')
  let data: unknown
  try {
    data = JSON.parse(await file.text())
  } catch {
    throw Error('Cannot read this file. Choose a JSON save.')
  }
  const invalid = 'Invalid or damaged Echoes of Kerala save.'
  if (!data || typeof data !== 'object' || !('version' in data)) throw Error(invalid)
  const version = data.version
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) throw Error(invalid)
  if (version > current) throw Error('This save needs a newer version of the game.')
  if (version === 1 && 'format' in data) throw Error(invalid)
  for (let v = version; v < current; v++) {
    const migrate = migrations.get(v)
    if (!migrate) throw Error('Unsupported save version.')
    data = migrate(data)
  }
  if (
    !data ||
    typeof data !== 'object' ||
    !('format' in data) ||
    data.format !== format ||
    !('checkpoint' in data)
  )
    throw Error(invalid)
  const save = decode(JSON.stringify(data.checkpoint))
  if (!save) throw Error(invalid)
  return save
}
