// Optional offline rebuild of the cylindrical texture atlas from the supplied
// 1080 square turntable. OpenCV only handles MP4 decoding and JPEG encoding.
import { execFileSync } from 'node:child_process'
import { faceAngle, tiles, type Tile } from './explorer.ts'
const [path, portrait] = process.argv.slice(2)
if (!path || !portrait) throw Error('Pass the original showcase MP4 and matching olive explorer PNG')
const rgb = execFileSync(
  'python',
  [
    '-c',
    `
import cv2,sys
video=cv2.VideoCapture(sys.argv[1])
assert video.get(7)==120 and video.get(3)==1080 and video.get(4)==1080
for i in range(91):
    ok,frame=video.read()
    if i%30==0: sys.stdout.buffer.write(cv2.cvtColor(frame,cv2.COLOR_BGR2RGB).tobytes())
image=cv2.imread(sys.argv[2])
assert image.shape==(1536,1024,3)
sys.stdout.buffer.write(cv2.cvtColor(image[:230],cv2.COLOR_BGR2RGB).tobytes())
`,
    path,
    portrait,
  ],
  { maxBuffer: 16000000 },
)
const output = Buffer.alloc(1024 * 1024 * 3, 63)
type Color = [number, number, number]
type Profile = [number, number, number][]
function clamp(t: number) {
  return Math.max(0, Math.min(1, t))
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t
function lerp(a: Color, b: Color, t: number): Color {
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
}
// Rows give vertical image coordinate and the two edges of the visible
// cross-section. Side and rear plates are measured from x = 300.
function sample(frame: number, profile: Profile, v: number, t: number): Color {
  const y = mix(profile[0][0], profile.at(-1)![0], v)
  let k = 1
  while (k < profile.length - 1 && profile[k][0] < y) k++
  const a = profile[k - 1],
    b = profile[k],
    q = (y - a[0]) / (b[0] - a[0])
  const x = (frame === 0 ? 0 : 300) + mix(mix(a[1], b[1], q), mix(a[2], b[2], q), clamp(0.5 + 0.496 * t))
  const i = 3 * (1080 * (1080 * frame + Math.floor(y)) + Math.floor(x))
  function read(j: number) {
    return mix(mix(rgb[j], rgb[j + 3], x % 1), mix(rgb[j + 3240], rgb[j + 3243], x % 1), y % 1)
  }
  return [read(i), read(i + 1), read(i + 2)]
}
function bake(tile: Tile, fn: (v: number, x: number, f: number) => Color) {
  const [l, t, w, h] = tiles[tile]
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const u = clamp((i - 4.5) / (w - 10))
      const angle = tile === 'head' ? faceAngle(u) : (u - 0.5) * Math.PI * 2
      const color = fn(clamp((j - 4.5) / (h - 10)), Math.sin(angle), Math.cos(angle))
      const idx = ((t + j) * 1024 + l + i) * 3
      for (let k = 0; k < 3; k++) output[idx + k] = Math.round(Math.min(255, color[k]))
    }
}
const ramp = (f: number, a = 0.47, b = 0.79) => clamp((Math.abs(f) - a) / (b - a))
const side = (x: number, f: number, v: number, r: Profile, l: Profile) =>
  x > 0 ? sample(1, r, v, -f) : sample(3, l, v, f)
