import * as T from './assets/three.module.min.js'

// Depth-aware composite: downsamples bright night bulbs & fireworks for glow,
// adds subtle miniature contact AO, and applies optional tilt-shift blur.
export function optics(renderer){
  const hdr=renderer.extensions.has('EXT_color_buffer_float')
  let target,halo,current=''
  const quad=new T.Mesh(new T.PlaneGeometry(2,2))
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const vertexShader='varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}'
  const uniforms={
    frame:{value:null},depthMap:{value:null},glow:{value:null},pixel:{value:new T.Vector2()},
    lens:{value:0},amount:{value:0},range:{value:new T.Vector2()},ao:{value:1}
  }
  const bright=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:`
    varying vec2 at;uniform sampler2D frame;uniform vec2 pixel;
    void main(){
      vec3 hot=vec3(0.);
      for(int i=0;i<9;i++){
        vec2 shift=vec2(float(i%3)-1.,float(i/3)-1.);
        vec3 c=texture2D(frame,at+shift*pixel*1.4).rgb;
        hot+=max(c-.33,vec3(0.));
      }
      gl_FragColor=vec4(hot/9.,1.);
    }`,depthWrite:false,depthTest:false})
  const mix=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:`
    varying vec2 at;uniform sampler2D frame,glow,depthMap;
    uniform vec2 pixel,range;uniform float amount,lens,ao;
    float eyeDepth(vec2 p){
      float z=texture2D(depthMap,p).x;
      return range.x*range.y/(range.y-z*(range.y-range.x));
    }
    void main(){
      vec3 c=texture2D(frame,at).rgb;
      float blur=lens*smoothstep(.18,.54,abs(at.y-.47));
      float depth=eyeDepth(at),shade=0.;
      vec2 shift=vec2(.87,.5);
      vec3 halo=vec3(0.);
      vec3 dof=vec3(0.);
      for(int i=0;i<12;i++){
        shift=mat2(-.7374,.6755,-.6755,-.7374)*shift;
        float radius=sqrt((float(i)+.4)/12.);
        vec2 d=pixel*shift*radius;
        if(amount>.001)halo+=texture2D(glow,at+d*14.5).rgb;
        if(blur>.001)dof+=texture2D(frame,at+d*blur*7.4).rgb;
        if(ao>.001&&i<8){
          float diff=(depth-eyeDepth(at+d*10.))/depth;
          shade+=smoothstep(.002,.013,diff)*(1.-smoothstep(.036,.15,diff));
        }
      }
      if(blur>.001)c=mix(c,dof/12.,min(1.,blur*2.3));
      c*=1.-ao*shade*.042*(1.-smoothstep(1100.,2300.,depth));
      c+=halo*amount*.075;
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,depthWrite:false,depthTest:false})
  const dims=new T.Vector2()
  function draw(scene,camera,q,night,tilt,distance){
    const lens=tilt?T.MathUtils.smoothstep(distance,240,860):0
    if(q===0&&!lens&&night<.04){
      renderer.render(scene,camera);return
    }
    const {x:w,y:h}=renderer.getDrawingBufferSize(dims)
    const key=[w,h,q].join(':')
    if(key!==current){
      target?.dispose();halo?.dispose()
      target=new T.WebGLRenderTarget(w,h,{type:hdr&&q>=2?T.HalfFloatType:T.UnsignedByteType,
        samples:q>=2?Math.min(renderer.capabilities.maxSamples,4):0,depthTexture:new T.DepthTexture(w,h)})
      halo=new T.WebGLRenderTarget(Math.ceil(w/4),Math.ceil(h/4),{depthBuffer:false})
      uniforms.frame.value=target.texture;uniforms.depthMap.value=target.depthTexture
      uniforms.glow.value=halo.texture;uniforms.pixel.value.set(1/w,1/h)
      current=key
    }
    uniforms.range.value.set(camera.near,camera.far)
    uniforms.lens.value=lens;uniforms.amount.value=night
    uniforms.ao.value=q===0?0:.95
    renderer.setRenderTarget(target);renderer.render(scene,camera)
    if(night>.001){
      quad.material=bright;renderer.setRenderTarget(halo);renderer.render(quad,ortho)
    }
    quad.material=mix;renderer.setRenderTarget(null);renderer.render(quad,ortho)
  }
  return draw
}
