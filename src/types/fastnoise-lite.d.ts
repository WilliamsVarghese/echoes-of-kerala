// fastnoise-lite 1.1.1 ships JavaScript only. Keep the declarations to the API used here.
declare module 'fastnoise-lite' {
  export default class FastNoiseLite {
    static readonly NoiseType: { readonly OpenSimplex2S: 'OpenSimplex2S' }
    static readonly FractalType: { readonly FBm: 'FBm'; readonly Ridged: 'Ridged' }
    constructor(seed: number)
    SetFrequency(frequency: number): void
    SetNoiseType(type: 'OpenSimplex2S'): void
    SetFractalType(type: 'FBm' | 'Ridged'): void
    SetFractalOctaves(count: number): void
    SetFractalGain(gain: number): void
    GetNoise(x: number, z: number): number
  }
}