// Vertical landmarks on the olive portrait. Each row stores bind height
// in cm, image row, facial midline and projection half-span in pixels.
const faceRows = [
  [176.6, 21, 514, 8],
  [175, 30, 511, 44],
  [173, 45, 510, 58],
  [171, 60, 510, 66],
  [169, 79, 511, 67],
  [166.5, 99, 513, 66],
  [165, 113, 514.7, 66],
  [163.5, 125, 515, 65],
  [161.9, 137, 516.5, 64],
  [160.7, 149, 517, 63],
  [159.3, 162, 516.7, 54],
  [157, 180, 516.4, 51],
  [155.2, 192, 516, 43],
  [153.5, 199, 515, 28],
  [152.3, 203, 514, 9],
]
function portraitColor(v: number, x: number): Color {
  const height = 176.6 - v * 24.3
  let k = 1
  while (k < faceRows.length - 1 && faceRows[k][0] > height) k++
  const a = faceRows[k - 1],
    b = faceRows[k],
    t = (a[0] - height) / (a[0] - b[0])
  const at = (i: number) => mix(a[i], b[i], t)
  const dx = x * at(3),
    px = at(2) + dx,
    py = at(1) - 0.068 * dx
  const offset = (4 * 1080 * 1080 + 1024 * Math.floor(py) + Math.floor(px)) * 3
  function channel(c: number) {
    const p = offset + c
    const read = (i: number) => mix(rgb[i], rgb[i + 3], px % 1)
    return mix(read(p), read(p + 3072), py % 1)
  }
  return [channel(0), channel(1), channel(2)]
}
bake('head', (v, x, f) => {
  const front = portraitColor(v, x)
  const back = sample(
    2,
    [
      [193, 232, 262],
      [213, 214, 285],
      [235, 208, 290],
      [257, 211, 279],
      [275, 217, 268],
      [281, 225, 260],
    ],
    v,
    -x,
  )
  const cheek = side(
    x,
    f,
    v,
    [
      [177, 167, 190],
      [192, 137, 211],
      [207, 134, 217],
      [227, 127, 197],
      [250, 125, 191],
      [267, 136, 209],
      [287, 143, 163],
    ],
    [
      [174, 284, 314],
      [189, 270, 353],
      [212, 261, 347],
      [238, 259, 333],
      [255, 264, 348],
      [280, 317, 342],
    ],
  )
  // Transition on the temples, beyond both eyes.
  const fade = f > 0 ? ramp(f, 0.49, 0.68) : ramp(f, 0.32, 0.63)
  return lerp(cheek, f > 0 ? front : back, fade * fade * (3 - 2 * fade))
})
bake('shirt', (v, x, f) => {
  const front = sample(
    0,
    [
      [305, 487, 591],
      [310, 473, 602],
      [315, 448, 624],
      [350, 455, 614],
      [410, 458, 609],
      [469, 457, 613],
      [516, 454, 617],
      [569, 450, 628],
      [591, 458, 621],
    ],
    v,
    x,
  )
  const back = sample(
    2,
    [
      [282, 222, 269],
      [305, 186, 284],
      [322, 202, 271],
      [331, 197, 248],
    ],
    Math.min(1, v * 4),
    -x,
  )
  const cloth = sample(
    0,
    [
      [304, 480, 496],
      [352, 475, 504],
      [413, 467, 502],
      [492, 465, 507],
      [581, 454, 497],
    ],
    v,
    f,
  )
  return lerp(cloth, f >= 0 ? front : lerp(back, cloth, clamp(v * 6 - 0.65)), ramp(f, 0.24, 0.59))
})
bake('pack', (v, x, f) => {
  const back = sample(
    2,
    [
      [322, 219, 299],
      [333, 207, 316],
      [357, 195, 334],
      [389, 184, 351],
      [418, 178, 356],
      [456, 170, 369],
      [510, 178, 359],
      [535, 195, 335],
      [546, 223, 318],
    ],
    v,
    -x,
  )
  const panel = side(
    x,
    f,
    v,
    [
      [329, 266, 271],
      [363, 274, 316],
      [403, 272, 347],
      [446, 267, 354],
      [503, 268, 354],
      [529, 273, 332],
      [544, 279, 312],
    ],
    [
      [323, 225, 233],
      [353, 165, 232],
      [398, 141, 231],
      [454, 123, 230],
      [508, 125, 239],
      [534, 148, 233],
      [546, 171, 219],
    ],
  )
  return lerp(panel, back, f < 0 ? ramp(f, 0.36, 0.69) : 0)
})
for (const right of [true, false]) {
  bake(right ? 'armR' : 'armL', (v, x, f) => {
    const outer = right
      ? sample(
          1,
          [
            [304, 198, 233],
            [328, 195, 247],
            [373, 195, 256],
            [423, 206, 256],
            [454, 205, 247],
            [472, 204, 239],
            [521, 198, 222],
            [565, 182, 201],
            [585, 176, 197],
          ],
          v,
          -f,
        )
      : sample(
          3,
          [
            [310, 296, 314],
            [332, 277, 324],
            [373, 268, 318],
            [428, 267, 315],
            [459, 276, 319],
            [481, 290, 323],
            [530, 313, 338],
            [578, 340, 351],
          ],
          v,
          f,
        )
    const front = right
      ? sample(
          0,
          [
            [311, 608, 620],
            [336, 616, 636],
            [420, 624, 657],
            [465, 628, 666],
            [480, 638, 670],
            [537, 652, 669],
            [578, 659, 672],
          ],
          v,
          x,
        )
      : sample(
          0,
          [
            [310, 444, 455],
            [347, 422, 450],
            [412, 411, 441],
            [460, 400, 439],
            [491, 404, 433],
            [568, 407, 427],
            [586, 410, 425],
          ],
          v,
          x,
        )
    return lerp(outer, front, ramp(f))
  })
  bake(right ? 'legR' : 'legL', (v, x, f) => {
    const front = right
      ? sample(
          0,
          [
            [586, 549, 570],
            [612, 550, 625],
            [670, 550, 628],
            [729, 559, 622],
            [763, 566, 615],
            [840, 573, 622],
            [925, 577, 623],
            [937, 583, 623],
          ],
          v,
          x,
        )
      : sample(
          0,
          [
            [580, 513, 529],
            [610, 452, 528],
            [699, 446, 517],
            [747, 449, 509],
            [785, 446, 496],
            [902, 442, 489],
            [945, 441, 485],
          ],
          v,
          x,
        )
    const back = right
      ? sample(
          2,
          [
            [578, 167, 234],
            [672, 158, 233],
            [760, 163, 212],
            [862, 156, 212],
            [945, 154, 202],
          ],
          v,
          -x,
        )
      : sample(
          2,
          [
            [578, 244, 314],
            [687, 254, 328],
            [778, 275, 323],
            [908, 290, 335],
            [931, 294, 334],
          ],
          v,
          -x,
        )
    const cargo = side(
      x,
      f,
      v,
      [
        [576, 212, 259],
        [625, 208, 248],
        [664, 164, 245],
        [728, 174, 248],
        [780, 195, 261],
        [901, 216, 274],
        [963, 239, 269],
      ],
      [
        [578, 225, 322],
        [630, 231, 318],
        [687, 226, 338],
        [736, 215, 327],
        [836, 206, 272],
        [913, 202, 258],
        [968, 205, 246],
      ],
    )
    return lerp(cargo, f > 0 ? front : back, ramp(f, 0.33, 0.79))
  })
}
bake('boot', (v, x, f) => {
  const toecap = sample(
    0,
    [
      [951, 448, 479],
      [978, 442, 474],
      [1009, 424, 467],
      [1023, 427, 466],
    ],
    v,
    x,
  )
  const heel = sample(
    2,
    [
      [956, 151, 194],
      [992, 164, 199],
      [1010, 176, 198],
    ],
    v,
    -x,
  )
  const leather = side(
    x,
    f,
    v,
    [
      [967, 247, 280],
      [984, 221, 284],
      [1008, 164, 288],
      [1018, 155, 255],
      [1032, 161, 211],
    ],
    [
      [973, 220, 254],
      [997, 211, 293],
      [1018, 224, 350],
      [1034, 302, 344],
    ],
  )
  return lerp(leather, f > 0 ? toecap : heel, ramp(f, 0.78, 0.96))
})
// Preserve the falloff from the beard to the neckline.
bake('neck', (v, x, f) =>
  lerp([104, 57, 33], [177, 111, 74], clamp(0.22 + 1.22 * v + 0.17 * x - 0.21 * f)),
)
bake('skin', (v, x, f) =>
  lerp(
    [191, 119, 88],
    sample(
      0,
      [
        [484, 404, 429],
        [541, 409, 426],
        [562, 411, 423],
      ],
      v,
      x,
    ),
    0.34 + 0.14 * f,
  ),
)

bake('strap', (v, x) =>
  sample(
    0,
    [
      [299, 467, 481],
      [337, 463, 476],
      [386, 455, 464],
    ],
    v,
    x,
  ),
)
bake('trim', () => [76, 73, 66])
bake('sole', () => [42, 39, 36])
bake('pants', (v, x) =>
  sample(
    2,
    [
      [576, 174, 220],
      [632, 163, 211],
    ],
    v,
    x,
  ),
)
bake('collar', (v, x) =>
  sample(
    2,
    [
      [289, 220, 267],
      [307, 219, 279],
    ],
    v,
    x,
  ),
)

execFileSync(
  'python',
  [
    '-c',
    `
import sys,cv2,numpy as np
atlas=np.frombuffer(sys.stdin.buffer.read(),np.uint8).reshape((1024,1024,3))
assert cv2.imwrite('scripts/explorer.jpg',cv2.cvtColor(atlas,cv2.COLOR_RGB2BGR),[cv2.IMWRITE_JPEG_QUALITY,94])
`,
  ],
  { input: output },
)
