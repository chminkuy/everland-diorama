import * as T from './assets/three.module.min.js'
import { fallenGLSL } from './weather.js'

const C=x=>new T.Color(x)
const noise=`
float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*.1031);
 q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}`

export function environment(scene,renderer,map,mobile){
  const fog=scene.fog=new T.Fog(0xcce3f3,820,3500)
  scene.background=fog.color
  const skyMat=new T.ShaderMaterial({
    uniforms:{horizon:{value:fog.color},zenith:{value:C('#68b8f3')},cloud:{value:C('#ffffff')},night:{value:0},sunDir:{value:new T.Vector3()}},
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 eye;
    void main(){eye=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:noise+`
    varying vec3 eye;uniform vec3 horizon,zenith,cloud,sunDir;uniform float night;
    void main(){
      vec3 dir=normalize(eye);float h=dir.y;
      vec3 col=mix(horizon,zenith,smoothstep(-.075,.17,h));
      float facing=max(0.,dot(normalize(sunDir),dir));
      col+=vec3(1.,.64,.28)*(pow(facing,18.)*.28+pow(facing,320.)*.51+pow(facing,5000.))*(1.-night);
      if(h>0.){
        vec2 p=dir.xz/(h+.016)*1.62;
        float field=noise(p)*.56+.28*noise(p*2.8)+.12*noise(p*8.)+.04*noise(p*23.);
        col=mix(col,cloud,smoothstep(.56,.74,field)*smoothstep(.005,.095,h)*.65);
        float star=hash(floor(dir.xz*280./(h+.7)));col+=step(.9991,star)*night*.68;
      }
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`
  })
  const sky=new T.Mesh(new T.SphereGeometry(8400,36,22),skyMat)
  sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky)

  // Distant Pogok & Yongin mountain ridges surrounding the Everland valley bowl.
  const mountains=[]
  for(let j=0;j<3;j++){
    const vec=[],idx=[]
    for(let i=0;i<=720;i++){
      const a=i*Math.PI/360,d=3600+1150*j
      const peak=235+j*115+Math.sin(6*a+j*4)*105+Math.sin(a*13+j*7)*74+Math.sin(a*31)*34+Math.sin(a*71+3*j)*14
      vec.push(d*Math.cos(a),-240,d*Math.sin(a),d*Math.cos(a),peak,d*Math.sin(a))
      if(i)idx.push(2*i-2,2*i-1,2*i,2*i+1,2*i,2*i-1)
    }
    const ridge=new T.BufferGeometry()
    ridge.setAttribute('position',new T.Float32BufferAttribute(vec,3));ridge.setIndex(idx)
    const mat=new T.MeshBasicMaterial({side:T.DoubleSide,fog:false})
    mat.onBeforeCompile=s=>{
      s.uniforms.mist={value:fog.color}
      s.vertexShader='varying float height;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nheight=position.y;')
      s.fragmentShader='varying float height;uniform vec3 mist;\n'+s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=mix(mist,outgoingLight,smoothstep(-30.,410.,height));\n#include <opaque_fragment>')
    }
    const m=new T.Mesh(ridge,mat)
    scene.add(m);mountains.push(m)
  }

  const sun=new T.DirectionalLight(0xfff6e3,2.15)
  const hemi=new T.HemisphereLight(0xeff7ff,0xffe8dd,1.88)
  scene.add(sun,hemi,sun.target)
  sun.castShadow=true
  sun.shadow.mapSize.setScalar(mobile?1024:2048)
  Object.assign(sun.shadow.camera,{near:10,far:4100,left:-960,right:960,top:960,bottom:-960})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias=-.00018;sun.shadow.normalBias=.65;sun.shadow.radius=1.25
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false

  // Multi-elevation water shader for park ponds, Thunder Falls basin, Amazon rapids & Lost Valley river.
  const waterMat=new T.ShaderMaterial({
    uniforms:{
      season:{value:0},time:{value:0},aqua:{value:C('#2ba9bf')},zenith:{value:skyMat.uniforms.zenith.value},
      horizon:{value:fog.color},light:{value:1},night:{value:0},sun:{value:skyMat.uniforms.sunDir.value}
    },
    vertexShader:`attribute float flow; varying float vFlow; varying vec3 loc;
    void main(){vFlow=flow;loc=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:noise+fallenGLSL+`
    uniform float season,time,light,night;uniform vec3 sun,aqua,horizon,zenith;
    varying vec3 loc;varying float vFlow;
    void main(){
      vec3 dir=normalize(cameraPosition-loc);
      float speed=mix(.22,.88,clamp(vFlow,0.,1.));
      vec2 p=loc.xz*vec2(.16,.38);
      float rip=noise(p+vec2(time*speed,time*speed*1.18))-.5;
      float shortwave=noise(p*2.3-vec2(time*speed*1.6,time*speed*.9))-.5;
      vec3 nrm=normalize(vec3(rip*.24,1.,shortwave*.32));
      vec3 reflDir=reflect(-dir,nrm);
      vec3 skyRefl=mix(horizon,zenith,smoothstep(-.05,.45,reflDir.y));
      skyRefl+=vec3(1.,.72,.38)*night*.14*(.5+.5*sin(loc.x*.12+loc.z*.09));
      float fresnel=pow(1.-max(0.,dir.y),3.);
      float depth=noise(loc.xz*.025)*.18+noise(p*.12)*.11;
      vec3 base=mix(aqua,vec3(.24,.76,.82),clamp(vFlow*.55,0.,1.))*(.72+depth+rip*.13);
      // Whitewater foam in Amazon Express & Thunder Falls rapids (vFlow > 0.5)
      float foam=smoothstep(.24,.46,rip+shortwave*.7)*clamp(vFlow,0.,1.);
      vec3 surface=mix(base,skyRefl,.34+.48*fresnel);
      surface=mix(surface,vec3(.92,.98,1.)*mix(.35,1.,light),foam*.62);
      vec3 floated=fallen(surface,loc.xz+vec2(rip*.05+sin(time*.2)*.15,shortwave*.05),season,.14*(1.-clamp(vFlow,0.,1.)));
      surface=mix(surface,floated,light*.84+.16);
      float shine=pow(max(dot(reflDir,normalize(sun)),0.),90.);
      surface+=light*(shine*.56+smoothstep(.38,.49,shortwave)*.09);
      surface=mix(surface,horizon,smoothstep(1550.,3700.,distance(cameraPosition,loc)));
      gl_FragColor=vec4(surface,1.);
      #include <colorspace_fragment>
    }`
  })

  function addWaterPolygon(pts,y,flowAmount=0){
    if(pts.length<3)return null
    const shape=new T.Shape(pts.map(([x,z])=>new T.Vector2(x,-z)))
    const geo=new T.ShapeGeometry(shape)
    geo.rotateX(-Math.PI/2)
    const count=geo.attributes.position.count
    const flows=new Float32Array(count).fill(flowAmount)
    geo.setAttribute('flow',new T.BufferAttribute(flows,1))
    const m=new T.Mesh(geo,waterMat)
    m.position.y=y
    m.receiveShadow=true
    scene.add(m)
    return m
  }

  for(const w of map.waters){
    addWaterPolygon(w.pts,w.y,w.kind===1?.85:w.kind===2?.35:0)
  }
  // Four Seasons Garden central fountain basin & Thunder Falls splash pool
  addWaterPolygon([[-316,104],[-288,104],[-288,129],[-316,129]],1.72,.25)
  addWaterPolygon([[-482,-196],[-444,-196],[-444,-168],[-482,-168]],28.18,.75)

  function setTime(hours){
    const a=(hours-6)/12*Math.PI
    const altitude=Math.sin(a),dawn=T.MathUtils.smoothstep(altitude,-.19,.32)
    const dusk=Math.exp(-Math.pow((altitude-.07)*4.75,2))
    const night=1-T.MathUtils.smoothstep(altitude,-.21,.10)
    sun.position.set(Math.cos(a),Math.max(.105,altitude),.5+.14*altitude).normalize().multiplyScalar(1820)
    skyMat.uniforms.sunDir.value.copy(sun.position)
    sun.intensity=(.15+2.36*T.MathUtils.smoothstep(altitude,-.06,.67))*(1-.42*dusk)
    sun.color.copy(C('#c5daff')).lerp(C('#fff5df'),dawn).lerp(C('#ff8850'),dusk)
    hemi.color.copy(C('#9cbbff')).lerp(C('#ecf6ff'),dawn).lerp(C('#ffcfac'),dusk*.67)
    hemi.groundColor.copy(C('#9d8ec4')).lerp(C('#efe3d3'),dawn)
    hemi.intensity=.41+1.22*dawn
    fog.color.copy(C('#17294f')).lerp(C('#cee7f7'),dawn).lerp(C('#ffad7c'),dusk*.93)
    skyMat.uniforms.zenith.value.copy(C('#061130')).lerp(C('#65b7ee'),dawn).lerp(C('#a87aa6'),dusk)
    skyMat.uniforms.cloud.value.copy(C('#25345d')).lerp(C('#ffffff'),dawn).lerp(C('#ffd2ac'),dusk)
    skyMat.uniforms.night.value=night
    mountains.forEach((m,i)=>m.material.color.copy(fog.color).lerp(C('#4b8278').multiplyScalar(.06+.94*dawn),.45-.11*i))
    waterMat.uniforms.aqua.value.copy(C('#144673')).lerp(C('#1da4bd'),dawn).lerp(C('#ad7890'),dusk*.74)
    waterMat.uniforms.light.value=dawn
    waterMat.uniforms.night.value=night
    renderer.shadowMap.needsUpdate=true
    return {night,dusk}
  }

  const cubeRT=new T.WebGLCubeRenderTarget(mobile?64:128)
  const probe=new T.CubeCamera(1,12000,cubeRT)
  probe.position.set(-140,105,20)
  scene.environmentIntensity=.58
  let probeKey='',probeAt=-1,lastShadowSize=960
  function capture(t,h,season,hide){
    const key=[Math.round(h*1.3),season].join('/')
    if(key===probeKey||probeAt>0&&t-probeAt<1.6)return
    probeKey=key;probeAt=t
    const visible=hide.map(m=>m.visible)
    hide.forEach(m=>m.visible=false)
    sky.position.copy(probe.position)
    const shadow=renderer.shadowMap.needsUpdate
    renderer.shadowMap.needsUpdate=false
    scene.environment=null
    probe.update(renderer,scene)
    scene.environment=cubeRT.texture
    renderer.shadowMap.needsUpdate=shadow
    hide.forEach((m,i)=>m.visible=visible[i])
  }

  let quality=-1,shadowAt=-1
  const localCenter=new T.Vector3()
  function configure(q,focus,distance,t){
    if(q!==quality){
      quality=q
      sun.shadow.mapSize.setScalar([768,mobile?1024:1536,2048,mobile?2048:3072][q])
      if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}
      renderer.shadowMap.needsUpdate=true
    }
    const size=distance<105?92:distance<380?350:960
    if(size!==lastShadowSize||size<960&&focus.distanceTo(localCenter)>size*.24){
      localCenter.copy(size===960?new T.Vector3(-80,18,0):focus)
      Object.assign(sun.shadow.camera,{left:-size,right:size,top:size,bottom:-size})
      sun.shadow.camera.updateProjectionMatrix()
      sun.shadow.normalBias=size*.00052
      sun.shadow.bias=-.000014-size*.0000001
      lastShadowSize=size;renderer.shadowMap.needsUpdate=true
    }
    if(size<960&&t-shadowAt>[.25,.14,.075,.052][q]){
      renderer.shadowMap.needsUpdate=true;shadowAt=t
    }
    sun.target.position.copy(localCenter)
    sun.position.copy(skyMat.uniforms.sunDir.value).add(localCenter)
  }

  return {
    setTime,configure,capture,addWaterPolygon,waterMat,
    season:s=>{waterMat.uniforms.season.value=s},
    prepare(camera,t,distance){
      sky.position.copy(camera.position)
      fog.near=distance*.78+170;fog.far=distance+3400
      waterMat.uniforms.time.value=t
    }
  }
}
