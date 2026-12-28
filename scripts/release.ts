import { readdir, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

// Git ignores do not prevent Vite from copying files in public/ into a deployment.
export async function checkRelease(root: string) {
  const files = await readdir(root, { recursive: true, withFileTypes: true })
  for (const file of files) {
    if (file.name === '.gitkeep' && file.isFile()) continue
    // Wrangler adds this control file at the asset root before its second build.
    if (file.name === '.assetsignore' && file.isFile() && resolve(file.parentPath) === resolve(root))
      continue
    if (
      file.name.startsWith('.') ||
      file.isSymbolicLink() ||
      /\.local(?:[.-]|$)|\.(?:map|key|pem|pfx|p12|bundle|ipynb|log)$/i.test(file.name)
    )
      throw new Error('Private or development file in release: ' + file.name)
  }
  const headers = await readFile(join(root, '_headers'), 'utf8')
  if (
    !/^\/\*\s*$/m.test(headers) ||
    !/^\s*Content-Security-Policy:.*frame-ancestors 'none'/im.test(headers)
  )
    throw new Error('Missing site-wide framing protection')
}
