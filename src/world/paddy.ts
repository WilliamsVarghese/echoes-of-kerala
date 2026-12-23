import { slopes } from '../render/ripples.ts'
import * as T from 'three'
import { palette, surfaceShader } from '../render/palette.ts'
import { height } from './terrain.ts'

// One continuous bed per field. The same local coordinates define both the
// walkable bunds and plant rows so paths stay clear in every graphics preset.
export function paddyBed(scene: T.Scene, time: T.IUniform<number>) {
  const plane = new T.PlaneGeometry(26, 18).rotateX(-Math.PI / 2)
  const bed = new T.MeshStandardMaterial()
  bed.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, palette, { waterTime: time, paddyWaves: slopes })
    s.vertexShader =
      'varying vec2 ground;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n ground=position.xz;')
    s.fragmentShader =
      surfaceShader +
      'varying vec2 ground; uniform float waterTime; uniform sampler2D paddyWaves;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
    vec2 st=ground*.54;
    vec3 mud=mapped?sampleColor(st,2.):vec3(.21,.11,.036);
    vec2 edge=abs(ground)-vec2(8.47*floor(abs(ground.x)/8.47+.5),4.47);
    float distanceToBank=max(abs(edge.x)-3.9,abs(edge.y)-4.12);
    float bank=distanceToBank+(mud.r-.18)*.28;
    float wet=1.-smoothstep(-.09,.035,bank);
    float damp=1.-smoothstep(.0,.16,bank);
    vec2 drift=waterTime*vec2(.017,-.009);
    vec2 ripple=texture2D(paddyWaves,ground*.24+drift).rg-.5;
    if(fidelity>=1.) ripple+=.46*(texture2D(paddyWaves,ground.yx*.39-drift).gr-.5);
    diffuseColor.rgb=mix(mud*vec3(1.72,1.46,1.12)*(1.-.32*damp),vec3(.044,.089,.073)+mud*.18,wet);
    diffuseColor.rgb*=.74+.26*smoothstep(.0,.24,abs(distanceToBank));`,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.87-.21*damp,.17,wet);')
        .replace(
          '#include <normal_fragment_maps>',
          `
    vec2 slope=mapped?sampleDetail(st,2.).rg:vec2(.5);
    normal=surfaceNormal(normal,-vViewPosition,st,mix(slope,vec2(.5)+ripple*.19,wet),.71);`,
        )
  }
  return (x: number, z: number) => {
    const plot = new T.Mesh(plane, bed)
    plot.name = 'Rice Terraces'
    plot.receiveShadow = true
    plot.position.set(x, height(x, z) + 0.015, z)
    scene.add(plot)
  }
}
