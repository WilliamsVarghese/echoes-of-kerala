// Optional tooling. Playwright stays outside the shipped game and package graph.
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { writeFileSync, mkdirSync } from 'node:fs'
import { freemem, totalmem } from 'node:os'
import { preview } from 'vite'

const { chromium, firefox } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const configurations = {
  chrome: { type: chromium, options: { channel: 'chrome' } },
  edge: { type: chromium, options: { channel: 'msedge' } },
  firefox: { type: firefox, options: {} },
  swiftshader: { type: chromium, options: { channel: 'chrome', args: ['--use-angle=swiftshader'] } },
}
const selected = process.argv.slice(2)
if (!selected.length || selected.some((name) => !Object.hasOwn(configurations, name))) {
  throw Error('Pass one or more browsers: chrome edge firefox swiftshader')
}
const runs = Number(process.env.RUNS || 1)
if (!Number.isInteger(runs) || runs < 1 || runs > 20) throw Error('RUNS must be 1 to 20')
const lowOnly = process.env.LOW_ONLY === '1'
const viewport = { width: 1162, height: 644 }
const round = (n) => Math.round(n * 10) / 10
const mib = (n) => round(n / 1048576)

// Measure only our disposable browser and its descendants. Sample between
// workloads since querying the OS during a run can disturb frame pacing.
function footprint(pid) {
  if (process.platform !== 'win32') return null
  const command = `
    $tree = Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,PrivatePageCount
    $ids = [Collections.Generic.HashSet[int]]::new()
    [void] $ids.Add(${pid})
    do {
      $old = $ids.Count
      foreach ($p in $tree) {
        if ($ids.Contains($p.ParentProcessId)) { [void] $ids.Add($p.ProcessId) }
      }
    } while ($ids.Count -gt $old)
    [long]$sum=0
    foreach ($p in $tree) {
      if ($ids.Contains($p.ProcessId)) { $sum += [long]$p.PrivatePageCount }
    }
    $sum`
  try {
    const bytes = Number(
      execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', command], {
        windowsHide: true,
        timeout: 15000,
      }),
    )
    return bytes > 0 ? mib(bytes) : null
  } catch {
    return null
  }
}

// Use the same valid checkpoint in every isolated context. No dev-only
// start locations or player-owned saves are needed for production profiling.
function garden() {
  localStorage.setItem(
    'kerala.progress.v1.auto',
    JSON.stringify({
      version: 1,
      date: Date.now(),
      feet: [-53, 0, 62.4],
      facing: 0.46,
      yaw: -0.46,
      pitch: 0.155,
      zoom: 5.15,
      story: { stage: 'find', revealed: false },
      bike: { position: [-54, 0, 56.9], yaw: 0, pitch: 0, riding: false },
      hunt: { bag: [], entries: [], illuminated: false, unlocked: false },
      met: [],
      hour: 8,
      weather: 'Clear',
      elapsed: 0,
    }),
  )
}

async function startup(page, url) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 })
  await page.waitForFunction(
    () =>
      document.querySelector('#loading')?.hidden ||
      document.querySelector('#loading p')?.textContent.includes('Could not load'),
    null,
    { timeout: 90000 },
  )
  return page.evaluate(async () => {
    if (!document.querySelector('#loading').hidden)
      throw Error(document.querySelector('#loading p').textContent)
    if (document.querySelector('#loadAuto').hidden) throw Error('Missing garden save')
    const gl = document.querySelector('#world').getContext('webgl2')
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)
    const marks = {}
    for (const m of performance.getEntriesByType('mark')) {
      if (m.name.startsWith('kerala/')) marks[m.name.slice(7)] = Math.round(m.startTime)
    }
    if (!marks.ready) throw Error('Build the game before profiling')
    const assets = performance.getEntriesByType('resource').filter((r) => r.name.includes('/assets/'))
    return {
      renderer,
      buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      marks,
      requests: assets.length,
      transferBytes: assets.reduce((n, r) => n + r.transferSize, 0),
    }
  })
}

async function frames({ rotate, software }) {
  const canvas = document.querySelector('#world')
  const gl = canvas.getContext('webgl2')
  const next = () => new Promise((resolve) => requestAnimationFrame(() => resolve(performance.now())))
  const intervals = []
  // CPU rasterization can take several seconds per frame. Use this only
  // to diagnose missing acceleration, never for a GPU ranking.
  const limit = software ? 6 : 180
  if (rotate) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight' }))
  try {
    let previous = await next()
    for (let i = 0; i < limit; i++) {
      const now = await next()
      intervals.push(now - previous)
      previous = now
      if (document.hidden || gl.isContextLost() || !document.querySelector('#objective')?.offsetWidth)
        throw Error('Game inactive')
    }
  } finally {
    if (rotate) window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowRight' }))
  }
  return intervals
}

