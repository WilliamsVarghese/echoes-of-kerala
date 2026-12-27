import * as T from 'three'
import { graphics } from './graphics.ts'
import { landscapeNoise } from './groundMask.ts'
import type { landscape } from './landscape.ts'

// Reconstruct view-space positions from the existing depth buffer. Only High,
// Ultra and explicit SSAO overrides pay for these taps. UI stays in the DOM.
export function presentation(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  light: ReturnType<typeof landscape>,
) {
  const size = new T.Vector2()
  let target: T.WebGLRenderTarget | undefined
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const view = new T.Scene(),
    lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const uniforms = {
    frame: { value: null as T.Texture | null },
    depthMap: { value: null as T.DepthTexture | null },
    texel: { value: new T.Vector2() },
    unproject: { value: camera.projectionMatrixInverse },
    ao: { value: false },
    bloom: { value: false },
    fine: { value: false },
    dialogueFocus: { value: 0 },
    toWorld: { value: camera.matrixWorld },
    sunProjection: { value: light.sun.shadow.matrix },
    sunDepth: { value: null as T.Texture | null },
    sunlight: light.sky.solar,
    airNoise: { value: landscapeNoise },
    windTime: light.sky.time,
    warm: light.sky.dusk,
    airDensity: { value: 0 },
    shafts: { value: false },
  }
  const mat = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms,
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
   #include <packing>
   uniform sampler2D frame,depthMap,sunDepth,airNoise;
   uniform mat4 toWorld,sunProjection;
   uniform vec3 sunlight;
   uniform float windTime,warm,airDensity;
   uniform bool shafts;
   uniform vec2 texel;
   uniform mat4 unproject;
   uniform bool ao,bloom,fine;
   uniform float dialogueFocus;
   varying vec2 v;
   vec3 reconstruct(vec2 p){
     vec4 pos=unproject*vec4(p*2.-1.,textureLod(depthMap,p,0.).x*2.-1.,1.);
     return pos.xyz/pos.w;
   }
   float occlusion(){
     vec3 centre=reconstruct(v);
     vec3 normal=normalize(cross(dFdx(centre),dFdy(centre)));
     if(centre.z< -42.)return 1.;
     float spread=clamp(0.32/(-centre.z*unproject[1][1]),texel.y*3.,.085);
     float sum=0.;
     float count=fine?12.:8.;
     for(int i=0;i<12;i++){
       if(float(i)>=count)break;
       float a=2.4*float(i);
       vec2 uv=v+vec2(cos(a)*texel.x/texel.y,sin(a))*spread*(float(i)+.8)/count;
       vec3 diff=reconstruct(uv)-centre;
       float r=max(.0001,length(diff));
       sum+=max(0.,dot(normal,diff)/r-.14)*(1.-smoothstep(.07,.62,r))*smoothstep(.005,.028,r);
     }
     return 1.-clamp(sum*1.41/count,0.,.38)*(1.-smoothstep(19.,42.,-centre.z));
   }
   // Blur distant scenery only. Reject foreground taps so faces and hair
   // don't bleed out into the background at depth discontinuities.
   vec3 portrait(vec3 centre){
     float nearEdge=dialogueFocus+1.;
     float amount=smoothstep(nearEdge,nearEdge+3.,-reconstruct(v).z);
     if(amount<.02)return centre;
     vec3 total=centre;
     float weight=1.;
     for(int i=0;i<10;i++){
       float a=float(i)*2.4;
       vec2 tap=v+texel*vec2(cos(a),sin(a))*sqrt(float(i)+1.)*amount;
       float w=smoothstep(nearEdge,nearEdge+.4,-reconstruct(tap).z);
       total+=textureLod(frame,tap,0.).rgb*w;
       weight+=w;
     }
     return total/weight;
   }
   // Integrate sunlit mist only between the eye and the first visible surface.
   // Sample the existing packed directional shadow map to break up light under trees.
   vec3 mist(vec3 c){
     vec3 path=mat3(toWorld)*reconstruct(v);
     float distanceToSurface=length(path);
     vec3 ray=path/max(.001,distanceToSurface);
     float count=fine?12.:6.;
     float stride=min(distanceToSurface,42.)/count;
     float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
     float optical=0.,lit=0.;
     for(int i=0;i<12;i++){
       if(float(i)>=count)break;
       vec3 p=toWorld[3].xyz+ray*stride*(float(i)+jitter);
       vec2 st=p.xz+vec2(.47,.76)*p.y+windTime*vec2(.19,-.054);
       float density=.4+textureLod(airNoise,st*.00091,0.).r;
       density*=exp(-max(0.,p.y-1.)*.095);
       float light=.54;
       if(shafts){
         vec3 uv=(sunProjection*vec4(p,1.)).xyz;
         float edge=max(abs(uv.x-.5),abs(uv.y-.5));
         float depth=unpackRGBAToDepth(textureLod(sunDepth,uv.xy,0.));
         float visibility=step(uv.z-.0006,depth);
         light=mix(visibility,light,smoothstep(.4,.5,edge));
       }
       optical+=density;
       lit+=density*light;
     }
     float phase=pow(max(0.,dot(ray,sunlight)),6.);
     float scatter=1.-exp(-airDensity*stride*optical);
     vec3 haze=mix(vec3(.68,.82,.91),vec3(1.,.57,.24),warm);
     return mix(c,haze*(.19+lit/max(optical,.001)*(.62+phase*1.55)),scatter);
   }
   void main(){
     vec3 c=texture2D(frame,v).rgb;
     if(dialogueFocus>0.) c=portrait(c);
     if(ao)c*=occlusion();
     if(airDensity>0.)c=mist(c);
     vec3 glow=vec3(0.);
     if(bloom){
       for(int i=0;i<12;i++){
         float a=float(i)*2.4;
         float radius=1.+.125*float(i*i);
         vec2 q=v+texel*vec2(cos(a),sin(a))*radius;
         vec3 src=textureLod(frame,q,0.).rgb;
         glow+=min(src,vec3(3.))*smoothstep(.95,2.2,dot(src,vec3(.26,.66,.08)));
       }
     }
     float y=dot(c,vec3(.2126,.7152,.0722));
     c=mix(vec3(y),c,.925)*mix(vec3(.97,1.,1.039),vec3(1.035,1.008,.956),smoothstep(.065,1.,y));
     gl_FragColor=vec4(c+glow*.009,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,
  })
  view.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat))
  return (quality: number, world = scene, dialogueFocus = 0) => {
    const { aa, ao, bloom, fog } = graphics(quality)
    const volume = fog && world === scene && light.sky.day.value > 0.01
    uniforms.dialogueFocus.value = quality >= 2 && (ao || bloom || volume) ? dialogueFocus : 0
    const direct = aa && !ao && !(bloom && hdr) && !volume
    const samples = aa ? Math.min(2, renderer.capabilities.maxSamples) : 0
    if (target && (target.samples !== samples || direct)) {
      target.dispose()
      target = undefined
      uniforms.frame.value = null
      uniforms.depthMap.value = null
    }
    if (direct) {
      renderer.render(world, camera)
      return
    }
    renderer.getDrawingBufferSize(size)
    if (!target) {
      target = new T.WebGLRenderTarget(size.x, size.y, {
        type: hdr ? T.HalfFloatType : T.UnsignedByteType,
        samples,
        depthTexture: new T.DepthTexture(size.x, size.y, T.UnsignedIntType),
      })
    }
    target.setSize(size.x, size.y)
    uniforms.ao.value = ao
    uniforms.bloom.value = bloom && hdr
    uniforms.fine.value = quality > 2
    uniforms.frame.value = target.texture
    uniforms.depthMap.value = target.depthTexture
    uniforms.texel.value.set(1 / size.x, 1 / size.y)
    renderer.setRenderTarget(target)
    renderer.render(world, camera)
    uniforms.airDensity.value = volume
      ? light.sky.day.value * (0.0021 + 0.003 * light.sky.dusk.value + 0.005 * light.sky.clouds.value)
      : 0
    uniforms.sunDepth.value =
      volume && light.sun.castShadow ? (light.sun.shadow.map?.texture ?? null) : null
    uniforms.shafts.value = !!uniforms.sunDepth.value
    renderer.setRenderTarget(null)
    renderer.render(view, lens)
  }
}
