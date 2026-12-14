import * as T from './assets/three.module.min.js'

// Articulated park guests strolling, taking photos, carrying balloons, and resting
// along Everland's 3D valley walkways, plus warm glowing park lanterns at night.
export function walkers(scene,loop,heightAt,mobile){
  const {sin,cos,atan2,hypot,PI,min,max}=Math
  let seed=31415
  const random=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const pick=colors=>colors[Math.floor(random()*colors.length)]
  const coat=[0xe85d68,0x2b8496,0xf2bc46,0x3c68a6,0xf4efe1,0x749c5f,0xc97fb6,0xeb884b,0x536399,0x8ec7d4]
  const pants=[0x36465b,0x5f6566,0x3e6393,0x694755,0x374558,0x623f2f,0x212d43]
  const dark=0x24202a,ivory=0xfff8eb
  const mat=new T.MeshLambertMaterial()
  const shade=new T.MeshBasicMaterial({color:0x271f36,transparent:true,opacity:.22,depthWrite:false})
  const items=new T.Group()
  items.name='에버랜드 관람객'
  scene.add(items)
  const budget=mobile?160:230
  function instances(geo,count,material=mat){
    const mesh=new T.InstancedMesh(geo,material,count*budget)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.count=0;mesh.frustumCulled=false
    mesh.castShadow=mesh.receiveShadow=material===mat
    items.add(mesh)
    return mesh
  }
  const box=instances(new T.BoxGeometry(),11)
  const tube=instances(new T.CylinderGeometry(.89,1,1,8),16)
  const ball=instances(new T.IcosahedronGeometry(1,1),10)
  const small=instances(new T.IcosahedronGeometry(1,0),18)
  const contact=instances(new T.CircleGeometry(1,12).rotateX(-PI/2),2,shade)
  const step=new T.Object3D(),frame=new T.Matrix4(),color=new T.Color(),size=new T.Vector3()

  function part(mesh,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    const i=mesh.count
    if(i>=mesh.instanceMatrix.count)return
    step.position.set(x,y,z);step.scale.set(w,h,d);step.rotation.set(rx,ry,rz)
    step.updateMatrix()
    mesh.setMatrixAt(i,step.matrix.premultiply(frame))
    if(c!=null)mesh.setColorAt(i,color.setHex(c))
    mesh.count++
  }
  function limb(c,x,y,z,a,b,d,width){
    const dy=b-y,dz=d-z,dx=a-x,len=hypot(dy,dz)
    part(tube,c,(a+x)/2,(b+y)/2,(d+z)/2,width,hypot(len,dx)+.027,width,atan2(dz,dy),0,-atan2(dx,len))
  }

  const distance=loop.getLength(),people=[]
  function person(at,lateral,speed,mode,child=false,priority=false,companion=0){
    const height=child?.65+.14*random():.93+.13*random()
    const offset=(at%1+1)%1
    people.push({
      at:offset,lateral,speed,mode,height,child,priority,companion,
      skin:pick([0xf1b28a,0xf4c7a2,0xe7ae8b,0xfbcfaa,0xd69976]),
      hair:pick([0x3b2c28,0x282229,0x55423c,0x241e22,0x583629,0x3e3034]),
      top:pick(coat),accent:pick(coat),trouser:pick(pants),
      long:random()<.39,hat:random()<.32,bag:random()<.46,
      ears:random()<.28,balloon:child&&random()<.45,
      phase:random()*PI*2,shoe:random()>.38?ivory:dark,late:random()
    })
  }

  for(let i=8;i<720;i+=24){
    if(random()<.45)continue
    const u=(i+.5)/720, pair=random()<.6
    person(u,2.4,0,'sit',false,false,pair?-.42:0)
    if(pair)person(u,2.4,0,'sit',false,false,.42)
  }
  for(let i=20;i<720;i+=55)person((i+.5)/720,-2.1,0,'photo',false,i===360)
  for(const sign of [-1,1]){
    for(let i=0;i<68;i++){
      const u=(i+(random()-.5)*.4)/68
      const companions=random()<.58
      person(u,sign*(companions?.75:.98),sign*1.22,'walk')
      if(companions){
        const family=random()<.55
        person(u+sign*.6/distance,sign*1.32,sign*1.22,'walk',family)
        if(family&&random()<.65)person(u-sign*1.25/distance,sign*1.02,sign*1.22,'walk')
      }
    }
  }

  const p=new T.Vector3(),q=new T.Vector3()
  function pose(a,seconds,near,mid,season){
    const {skin,hair,top,accent,trouser,child,height,mode,phase}=a
    const seated=mode==='sit',photo=mode==='photo',move=!!a.speed,winter=season===3
    const t=phase+seconds*5.9/(child?.77:1)
    const stride=move?sin(t):0
    const hips=seated?.46/height+.083:.837-.036*stride*stride
    const slope=seated?.049:.015
    const y=hips+.478,z=.49*slope
    const girth=winter?.229:.206
    const face=y+.247
    part(contact,null,0,.012,seated?.27:0,.295,1,.44)
    part(tube,top,0,hips+.218,z*.5,girth,winter?.64:.54,girth*.73,slope)
    part(mid?ball:small,top,0,y-.071,z,girth,.134,.137)
    const head=child?1.15:1
    part(mid?ball:small,skin,0,face,z+.023,.148*head,.18*head,.155*head)
    part(mid?ball:small,hair,0,face+.072,z-.008,.156*head,.139*head,.164*head)
    // Cute theme-park panda/bear headband ears!
    if(mid&&a.ears&&!winter){
      for(const s of [-1,1])part(small,0x222228,s*.13*head,face+.19*head,z,.055,.055,.04)
    }else if(mid&&(a.hat||winter)){
      part(ball,accent,0,face+.127,z,.172,.123,.181)
    }
    if(a.balloon&&mid){
      const sway=.09*sin(seconds*2.1+phase)
      part(box,ivory,.34,y+.45,0,.016,1.15,.016,0,0,-sway)
      part(ball,a.accent,.34+sway,y+1.12,0,.22,.27,.22)
    }
    for(const s of [-1,1]){
      const swing=s*stride,footZ=seated?.41:.29*swing
      const rise=move?max(0,s*cos(t))*.11:0
      const footY=seated?.07:.064+rise,dx=.099*s
      const drop=hips-footY
      const bend=Math.sqrt(max(.0002,.411*.411-(drop*drop+footZ*footZ)*.25))
      const kneeY=seated?hips-.021:(hips+footY)*.5+bend*footZ/.80
      const kneeZ=seated?.374:footZ*.5+bend*drop/.80
      if(mid||seated){
        limb(trouser,dx,hips,0,dx,kneeY,kneeZ,.089)
        limb(trouser,dx,kneeY,kneeZ,dx,footY,footZ,.069)
        part(small,a.shoe,dx,footY,footZ+.062,.085,.064,.155)
      }else limb(trouser,dx,hips,0,dx,footY,footZ,.084)
      const shoulderX=s*(girth-.02)
      const handX=s*(photo?.078:seated?.121:.221)
      const handY=photo?face-.013:seated?hips+.078:y-.46
      const handZ=photo?.403:seated?.29:z+.04-.11*swing
      limb(top,shoulderX,y-.048,z,handX,handY,handZ,winter?.072:.062)
    }
    if(photo&&near){
      part(box,dark,0,face,.41,.12,.22,.023)
      part(box,0x97cde5,0,face,.398,.1,.19,.01)
    }
  }

  return function update(seconds,camera,dist,hour=14,quality=1,season=0){
    if(dist>2200){items.visible=false;return}
    items.visible=true
    const eye=camera.position,range=[780,1500,1920,2400][quality]
    const morningRamp=.10+.90*T.MathUtils.smoothstep(hour,8.4,10.1)
    const closingQuiet=1-.88*T.MathUtils.smoothstep(hour,21.45,22.25)
    const daylight=hour<6?.08:morningRamp*closingQuiet
    for(const mesh of items.children)mesh.count=0
    for(const person of people){
      if(!person.priority&&person.late>daylight)continue
      const u=T.MathUtils.euclideanModulo(person.at+seconds*person.speed/distance,1)
      loop.getPointAt(u,p)
      const d=p.distanceTo(eye)
      if(d>range)continue
      loop.getTangentAt(u,q)
      const angle=person.speed?atan2(q.x,q.z)+(person.speed<0?PI:0):atan2(q.z,-q.x)
      const wx=p.x-q.z*person.lateral+q.x*person.companion
      const wz=p.z+q.x*person.lateral+q.z*person.companion
      const wy=heightAt(wx,wz)+.04
      const scale=person.height*min(1,max(.001,(range-d)*.13))
      frame.makeRotationY(angle).scale(size.setScalar(scale)).setPosition(wx,wy,wz)
      if(d>165+quality*30){
        const h=person.mode==='sit'?.59:1
        part(box,person.trouser,0,.4*h,0,.38,.8*h,.29)
        part(box,person.top,0,1.1*h,0,.54,.69*h,.39)
        part(box,person.hair,0,1.534*h,0,.34,.35,.33)
      }else pose(person,seconds,d<26+quality*14,d<58+quality*30,season)
    }
    for(const mesh of items.children){
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      for(const a of [mesh.instanceMatrix,mesh.instanceColor]){
        if(!a)continue
        a.clearUpdateRanges();a.addUpdateRange(0,a.itemSize*mesh.count);a.needsUpdate=true
      }
    }
  }
}

