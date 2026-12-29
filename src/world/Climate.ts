import { MathUtils } from 'three'

export const weatherModes = ['Auto', 'Clear', 'Mist', 'Rain'] as const
export type Weather = (typeof weatherModes)[number]
const cycle: Weather[] = ['Clear', 'Mist', 'Clear', 'Rain', 'Mist', 'Clear', 'Rain']
const smooth = MathUtils.smoothstep

// Map the 06:00–18:00 solar arc to 18 real minutes and the rest to six.
// Advance in cycle seconds so crossing dawn or dusk never loses time.
const daySeconds = 18 * 60
const nightSeconds = 6 * 60
function advanceHour(hour: number, dt: number) {
  const sinceDawn = hour < 6 ? hour + 18 : hour - 6
  const seconds =
    sinceDawn < 12 ? (sinceDawn * daySeconds) / 12 : daySeconds + ((sinceDawn - 12) * nightSeconds) / 12
  const next = (seconds + dt) % (daySeconds + nightSeconds)
  return next < daySeconds
    ? 6 + (next * 12) / daySeconds
    : (18 + ((next - daySeconds) * 12) / nightSeconds) % 24
}

export class Climate {
  hour = 8
  elapsed = 0
  mode: Weather = 'Auto'
  rain = 0
  mist = 0
  private sunset = false
  get current() {
    return this.mode === 'Auto' ? cycle[Math.floor(this.elapsed / 105) % cycle.length] : this.mode
  }
  get label() {
    const minutes = Math.floor(this.hour * 60)
    return (
      [Math.floor(minutes / 60), minutes % 60].map((n) => String(n).padStart(2, '0')).join(':') +
      ' · ' +
      this.current
    )
  }
  get angle() {
    return ((this.hour - 6) * Math.PI) / 12
  }
  get daylight() {
    return smooth(Math.sin(this.angle), -0.22, 0.22)
  }
  get twilight() {
    return 1 - smooth(Math.abs(Math.sin(this.angle) - 0.04), 0, 0.34)
  }
  restore(hour = 8, elapsed = 0, mode: Weather = 'Auto') {
    this.hour = hour
    this.elapsed = elapsed
    this.mode = mode
    this.rain = Number(this.current === 'Rain')
    this.mist = Number(this.current === 'Mist')
    this.sunset = false
  }
  tick(dt: number, lotusPending: boolean) {
    this.elapsed += dt
    // Linger at sunset for the first temple clue, whatever time the box opened.
    if (lotusPending) {
      if (!this.sunset) this.hour = 17.55
      this.hour = MathUtils.damp(this.hour, 17.7, 1, dt)
    } else this.hour = advanceHour(this.hour, dt)
    this.sunset = lotusPending
    this.rain = MathUtils.damp(this.rain, Number(this.current === 'Rain'), 0.85, dt)
    this.mist = MathUtils.damp(this.mist, Number(this.current === 'Mist'), 0.55, dt)
  }
}
