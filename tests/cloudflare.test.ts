import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gameWorker } from '../worker/page.ts'

const rules = readFileSync('public/_headers', 'utf8')
const worker = gameWorker(rules)
const url = 'https://echoesofkerala.live/'

test('each HTML page gets one fresh nonce and retains every other security directive', async () => {
  const seen = new Set<string>()
  for (const path of ['', '?lang=ml', 'index.html', 'village']) {
    const request = new Request(url + path, {
      headers: {
        'If-None-Match': '"old"',
        'If-Modified-Since': new Date().toUTCString(),
        Range: 'bytes=0-99',
      },
    })
    const html = '<script type="module" src="/assets/main.js"></script><script>/* no nonce */</script>'
    const result = await worker.fetch(request, {
      ASSETS: {
        async fetch(input) {
          assert.equal(input.url, request.url)
          for (const h of ['If-None-Match', 'If-Modified-Since', 'Range'])
            assert.ok(!input.headers.has(h))
          return new Response(html, {
            headers: {
              'Content-Type': 'text/html; charset=utf-8',
              ETag: '"old"',
              'Last-Modified': 'yesterday',
            },
          })
        },
      },
    })
    assert.equal(await result.text(), html)
    const csp = result.headers.get('content-security-policy')!
    const nonce = csp.match(/script-src 'nonce-([a-zA-Z0-9+/]{24})' /)?.[1]
    assert.ok(nonce && !seen.has(nonce))
    seen.add(nonce)
    assert.equal(result.headers.get('cache-control'), 'private, no-store')
    assert.ok(!result.headers.has('etag') && !result.headers.has('last-modified'))
    for (const line of rules.trim().split(/\r?\n/).slice(1)) {
      const key = line.slice(0, line.indexOf(':')).trim()
      const value = line.slice(line.indexOf(':') + 1).trim()
      assert.equal(result.headers.get(key)?.replace(`'nonce-${nonce}' `, ''), value)
    }
    assert.doesNotMatch(csp.match(/script-src [^;]+/)![0], /'unsafe-inline'|'unsafe-eval'/)
  }
})

test('redirects, errors and static files pass through unchanged', async () => {
  for (const asset of [
    Response.redirect(url),
    new Response(null, { status: 404, headers: { 'Content-Type': 'text/html' } }),
    new Response('asset', { headers: { 'Content-Type': 'text/javascript', ETag: '"keep"' } }),
  ]) {
    assert.equal(await worker.fetch(new Request(url), { ASSETS: { fetch: async () => asset } }), asset)
  }
})
