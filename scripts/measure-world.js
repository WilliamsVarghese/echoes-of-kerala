// Import from DevTools on the Vite dev server. Instrument this canvas only,
// release the hooks after each sample, and keep this out of the game bundle.
export async function measureWorld() {
  const gl = document.querySelector('#world')?.getContext('webgl2')
  if (!gl || gl.isContextLost() || document.hidden) throw Error('Keep the running game in front')
  const intervals = [],
    restore = []
  let calls = 0,
    triangles = 0,
    midpoint
  try {
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
      const original = gl[name]
      const own = Object.hasOwn(gl, name)
      const index = name.startsWith('drawArrays') ? 2 : 1
      const instanced = name.endsWith('Instanced')
      gl[name] = function (...args) {
        calls++
        if (args[0] === gl.TRIANGLES) {
          triangles += (args[index] * (instanced ? args.at(-1) : 1)) / 3
        }
        return original.apply(this, args)
      }
      restore.push(() => {
        if (own) gl[name] = original
        else delete gl[name]
      })
    }
    const frame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(performance.now())))
    let previous = await frame()
    for (let i = 0; i < 120; i++) {
      calls = triangles = 0
      const now = await frame()
      if (!calls || now - previous > 1000) throw Error('Resume the game and keep this tab active')
      intervals.push(Math.round(now - previous))
      previous = now
      if (i === 60) midpoint = { calls, triangles }
    }
    intervals.sort((a, b) => a - b)
    return {
      resolution: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      ...midpoint,
      fps: Math.round(1200000 / intervals.reduce((a, b) => a + b, 0)) / 10,
      medianMs: intervals[60],
      p95Ms: intervals[114],
    }
  } finally {
    for (const undo of restore) undo()
  }
}
