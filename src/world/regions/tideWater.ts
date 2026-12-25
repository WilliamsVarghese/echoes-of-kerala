import * as T from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { slopes } from '../../render/ripples.ts'

// One reflection for the entire pool. The stone paths occlude the sheet.
export function tideWater(root: T.Group, time: T.IUniform<number>) {
  const sheet = new Reflector(new T.PlaneGeometry(46, 46), {
    textureWidth: 512,
    textureHeight: 384,
    multisample: 0,
    clipBias: 0.001,
    shader: {
      uniforms: { tDiffuse: { value: null }, textureMatrix: { value: null }, color: { value: null } },
      vertexShader: `
        uniform mat4 textureMatrix;
        varying vec4 mirror;
        varying vec3 world;
        void main(){
          mirror = textureMatrix * vec4(position,1.);
          world = (modelMatrix * vec4(position,1.)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
        }`,
      fragmentShader: `
        uniform sampler2D tDiffuse, slopes;
        uniform bool reflected;
        uniform float time;
        varying vec4 mirror;
        varying vec3 world;
        void main(){
          vec2 q = world.xz;
          vec2 a = texture2D(slopes,q*.115+time*vec2(.017,-.009)).rg-.5;
          vec2 b = texture2D(slopes,q.yx*.27+time*vec2(-.023,.014)).gr-.5;
          vec2 ripple = a+.48*b;
          vec3 eye = normalize(cameraPosition-world);
          vec3 normal = normalize(vec3(.14*ripple.x,1.,.14*ripple.y));
          float grazing = 1.-clamp(dot(eye,normal),0.,1.);
          float fresnel = .19+.65*pow(grazing,3.);
          vec3 sky = vec3(.09,.27,.32)*(.84+.3*ripple.y);
          if(reflected){
            vec2 uv = mirror.xy/mirror.w;
            sky = texture2D(tDiffuse,clamp(uv+ripple*vec2(.014,.045),.001,.999)).rgb;
          }
          vec3 water = vec3(.006,.087,.081)*(.83+.29*a.y+.19*b.y);
          water += vec3(.61,.23,.036)*exp(-.32*length(q))*(.85+.37*ripple.y);
          vec3 c = mix(water,sky,fresnel);
          float spec = max(0.,dot(reflect(-eye,normal),normalize(vec3(-18.,32.,14.))));
          c += vec3(1.,.82,.5)*pow(spec,160.);
          float cascade = length(vec2(abs(q.x)-6.,q.y+21.25));
          float foam = 1.-smoothstep(.2,2.25,cascade+.64*ripple.y);
          c += vec3(.34,.66,.7)*foam*(.74+.48*b.x);
          gl_FragColor = vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    },
  })
  const reflected = { value: false }
  Object.assign((sheet.material as T.ShaderMaterial).uniforms, { time, slopes, reflected })
  sheet.rotation.x = -Math.PI / 2
  sheet.position.y = 0.082
  root.add(sheet)
  const renderMirror = sheet.onBeforeRender
  let enabled = false
  sheet.onBeforeRender = function (...args) {
    reflected.value = enabled && args[0].extensions.has('EXT_color_buffer_float')
    if (reflected.value) renderMirror.apply(this, args)
  }
  return (quality: number) => {
    enabled = quality >= 1
  }
}
