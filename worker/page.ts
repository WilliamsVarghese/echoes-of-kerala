type Assets = { fetch(request: Request): Promise<Response> }

// Use the same site-wide security rules even when a Worker handles the response.
export function gameWorker(rules: string) {
  const [path, ...lines] = rules.trim().split(/\r?\n/)
  if (path !== '/*') throw new Error('Expected site-wide header rules')
  const site = new Headers()
  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith('#')) continue
    const i = line.indexOf(':')
    if (i < 1 || !/^\s/.test(line)) throw new Error('Expected a site-wide header')
    site.set(line.slice(0, i).trim(), line.slice(i + 1).trim())
  }
  const policy = site.get('Content-Security-Policy')
  if (!policy?.includes('script-src ')) throw new Error('Missing script policy')
  const csp = policy

  return {
    async fetch(request: Request, env: { ASSETS: Assets }) {
      // A 304 could pair a cached challenge with a different response's nonce.
      const input = new Request(request)
      for (const key of ['If-None-Match', 'If-Modified-Since', 'Range', 'If-Range'])
        input.headers.delete(key)
      const asset = await env.ASSETS.fetch(input)
      if (asset.status !== 200 || !/^text\/html\b/i.test(asset.headers.get('Content-Type') ?? ''))
        return asset

      // Cloudflare reads the nonce from the response CSP and applies it to its
      // challenge. Never stamp arbitrary inline scripts in the document.
      const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18))))
      const response = new Response(asset.body, asset)
      site.forEach((value, name) => response.headers.set(name, value))
      response.headers.set(
        'Content-Security-Policy',
        csp.replace('script-src ', `script-src 'nonce-${nonce}' `),
      )
      response.headers.set('Cache-Control', 'private, no-store')
      response.headers.delete('ETag')
      response.headers.delete('Last-Modified')
      return response
    },
  }
}
