import * as T from './assets/three.module.min.js'
export const tau=2*Math.PI
export function rng(seed){
  return ()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
}

// Fixed decoration is instanced by shape and material in each habitat room.
export function studio(root){
  const object=new T.Object3D(),batches=new Map()
  const geo={
    twig:new T.CylinderGeometry(.75,1,1,6,1,true),
    bud:new T.IcosahedronGeometry(1,0),
    box:new T.BoxGeometry(),
    round:new T.SphereGeometry(1,14,10),
    rod:new T.CylinderGeometry(1,1,1,14),
    rock:new T.DodecahedronGeometry(1,0),
    cone:new T.CylinderGeometry(.35,1,1,9)
  }
  const wall=new T.MeshLambertMaterial(),lamp=new T.MeshBasicMaterial()
  const glass=new T.MeshBasicMaterial({transparent:true,opacity:.11,depthWrite:false})
  const materials={wall,lamp,glass}
  const up=new T.Vector3(0,1,0),d=new T.Vector3()
  function put(kind,col,x,y,z,w,h,l,a=0,mat='wall'){
    const key=kind+mat
    let batch=batches.get(key)
    if(!batch)batches.set(key,batch={kind,mat,items:[]})
    object.position.set(x,y,z);object.scale.set(w,h,l)
    if(a&&a.isQuaternion)object.quaternion.copy(a)
    else if(Array.isArray(a))object.rotation.set(...a)
    else object.rotation.set(0,a||0,0)
    object.updateMatrix()
    batch.items.push([object.matrix.clone(),col])
  }
  function box(...args){put('box',...args)}
  function ball(c,x,y,z,w,h=w,l=w,a=0,m){put('round',c,x,y,z,w,h,l,a,m)}
  function rock(c,x,y,z,w,h=w,l=w,a=0,m){put('rock',c,x,y,z,w,h,l,a,m)}
  function rod(c,x,y,z,r,h,m){put('rod',c,x,y,z,r,h,r,0,m)}
  const quat=new T.Quaternion()
  function beam(c,p,q,r,m,shape='rod'){
    d.set(q[0]-p[0],q[1]-p[1],q[2]-p[2])
    const h=d.length()
    if(h<.001)return
    quat.setFromUnitVectors(up,d.normalize())
    put(shape,c,(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2,r,h,r,quat,m)
  }
  function bamboo(x,z,h=5.5,base=0,col=0x5da644){
    const segs=Math.max(3,Math.round(h/.95))
    for(let i=0;i<segs;i++){
      const y0=base+i*(h/segs),y1=y0+h/segs-.03
      rod(col,x,(y0+y1)/2,z,.075,y1-y0)
      rod(0x88c968,x,y1+.015,z,.088,.03)
      if(i>=2&&i%2===0){
        const a=i*2.1
        put('bud',0x6ec252,x+Math.cos(a)*.38,y1,z+Math.sin(a)*.38,.42,.12,.18,a)
      }
    }
  }
  function person(x,z,a,shirt,height=1,photo=false,base=0){
    const skin=0xe6b08c,hair=0x352632,slacks=0x23354a
    function p(u,y,v){
      return [x+height*(u*Math.cos(a)+v*Math.sin(a)),base+y*height,z+height*(-u*Math.sin(a)+v*Math.cos(a))]
    }
    ball(0x182431,...p(0,.014,0),.32*height,.012,.22*height,a)
    ball(shirt,...p(0,1.067,0),.238*height,.41*height,.159*height,a)
    rod(shirt,...p(0,1.012,0),.193*height,.453*height)
    ball(skin,...p(0,1.554,0),.145*height,.182*height,.15*height,a)
    ball(hair,...p(0,1.64,-.039),.166*height,.131*height,.164*height,a)
    // Cute panda headband ears on some guests!
    if(photo){
      for(const s of [-1,1])ball(0x1e2026,...p(s*.12,1.76,-.02),.052*height,.052*height,.035*height,a)
    }
    for(const i of [-1,1]){
      const u=i*.119
      beam(slacks,p(u,.12,i*.057),p(u*.89,.88,0),.097*height)
      ball(0xc6c9c8,...p(u,.075,.054+i*.057),.099*height,.074*height,.151*height,a)
      const elbow=p(i*.281,photo?1.16:1.024,photo?.24:.04)
      const palm=p(i*(photo?.071:.237),photo?1.489:.807,photo?.411:.128)
      beam(shirt,p(i*.175,1.307,0),elbow,.079*height)
      beam(shirt,elbow,palm,.066*height)
      ball(skin,...palm,.069*height)
    }
    if(photo){
      box(0x171f2e,...p(0,1.54,.416),.118*height,.23*height,.03*height,a)
      box(0x81cef7,...p(0,1.54,.397),.091*height,.187*height,.014*height,a,'lamp')
    }
  }
  function finish(){
    const color=new T.Color()
    for(const {kind,mat,items} of batches.values()){
      const mesh=new T.InstancedMesh(geo[kind],materials[mat],items.length)
      items.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.set(c))})
      root.add(mesh)
    }
    batches.clear()
  }
  return {box,ball,rock,rod,beam,bamboo,person,put,finish}
}

export function sign(root,title,subtitle,width,x,y,z,angle=0,bg='#163828',ink='#faffff',subInk='#a8ebb8'){
  const page=document.createElement('canvas');page.width=1024;page.height=288
  const ctx=page.getContext('2d')
  ctx.fillStyle=bg;ctx.fillRect(0,0,1024,288)
  ctx.strokeStyle=subInk;ctx.lineWidth=8;ctx.strokeRect(18,18,988,252)
  ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='700 106px EverlandDiorama,"Apple SD Gothic Neo",sans-serif'
  ctx.fillText(title,512,subtitle?108:144,930)
  if(subtitle){
    ctx.font='600 43px EverlandDiorama,"Apple SD Gothic Neo",sans-serif'
    ctx.fillStyle=subInk;ctx.fillText(subtitle,512,210,920)
  }
  const map=new T.CanvasTexture(page);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const plane=new T.Mesh(new T.PlaneGeometry(width,width*288/1024),new T.MeshBasicMaterial({map}))
  plane.position.set(x,y,z);plane.rotation.y=angle;root.add(plane)
  return {plane,map,ctx}
}

export function tiles(col,side=1.2){
  const mat=new T.MeshStandardMaterial({color:col,roughness:.52,metalness:.06,side:T.DoubleSide})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.tilePitch={value:side}
    shader.vertexShader='varying vec3 floorPt;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n floorPt=(modelMatrix*vec4(position,1.)).xyz;')
    shader.fragmentShader='varying vec3 floorPt;uniform float tilePitch;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 unit=floorPt.xz/tilePitch;
      float fade=1.-smoothstep(.02,.27,length(fwidth(unit)));
      vec2 uv=fract(unit);
      vec2 s=abs(uv-.5);
      float seam=smoothstep(.486,.499,max(s.x,s.y));
      float detail=fract(sin(dot(floor(unit),vec2(39.334,51.897)))*317.74);
      diffuseColor.rgb*=1.-fade*(seam*.42+detail*.065);
    `)
  }
  return mat
}
