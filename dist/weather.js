import * as T from './assets/three.module.min.js'

// Wind-advected petals (Spring), maple leaves (Fall), and snowflakes (Winter)
// wrapped around the camera across Everland's 3D mountain valley.
export function weather(scene,mobile,heightAt) {
  const count=mobile?2800:5400, seeds=new Float32Array(count*4)
  let r=202612
  for(let i=0;i<seeds.length;i++)seeds[i]=(r=Math.imul(r,1664525)+1013904223>>>0)/4294967296
  const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
  geo.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4))
  geo.instanceCount=count
  const uniforms={
    age:{value:0},season:{value:0},day:{value:1},
    center:{value:new T.Vector3()},strength:{value:1},floorY:{value:0}
  }
  const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      attribute vec4 seed;
      uniform float age,season,strength,floorY;uniform vec3 center;
      varying vec2 v; varying float alpha; varying float tone;
      void main(){
        v=uv*2.-1.;
        float snow=step(2.5,season);
        float leaf=step(1.5,season)*(1.-snow);
        float a=seed.w*6.283;
        float t=age*(.85+.34*seed.w);
        vec3 box=mix(vec3(46.,24.,46.),vec3(56.,36.,56.),snow);
        float wind=.66+.22*sin(t*.56)+.18*sin(t*.37+a);
        vec3 drift=vec3(t*.63+wind*sin(t*1.3+a),-t*(.78+.6*seed.x+snow*.58)+cos(a+t*2.)*.13,
                         t*.29+sin(t*.94+a)*.85);
        vec3 offset=mod((seed.xyz+.5)*box+drift-center,box)-box*.5;
        vec3 pos=center+offset;
        float distanceToEye=length(offset);
        vec3 edge=abs(offset)/box;
        alpha=(1.-smoothstep(.38,.50,max(max(edge.x,edge.y),edge.z)))*smoothstep(.4,2.1,distanceToEye);
        alpha*=mix(strength,1.,snow)*smoothstep(floorY-1.5,floorY+1.2,pos.y);
        float sz=(.06+seed.z*.066)*(1.+leaf*.86-snow*.36);
        float angle=t*(.84+seed.x)+a;
        vec2 q=v*sz*.5;
        q.x*=mix(.26+.68*abs(cos(t*3.6+a)),1.,snow);
        vec4 mv=modelViewMatrix*vec4(pos,1.);
        mv.xy+=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*q;
        gl_Position=projectionMatrix*mv;
        tone=seed.x;
      }`,
    fragmentShader:`
      uniform float day,season;
      varying vec2 v; varying float alpha,tone;
      void main(){
        vec3 color;
        float a=alpha;
        if(season>2.5){
          color=vec3(.92,.97,1.);
          a*=1.-smoothstep(.22,1.,length(v));
        }else if(season>1.5){
          color=mix(vec3(.86,.11,.02),vec3(1.,.66,.03),tone);
          float lobes=cos(5.*atan(v.y,v.x)+1.5);
          a*=1.-smoothstep(.68,.75,length(v)-lobes*.19);
        }else{
          vec2 p=vec2(v.x*(1.19-.4*v.y),v.y);
          float cleft=.26*max(0.,1.-abs(v.x)*4.)*max(0.,v.y);
          color=mix(vec3(1.,.28,.52),vec3(1.,.88,.95),clamp((v.y+1.)*.46+tone*.3,0.,1.));
          a*=1.-smoothstep(.78,.98,length(p)+cleft);
        }
        if(a<.01)discard;
        gl_FragColor=vec4(color*mix(.36,1.08,day),a*.94);
        #include <colorspace_fragment>
      }`
  })
  const field=new T.Mesh(geo,mat);field.frustumCulled=false;field.renderOrder=6
  field.name='계곡 바람에 흩날리는 꽃잎·단풍·눈';scene.add(field)
  return {field,update(t,camera,season,night,quality,enabled){
    field.visible=enabled&&season!==1
    if(!field.visible)return
    const {x,y,z}=camera.position
    const groundY=heightAt?heightAt(x,z):0
    uniforms.center.value.copy(camera.position)
    uniforms.floorY.value=groundY
    uniforms.age.value=t;uniforms.season.value=season;uniforms.day.value=1-night
    const agl=Math.max(0,y-groundY)
    const high=T.MathUtils.smoothstep(agl,18,68)
    const inPark=1-T.MathUtils.smoothstep(Math.hypot(x*.7,z),480,780)
    uniforms.strength.value=.34+.66*inPark*(1-high)
    const amount=season===3?1:(.58-.42*high)*(.62+.38*inPark)
    geo.instanceCount=Math.round(count*amount*[.42,.74,1,1][quality])
  }}
}

export const fallenGLSL=`
float seed2(vec2 v){
 vec3 p=fract(vec3(v.xyx)*vec3(.1031,.1071,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
vec3 fallen(vec3 base,vec2 coords,float season,float density){
 float fade=1.-smoothstep(.014,.096,max(fwidth(coords.x),fwidth(coords.y)));
 if(fade<.001||season==1.||season>2.5)return base;
 vec2 cell=coords*(season==0.?5.:3.);
 vec2 i=floor(cell);
 float r=seed2(i);
 vec2 f=fract(cell)-.5+(vec2(r,seed2(i+17.))-.5)*.55;
 float a=r*6.28;
 vec2 p=mat2(cos(a),sin(a),-sin(a),cos(a))*f;
 float radius=length(p*vec2(1.38,1.));
 float distanceToEdge=radius;
 if(season>1.5)distanceToEdge+=.042*cos(atan(p.y,p.x)*5.);
 float pattern=(1.-smoothstep(.13,.19,distanceToEdge))*step(1.-density,seed2(i+311.));
 vec3 color=season==0.?mix(vec3(1.,.24,.43),vec3(1.,.87,.92),r):mix(vec3(.68,.08,.015),vec3(1.,.59,.02),r);
 return mix(base,color,fade*pattern);
}`