function stats(intervals) {
  const sorted = [...intervals].sort((a, b) => a - b)
  const percentile = (p) => round(sorted[Math.ceil(sorted.length * p) - 1])
  return {
    fps: round((intervals.length * 1000) / intervals.reduce((a, b) => a + b)),
    p50: percentile(0.5),
    p95: percentile(0.95),
    p99: percentile(0.99),
    max: percentile(1),
    over33: intervals.filter((v) => v > 1000 / 30).length,
    ms: intervals.map(round),
  }
}

async function run(result, url) {
  const { name } = result
  const { type, options } = configurations[name]
  const server = await type.launchServer({ ...options, host: '127.0.0.1', headless: true })
  const deadline = setTimeout(() => void server.kill().catch(() => {}), 240000)
  try {
    const browser = await type.connect(server.wsEndpoint())
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1 })
    const problems = []
    page.on('pageerror', (e) => problems.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error' || /fallback|unavailable/i.test(m.text()))
        problems.push(m.text().slice(0, 180))
    })
    page.on('response', (r) => {
      if (!r.ok() && r.status() !== 304) problems.push(r.status() + ' ' + new URL(r.url()).pathname)
    })
    Object.assign(result, { version: browser.version(), viewport, problems })
    const cdp = type === chromium ? await page.context().newCDPSession(page) : null
    const memory = async () => {
      const privateMiB = footprint(server.process().pid)
      const heap = await cdp?.send('Runtime.getHeapUsage')
      return { availableMiB: mib(freemem()), privateMiB, jsMiB: heap ? mib(heap.usedSize) : null }
    }
    if (!lowOnly) result.blank = await memory()
    await page.addInitScript(garden)
    for (const pass of lowOnly ? ['cold'] : ['cold', 'warm']) {
      result[pass] = await startup(page, url)
      if (!lowOnly) result[pass].memory = await memory()
      console.log(name, pass, result[pass])
    }
    const software = /swiftshader|llvmpipe|software|warp\b/i.test(result.cold.renderer)
    if (name === 'swiftshader' && !software) throw Error('Software renderer not confirmed')
    if (lowOnly && software) throw Error('Low orbit requires hardware acceleration')
    await page.locator('#loadAuto').click()
    await page.waitForFunction(
      () =>
        /Garden/i.test(document.querySelector('.location h3')?.textContent) &&
        document.querySelector('#opening').hidden,
    )
    await page.waitForTimeout(1800)
    if (!lowOnly) {
      for (const scenario of ['still', 'orbit']) {
        const sample = stats(await page.evaluate(frames, { rotate: scenario === 'orbit', software }))
        result[scenario] = sample
        const { ms, ...summary } = sample
        console.log(name, scenario, summary)
      }
      result.play = await memory()
    }
    if (!software) {
      await page.keyboard.press('Escape')
      await page.locator('.preferences select:has(option[value="0.75"])').selectOption('0.75')
      await page.locator('#resume').click()
      await page.waitForTimeout(1500)
      result.lowBuffer = await page.evaluate(() => [
        document.querySelector('#world').width,
        document.querySelector('#world').height,
      ])
      if (result.lowBuffer[0] !== Math.floor(viewport.width * 0.75)) {
        throw Error('Low preset did not apply')
      }
      result.lowOrbit = stats(await page.evaluate(frames, { rotate: true, software }))
      console.log(name, 'low orbit', result.lowOrbit.fps)
    }
    if (problems.length) throw Error(problems.join('; '))
  } finally {
    clearTimeout(deadline)
    await server.close()
  }
}

mkdirSync('.vite', { recursive: true })
const report = { hostMiB: mib(totalmem()), timestamp: new Date().toISOString(), samples: [] }
const host = await preview({ preview: { host: '127.0.0.1', port: 0, open: false }, logLevel: 'error' })
try {
  for (let i = 0; i < runs; i++) {
    for (const name of selected) {
      const result = { name }
      report.samples.push(result)
      try {
        await run(result, host.resolvedUrls.local[0])
      } catch (error) {
        console.error(name, error)
        result.error = error.message
        process.exitCode = 1
      }
      writeFileSync(
        '.vite/profile-' + (lowOnly ? 'low-' : '') + selected.join('-') + '.json',
        JSON.stringify(report, null, 2) + '\n',
      )
    }
  }
} finally {
  await host.close()
}
