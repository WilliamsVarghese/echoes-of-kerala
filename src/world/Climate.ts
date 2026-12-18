import { MathUtils } from 'three'

export const weatherModes = ['Auto', 'Clear', 'Mist', 'Rain'] as const
export type Weather = (typeof weatherModes)[number]
const cycle: Weather[] = ['Clear', 'Mist', 'Clear', 'Rain', 'Mist', 'Clear', 'Rain']
const smooth = MathUtils.smoothstep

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
    } else this.hour = (this.hour + dt / 60) % 24
    this.sunset = lotusPending
    this.rain = MathUtils.damp(this.rain, Number(this.current === 'Rain'), 0.85, dt)
    this.mist = MathUtils.damp(this.mist, Number(this.current === 'Mist'), 0.55, dt)
  }
}