export function parkLights(scene,map,heightAt){
  const pts=[]
  for(const [w,,p] of map.paths){
    if(w<5)continue
    for(let i=1;i<p.length;i++){
      const [x,z]=p[i-1],[a,b]=p[i]
      const l=Math.hypot(a-x,b-z)
      if(l<1)continue
      const u=(a-x)/l,v=(b-z)/l
      for(let s=7;s<l;s+=22){
        const px=x+u*s-v*(w*.5+.35),pz=z+v*s+u*(w*.5+.35)
        pts.push(new T.Vector3(px,heightAt(px,pz)+4.6,pz))
      }
    }
  }
  // Extra warm fairy-light perimeter around Four Seasons Garden & Global Fair
  for(let x=-368;x<=-220;x+=11){
    pts.push(new T.Vector3(x,heightAt(x,68)+3.8,68))
    pts.push(new T.Vector3(x,heightAt(x,166)+3.8,166))
  }
  const glow=new T.PointsMaterial({size:11,transparent:true,depthWrite:false,opacity:0,color:0xffcf86,blending:T.AdditiveBlending})
  glow.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <logdepthbuf_vertex>','gl_PointSize=min(gl_PointSize,44.);\n#include <logdepthbuf_vertex>')
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
       float r=distance(gl_PointCoord,vec2(.5));
       diffuseColor.a*=pow(max(0.,1.-r*2.),2.5)+.54*(1.-smoothstep(.04,.18,r));
       #include <opaque_fragment>
    `)
  }
  const flecks=new T.Points(new T.BufferGeometry().setFromPoints(pts),glow)
  scene.add(flecks)
  return n=>{flecks.visible=n>.01;glow.opacity=n*.78}
}
