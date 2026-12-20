import * as T from 'three'

// Ultra only. One linear HDR pass keeps bloom selective, preserves sharp
// edges and leaves all DOM interface colours untouched.
export function presentation(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera) {
  const size = new T.Vector2()
  let target: T.WebGLRenderTarget | undefined
  const supported = renderer.extensions.has('EXT_color_buffer_float')
  const view = new T.Scene(),
    lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const uniforms = { frame: { value: null as T.Texture | null }, texel: { value: new T.Vector2() } }
  const mat = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms,
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
   uniform sampler2D frame;
   uniform vec2 texel;
   varying vec2 v;
   vec3 glare(vec2 uv){
     vec3 col=texture2D(frame,uv).rgb;
     return min(vec3(3.),max(vec3(0.),col-1.1));
   }
   void main(){
     vec3 c=texture2D(frame,v).rgb;
     vec3 glow=vec3(0.);
     for(int i=0;i<12;i++){
       float a=float(i)*2.4;
       glow+=glare(v+texel*vec2(cos(a),sin(a))*(1.+float(i)*.75));
     }
     float y=dot(c,vec3(.2126,.7152,.0722));
     c=mix(vec3(y),c,.955)*mix(vec3(.98,1.,1.035),vec3(1.025,1.01,.974),smoothstep(.08,1.,y));
     gl_FragColor=vec4(c+glow*.011,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,
  })
  view.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat))
  return (quality: number) => {
    if (quality <= 2 || !supported) {
      if (target) {
        target.dispose()
        target = undefined
        uniforms.frame.value = null
      }
      renderer.render(scene, camera)
      return
    }
    renderer.getDrawingBufferSize(size)
    target ??= new T.WebGLRenderTarget(size.x, size.y, { type: T.HalfFloatType, samples: 2 })
    target.setSize(size.x, size.y)
    uniforms.texel.value.set(1 / size.x, 1 / size.y)
    uniforms.frame.value = target.texture
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    renderer.render(view, lens)
  }
}
