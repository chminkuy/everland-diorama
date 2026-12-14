// Compact tree templates in units of crown radius. The same transforms are
// used for the aerial silhouettes, branching trees and close leaf sprays.
const {cos,sin,min,max,abs,hypot,floor,PI}=Math
const tau=PI*2
function sequence(seed){
  return ()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
}
function surface(n){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=n
  return canvas.getContext('2d')
}
function canvasMap(T,ctx){
  const texture=new T.CanvasTexture(ctx.canvas)
  texture.colorSpace=T.SRGBColorSpace
  return texture
}

// A repeatable bark grain, with longitudinal fissures and lenticels.
function barkMap(T) {
  const ctx=surface(256), r=sequence(481)
  ctx.fillStyle='#947261';ctx.fillRect(0,0,256,256)
  ctx.lineCap='round'
  for(let j=0;j<2200;j++) {
    const x=256*r(),y=256*r(),h=r()*55+5
    ctx.strokeStyle=r()<.61?'#412a264a':'#ffdbaf43'
    ctx.lineWidth=.3+r()*1.9
    for(const i of [-256,0]){
      ctx.beginPath();ctx.moveTo(x,y+i)
      ctx.quadraticCurveTo(x+2,y+i+h*.5,x-.4,y+i+h)
      ctx.stroke()
    }
  }
  for(let j=0;j<320;j++) {
    const x=256*r(),y=r()*256,w=1+12*r()
    ctx.fillStyle='#291d2371';ctx.fillRect(x,y,w,1)
    ctx.fillStyle='#edd8b888';ctx.fillRect(x,y+1,w*.85,.67)
  }
  const bark=canvasMap(T,ctx)
  bark.wrapS=bark.wrapT=T.RepeatWrapping
  return bark
}

// Leaf, flower, bare twig and meadow cutouts are drawn once into one atlas.
// Their dark centres, veins and pale tips remain visible in the walk view.
function botanicalMap(T,mobile){
  const n=mobile?768:1024,c=surface(n),r=sequence(7794)
  c.scale(n/1024,n/1024)
  c.lineCap='round';c.lineJoin='round'
  const stroke=(x,y,a,b,w,color)=>{
    c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.lineWidth=w;c.strokeStyle=color;c.stroke()
  }
  function circle(x,y,r,color){
    c.beginPath();c.arc(x,y,r,0,tau)
    c.fillStyle=color;c.fill()
  }
  function blossom(x,y,s,palette=0){
    c.save();c.translate(x,y);c.scale(s,s);c.rotate(r()*tau)
    const outer=palette===1?'#fff1b1':palette===2?'#fff7e9':r()<.44?'#ffdfeb':'#fffaf7'
    c.fillStyle=outer
    c.shadowColor=palette?'#aa593f77':'#ce577d8a';c.shadowBlur=1.6
    for(let i=0;i<5;i++){
      c.beginPath();c.moveTo(-.12,.07)
      c.bezierCurveTo(-.99,-.92,-.2,-1.28,0,-.93)
      c.bezierCurveTo(.37,-1.31,.9,-.65,.08,.07)
      c.fill();c.rotate(tau/5)
    }
    c.shadowBlur=0
    circle(0,0,.34,palette?'#ef9d32':'#ee7399')
    for(let i=0;i<6;i++){
      stroke(0,0,0,-.44,.036,'#fff6db')
      circle(0,-.42,.071,'#ffdc7d');c.rotate(PI/3)
    }
    c.restore()
  }
  function leaf(x,y,a,length,maple){
    c.save();c.translate(x,y);c.rotate(a);c.scale(length,length)
    const tone=roundTone(170+85*r())
    c.fillStyle='rgb('+tone+','+tone+','+floor(tone*.93)+')'
    c.beginPath()
    c.moveTo(0,0)
    if(maple){
      for(const [u,v] of [[-.54,-.19],[-.35,-.27],[-.58,-.65],[-.24,-.5],[-.25,-.77],[-.12,-.63],[0,-1.1],[.13,-.6],[.23,-.78],[.22,-.52],[.59,-.76],[.39,-.29],[.57,-.22]])c.lineTo(u,v)
    }else{
      c.bezierCurveTo(-.42,-.18,-.38,-.69,0,-1)
      c.bezierCurveTo(.45,-.5,.36,-.15,0,0)
    }
    c.closePath();c.fill()
    stroke(0,.05,0,-.85,.038,'#fffdebba')
    if(length>24) for(let s of [-1,1])for(let j=.15;j<.6;j+=.18)
      stroke(0,-j,s*.2,-j-.15,.019,'#ffffee89')
    c.restore()
  }
  function roundTone(x){return min(255,floor(x))}
  function branch(tile){
    const small=tile>=4&&tile<8, kind=tile%4, pine=tile===8||tile===9
    const bare=!pine&&kind===3
    const pieces=[]
    const snow=bare||tile===9
    const stem=(x,y,a,b,w)=>{
      stroke(x,y,a,b,w,snow?'#816d64':'#776047')
      if(snow)stroke(x-1,y-2,a-1,b-2,w*.9+1.1,'#f3fbff')
    }
    const count=small?5:pine?13:9
    let ox=128,oy=242
    for(let i=0;i<count;i++){
      const f=(i+1)/count, x=128+sin(f*4)*10,y=235-161*f
      const side=i%2?1:-1
      const dx=side*(.8+r()*.2)*(small?40:93)*(1-f*.43),dy=-22-31*r()
      stem(ox,oy,x,y,5.3-3*f)
      stem(x,y,x+dx,y+dy,small?3.3:2.5)
      for(const q of [-1,1]){
        const x0=x+dx*.57,y0=y+dy*.57
        const x1=x0+side*(q+1)*18, y1=y0-14+(q*15)
        stem(x0,y0,x1,y1,1.6)
        if(bare)stem(x1,y1,x1+side*13,y1-15-r()*9,.9)
      }
      const twigCount=small?3:pine?19:8
      for(let k=0;k<twigCount;k++){
        const t=.24+.76*r()
        const u=x+t*dx,v=y+t*dy,angle=side*(.15+r()*1.95)
        if(pine) {
          const h=10+27*r()
          stroke(u,v,u+sin(angle)*h,v-cos(angle)*h,2.3+r()*1.7,snow&&r()<.71?'#fffef9':r()<.5?'#d3e7cb':'#739983')
        }else if(!bare)pieces.push([u,v,angle])
      }
      ox=x;oy=y
    }
    if(bare||pine)return
    for(const [x,y,a] of pieces){
      if(kind===0){
        const l=small?21:13
        blossom(x+sin(a)*l,y-cos(a)*l,l*(.67+.57*r()))
      }else leaf(x,y,a,(small?49:26)*(.7+r()*.55),kind===2)
    }
  }
  function ground(i) {
    const dry=i>13, reed=i===11
    if(i===12||i===13){ c.save();c.fillStyle="#729a41" }
    for(let j=0;j<(reed?24:55);j++){
      const x=51+r()*154,y=251-r()*4,h=(reed?94:65)+(reed?119:154)*r()
      const tip=x+(r()-.5)*(reed?59:100),w=2+7*r()
      const v=roundTone(136+r()*110)
      c.fillStyle=i===12||i===13?'#719844':'rgb('+v+','+v+','+floor(v*.86)+')'
      c.beginPath();c.moveTo(x-w,y)
      c.quadraticCurveTo(x,y-h*.72,tip,y-h)
      c.quadraticCurveTo(x+w*.66,y-h*.62,x+w,y)
      c.fill()
      if(reed&&j%5===0)stroke(tip,y-h,tip+2,y-h-20,6,'#875636')
    }
    if(i===12||i===13){
      c.restore()
      for(let j=0;j<15;j++){
        const x=31+185*r(),y=27+r()*95
        stroke(128,233,x,y,2.2,'#6c993e')
        blossom(x,y,9+8*r(),i===12?j%3:1+j%2)
      }
    }
    if(dry&&i===15){
      for(let j=0;j<58;j++)circle(65+r()*127,190+r()*45,9+r()*16,'#f0f6ff')
    }
  }
  for(let i=0;i<16;i++) {
    c.save();c.translate(i%4*256,floor(i/4)*256)
    c.beginPath();c.rect(4,4,248,248);c.clip()
    if(i<10)branch(i)
    else ground(i)
    c.restore()
  }
  return canvasMap(T,c)
}

function meshData(T) {
  const points=[],normals=[],roots=[],uv=[],color=[],faces=[]
  function vertex(p,n,pivot,u,v,shade){
    points.push(p.x,p.y,p.z)
    normals.push(n.x,n.y,n.z)
    roots.push(pivot.x,pivot.y,pivot.z)
    uv.push(u,v)
    color.push(shade,shade,shade)
  }
  // The pivot of a branch is its centreline. Each billboard pivots about
  // the foot of its stem, so changing detail never detaches the foliage.
  function trunk() {
    const rings=[[-.04,.149,0,0],[.048,.092,.003,.002],[.15,.067,.011,.008],
      [.31,.057,.021,.014],[.43,.052,.002,.021],[.56,.048,-.017,.028]]
    const steps=12
    for(let j=0;j<rings.length;j++){
      const [y,r,x,z]=rings[j]
      for(let k=0;k<=steps;k++){
        const angle=tau*k/steps
        const flare=(.86+.22*sin(5*angle+1.34)+.075*cos(3*angle))*(1-min(1,j*.31))+min(1,j*.31)
        const centre=new T.Vector3(x,y,z)
        const n=new T.Vector3(cos(angle),max(0,.49-.175*j),sin(angle)).normalize()
        const i=points.length/3
        vertex(new T.Vector3(x+r*flare*cos(angle),y,z+r*flare*sin(angle)),n,centre,k/steps*1.68,y*3.65,.64+min(.32,j*.17))
        if(j&&k)faces.push(i-steps-2,i-1,i,i,i-steps-1,i-steps-2)
      }
    }
  }
  function rod(from,to,a,b,sides=5) {
    const axis=to.clone().sub(from).normalize()
    const u=new T.Vector3(-axis.z,0,axis.x)
    if(u.lengthSq()<.0001)u.set(1,0,0)
    u.normalize()
    const v=new T.Vector3().crossVectors(axis,u)
    const len=from.distanceTo(to)/(tau*a)
    for(let j=0;j<=sides;j++){
      const t=j/sides
      const n=u.clone().multiplyScalar(cos(t*tau)).addScaledVector(v,sin(t*tau))
      const k=points.length/3
      vertex(from.clone().addScaledVector(n,a),n,from,t,0,.85)
      vertex(to.clone().addScaledVector(n,b),n,to,t,len,1)
      if(j)faces.push(k-2,k,k+1,k-2,k+1,k-1)
    }
  }
  function spray(start,angle,tilt,width,height,shade){
    const k=points.length/3,dx=cos(angle),dz=sin(angle)
    const dir=new T.Vector3(dx*sin(tilt),cos(tilt),dz*sin(tilt))
    const side=new T.Vector3(dz,0,-dx)
    const n=new T.Vector3(dx*.67,.76,dz*.67).normalize()
    const top=start.clone().addScaledVector(dir,height)
    for(const s of [-1,1]){
      vertex(start.clone().addScaledVector(side,s*width*.5),n,start,(s+1)*.5,0,shade*.72)
      vertex(top.clone().addScaledVector(side,s*width*.5),n,start,(s+1)*.5,1,shade*1.09)
    }
    faces.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  function finish(){
    const geo=new T.BufferGeometry()
    for(const [name,values] of Object.entries({position:points,normal:normals,pivot:roots,color,uv}))
      geo.setAttribute(name,new T.Float32BufferAttribute(values,name==='uv'?2:3))
    geo.setIndex(faces)
    return geo
  }
  return {rod,spray,finish,trunk}
}

// A forked, spreading cherry, an upright deciduous tree, and an evergreen.
function treeModel(T,kind){
  const random=sequence(4813+kind)
  const V=(x,y,z)=>new T.Vector3(x,y,z)
  const polar=(angle,d,y)=>V(cos(angle)*d,y,sin(angle)*d)
  const wood=meshData(T), canopy=meshData(T), detail=meshData(T)
  const pine=kind===2,broad=kind===0
  const c=V(-.017,.53,.028)
  wood.trunk()
  const top=pine?2.39:1.81
  wood.rod(c,V(0,top,0),.047,.009,6)
  const arms=pine?15:10
  for(let i=0;i<arms;i++){
    const t=i/arms, angle=i*2.399+.36*random()
    const start=c.clone().lerp(V(0,top,0),t*(pine?.97:.6))
    const length=pine?.78*(1-t*.79):(.55+.17*random())*(1-.36*t)*(broad?1:.85)
    const y=pine?start.y+.09:.98+.84*t+(broad?0:.14)
    const elbow=polar(angle-.28,length*.44,(start.y+y)*.5+.06*cos(i*4))
    const end=polar(angle,length,y)
    wood.rod(start,elbow,pine?.018:.035,pine?.016:.024,5)
    wood.rod(elbow,end,pine?.013:.021,.012,4)
    for(let k=0;k<(pine?2:4);k++){
      const az=angle+(k%2?1:-1)*(.4+random()*.76)
      const joint=k>1?elbow:end
      const twig=joint.clone().add(polar(az,.13+random()*.13,pine?.05:.11+.15*random()))
      wood.rod(joint,twig,.013,.004,3)
      for(let j=0;j<6;j++){
        const side=az+j*2.399
        const base=joint.clone().lerp(twig,.35+random()*.72)
        const dist=(pine?.30:.401)*(.77+.48*random())
        const tilt=pine?.93+random()*1.16:random()*1.91
        canopy.spray(base,side,tilt,dist*1.16,dist,.79+random()*.34)
        const bud=base.clone().add(polar(side,.64*dist*sin(tilt),.64*dist*cos(tilt)))
        detail.spray(bud,side+.63,tilt,.185,.17,.91+random()*.35)
        if(!pine){
          detail.spray(bud,side-.95,tilt,.19,.17,.83+random()*.38)
          detail.spray(twig,side,tilt,.225,.21,.89+random()*.26)
        }
      }
    }
  }
  return [wood.finish(),canopy.finish(),detail.finish()]
}

// Eight alpha-tested branch studies share a texture: broadleaf, blossom,
// feathery pine, frosted pine, and the winter tracery of deciduous trees.
function branchAtlas(T,mobile) {
  const c=surface(mobile?512:1024),r=sequence(357100)
  c.canvas.height=c.canvas.width/2
  c.scale(c.canvas.width/1024,c.canvas.width/1024)
  c.lineCap='round'
  const greys=Array.from({length:256},(_,i)=>'rgb('+i+','+i+','+i+')')
  function line(x,y,u,v,w,tone){
    c.strokeStyle=greys[tone];c.lineWidth=w
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  }
  function fleck(x,y,w,h,a,b){
    c.fillStyle=greys[max(20,min(255,floor(b)))]
    c.beginPath();c.ellipse(x,y,w,h,a,0,tau);c.fill()
  }
  for(let tile=0;tile<8;tile++){
    c.save();c.translate(tile%4*256,floor(tile/4)*256)
    c.beginPath();c.rect(3,3,250,250);c.clip()
    const bloom=tile===2||tile===3,pine=tile===4||tile===5,bare=tile>=6
    if(pine){
      for(let i=0;i<16;i++){
        const n=(i%2?1:-1),x=128+n*r()*9,y=147-i*6
        const length=111-i*4.5,angle=.36+r()*.39
        for(let j=0;j<28;j++){
          const f=j/28,u=x+length*n*f,v=y+length*(angle*f+.14*sin(3*f))
          for(let k=0;k<4;k++){
            const h=(r()-.64)*(1-.28*f)*56
            line(u,v,u+n*(9+r()*19),v+h,1+r()*4,floor(121+r()*123))
            if(tile===5&&r()<.61)fleck(u,v-8,10,5,.35*n,204+r()*58)
          }
        }
      }
    }else{
      const lobes=[]
      function fork(x,y,a,l,w,depth){
        const u=x+sin(a)*l,v=y-cos(a)*l
        line(x,y,u,v,w,bare?111:119)
        if(bare&&r()<.82)line(x,y-1.4,u,v-1.4,w*.74,242)
        if(depth===0){
          if(bare){
            for(let k=0;k<5;k++)fleck(u+r()*10-5,v+r()*7-4,1.5+r()*6,1+r()*2.5,a,192+76*r())
          }else lobes.push([u,v,11+r()*17])
        }else for(let k=-1;k<=1;k++){
          const turn=a*.74+.69*k+(r()-.5)*.72
          fork(u,v,turn,l*(.59+.27*r()),w*.63,depth-1)
        }
      }
      for(const d of [-1,0,1])fork(128,223,d*.65,55.5+13*r(),5.3,3)
      lobes.sort((a,b)=>b[1]-a[1])
      for(const [x,y,sz] of lobes){
        if(x<18||x>238||y<19||y>234)continue
        const base=165+(210-y)*.22+r()*18
        for(let j=0;j<24;j++){
          const a=r()*tau,d=sz*Math.sqrt(r())
          const u=x+d*cos(a),v=y+d*sin(a)*.86
          const w=3.8+r()*6
          const k=base+(y-v)*1.7+r()*42-19
          fleck(u,v,w,bloom?w*.92:w*.5,a-.6,k)
          if(r()<.22)fleck(u-2,v-2,2.3,1.6,a,k+28)
        }
      }
    }
    c.restore()
  }
  return new T.CanvasTexture(c.canvas)
}

// Each distant crown is a small cloud of distinct branches. The clusters
// move independently in 3D with the same light and shadows as close foliage.
function grove(T,kind,dense,mobile) {
  const pos=[],nrm=[],pivot=[],indices=[],tint=[],uv=[],bark=meshData(T)
  const rnd=sequence(61592+kind*3+Number(dense))
  const pine=kind===2
  const V=(x,y,z)=>new T.Vector3(x,y,z)
  const n=pine?16:(dense?(mobile?16:21):(mobile?9:12))
  for(let i=0;i<n;i++){
    const k=i/n,a=i*2.399+rnd()*.4
    const d=(pine?.67*(1-k*.89):(.65-.34*k*k)*(.8+.24*rnd()))*(kind===1?.91:1)
    const y=pine?.75+1.68*k:.96+.94*k+(rnd()-.5)*.21
    const x=cos(a)*d,z=sin(a)*d
    const width=(1.06+rnd()*.42)*(pine?1.12-.69*k:dense?1:1.1)
    const height=width*(pine?.98:.77+rnd()*.26)
    const light=(.76+k*.38)*(.78+.32*rnd())
    const axis=V(x,.24+.44*k,z).normalize()
    const rot=(rnd()-.5)*(pine?.78:1.36)
    const m=cos(rot),l=sin(rot),tile=i%2
    for(const b of [-1,1])for(const e of [-1,1]){
      pos.push((e*width*m-b*height*l)*.5,(e*width*l+b*height*m)*.5,tile)
      pivot.push(x,y,z)
      uv.push((e+1)/2,(b+1)/2)
      nrm.push(axis.x,axis.y,axis.z)
      const g=light*(1+.12*b)
      tint.push(g,g,g)
    }
    const j=4*i
    indices.push(j,j+1,j+2,j+1,j+3,j+2)
    if(i<(dense?6:mobile?2:3)){
      bark.rod(V(0,.42+k*.85,0),V(x,y,z),.026,.009,3)
    }
  }
  const g=new T.BufferGeometry()
  for(const [name,data] of Object.entries({position:pos,normal:nrm,pivot,color:tint,uv}))
    g.setAttribute(name,new T.Float32BufferAttribute(data,name==='uv'?2:3))
  g.setIndex(indices)
  return [g,bark.finish()]
}
function groveTile(g,kind,season) {
  const uv=g.attributes.uv,attr=g.attributes.position
  const base=kind===2?(season===3?5:4):season===3?6:season===0&&kind===0?2:0
  for(let j=0;j<uv.count;j++){
    const tile=base+(kind===2?0:attr.getZ(j))
    uv.setXY(j,(tile%4+.012+.976*(j%2))*.25,
      (1-floor(tile/4)+.012+.976*(floor(j/2)%2))*.5)
  }
  uv.needsUpdate=true
}

// Local axes use the view of the active render pass, so every layer also
// presents a broken silhouette in reflections and orthographic shadow maps.
const clusterVertex=`
  mat3 basis=mat3(instanceMatrix);
  vec3 axisX=normalize(vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x)*basis);
  vec3 axisY=normalize(vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y)*basis);
  float ph=dot(centre.xz,vec2(.228,.13))+dot(pivot,vec3(2.1,.84,1.6));
  float sway=sin(parkWind*1.25+ph)+.34*sin(ph*1.37+parkWind*2.23);
  vec3 transformed=pivot+expand*(axisX*position.x+axisY*position.y);
  transformed.x+=sway*pivot.y*.012;
`


function borderPlants(T,loop,heightAt,mobile) {
  const r=sequence(1984),list=[]
  const samples=floor(loop.getLength()/(mobile?2.2:1.4))
  const p=new T.Vector3(),t=new T.Vector3()
  for(let i=0;i<samples;i++){
    loop.getPointAt(i/samples,p)
    loop.getTangentAt(i/samples,t)
    const len=hypot(t.x,t.z)||1, dx=t.z/len, dz=-t.x/len
    for(const side of [-1,1]){
      if(r()<.38)continue
      const d=side*(4.2+r()*2.4)
      const x=p.x+d*dx, z=p.z+d*dz, y=heightAt(x,z)
      if((x>-385&&x<-175&&z>58&&z<182)||(x>-65&&x<45&&z>-355&&z<-185))continue
      const kind=r()<.32?2:r()<.16?3:(r()<.55?0:1)
      list.push({kind,x,y,z,size:.34+r()*.48,angle:r()*tau,rand:r()})
    }
  }
  return list
}

export function plant(T,scene,map,mobile,loop,heightAt){
  const group=new T.Group()
  group.name="에버랜드 계곡 숲과 가로수"
  scene.add(group)
  const random=sequence(71)
  const far=[[],[],[],[],[],[]],all=[]
  const m=new T.Matrix4(),color=new T.Color(),cam=new T.Vector3()
  const foliageAtlas=botanicalMap(T,mobile)
  const bark=barkMap(T),boughs=branchAtlas(T,mobile)
  for(const [x,z,t,size] of map.trees) {
    const f=random()
    // t=1 -> cherry blossom (kind 0), t=2 -> pine (kind 2), t=0 -> broadleaf/maple (kind 1)
    const kind=t===1?0:t===2?2:(f<.07?0:1)
    const r=size*(kind===0?.94:1)*(kind===2?.86:1)
    const h=size*(.91+.22*random())
    const y=heightAt(x,z)
    const mat=new T.Matrix4().makeRotationY(random()*tau)
    mat.scale(new T.Vector3(r,h,r*(.88+.2*random()))).setPosition(x,y,z)
    const item={x,y,z,r,h,mat,kind,rand:random()}
    far[kind+(size<4.4?3:0)].push(item)
    all.push(item)
  }

  const border=borderPlants(T,loop,heightAt,mobile)
  const palettes=[
    [[0xffabc4,0xffcddd,0xffe5ef,0xffaec7,0xffe4ea],[0x76ad48,0x86bc5a,0x65af4d,0xb2cf5d,0x80ab51],[0x568c5b,0x528955,0x609972]],
    [[0x408840,0x31804c,0x4b9636,0x61a444,0x3c9153],[0x338050,0x48933e,0x6eaf3a,0x3d8049],[0x285f46,0x33774a,0x397454]],
    [[0xffa337,0xda401f,0xef6b1a,0xf4552c,0xffc430],[0xb74820,0xf18529,0xffcd47,0xf4a820,0x8c993c],[0x557849,0x638656,0x637633]],
    [[0xe8f0f9,0xe2ebf7,0xd6e4f7],[0xecf2f6,0xd9e4e9,0xe0eafa],[0x98b8b7,0xabc6c8,0xb0cbce]]
  ]
  const season={value:0},range={value:130},wind={value:0},eye={value:cam}
  const modes={}
  function material(mode){
    if(modes[mode])return modes[mode]
    const cards=mode===2||mode===3||mode===4
    const cloud=mode===6,farMode=mode===0||cloud
    const mat=new T.MeshLambertMaterial({
      vertexColors:true,side:cards||cloud?T.DoubleSide:T.FrontSide,
      map:cloud?boughs:cards?foliageAtlas:mode===1?bark:null,alphaTest:cloud?.28:cards?.34:0
    })
    mat.customProgramCacheKey=()=> "park-plant-"+mode
    mat.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{parkSeason:season,parkWind:wind,parkEye:eye,parkRange:range})
      const lod=mode===3?".38":mode===4||mode===5?".68":"1."
      const scale=farMode?"smoothstep(.135,.675,plantDistance)":"1.-smoothstep(.66,1.,plantDistance)"
      const branchSnow=mode===1?"vColor.rgb=mix(vColor.rgb,vec3(1.),step(2.5,parkSeason)*smoothstep(.2,.47,normal.y));":""
      s.vertexShader="attribute vec3 pivot;uniform float parkWind,parkSeason,parkRange;uniform vec3 parkEye;\n"+s.vertexShader.replace("#include <begin_vertex>",`
        vec3 centre=instanceMatrix[3].xyz;
        float plantDistance=distance(parkEye,centre)/(parkRange*${lod});
        float expand=${scale};
        ${cloud?clusterVertex:"vec3 transformed=mix(pivot,position,expand);"}
        ${branchSnow}
        ${cards?`float shift=parkWind*1.37+dot(centre.xz,vec2(.24,.13))+dot(pivot,vec3(1.69,.6,1.2));
        float gust=sin(shift)+.43*sin(shift*2.13+.86);
        vec3 flutter=vec3(.052,.012,.031)*gust*length(position-pivot);
        transformed+=expand*flutter;`:""}
      `)
      if(cloud) s.fragmentShader=s.fragmentShader.replace("#include <map_fragment>",`
       vec4 cutout=texture2D(map,vMapUv);
       float b=mix(.744,cutout.r,smoothstep(.47,.94,cutout.a));
       diffuseColor.rgb*=b*b*1.37;
       diffuseColor.a*=cutout.a;
      `)
      if(cards)s.fragmentShader=s.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
        float leafEdge=smoothstep(.32,.88,diffuseColor.a);
        diffuseColor.rgb*=1.+(1.-leafEdge)*.64;
      `)
      if(cards||cloud) s.fragmentShader=s.fragmentShader.replace("#include <normal_fragment_begin>",T.ShaderChunk.normal_fragment_begin.replace("normal *= faceDirection;",""))
      if(mode===1) {
        s.vertexShader="varying float snowCover;\n"+s.vertexShader.replace("#include <project_vertex>","snowCover=step(2.5,parkSeason)*smoothstep(.15,.6,normal.y);\n#include <project_vertex>")
        s.fragmentShader="varying float snowCover;\n"+s.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.91,.95,1.),snowCover);")
      }
    }
    return modes[mode]=mat
  }
  const depths=[]
  function shadowMaterial(mode){
    if(depths[mode])return depths[mode]
    const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
    if(mode===6){depth.map=boughs;depth.alphaTest=.31}
    if(mode===2){depth.map=foliageAtlas;depth.alphaTest=.38}
    depth.customProgramCacheKey=()=> "park-shadow-"+mode
    depth.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{parkEye:eye,parkRange:range,parkWind:wind})
      const size=mode===0||mode===6?"smoothstep(.135,.675,dist)":"1.-smoothstep(.66,1.,dist)"
      s.vertexShader="attribute vec3 pivot;uniform vec3 parkEye;uniform float parkRange,parkWind;\n"+s.vertexShader.replace("#include <begin_vertex>",`
        float dist=distance(parkEye,instanceMatrix[3].xyz)/parkRange;
        float expand=${size};
        vec3 centre=instanceMatrix[3].xyz;
        ${mode===6?clusterVertex:"vec3 transformed=mix(pivot,position,expand);"}`)
    }
    return depths[mode]=depth
  }
  function batch(geo,mode,n){
    const mesh=new T.InstancedMesh(geo,material(mode),max(1,n))
    mesh.count=0
    if(mode<=2||mode===6){mesh.customDepthMaterial=shadowMaterial(mode);mesh.castShadow=true}
    mesh.receiveShadow=true;mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    group.add(mesh)
    return mesh
  }
  function setTile(geometry,tile){
    const uv=geometry.attributes.uv
    if(!geometry.userData.original)geometry.userData.original=uv.array.slice()
    const data=geometry.userData.original
    for(let i=0;i<uv.count;i++)uv.setXY(i,(tile%4+.01+.98*data[2*i])*.25,
        (3-floor(tile/4)+.01+.98*data[2*i+1])*.25)
    uv.needsUpdate=true
  }
  function castColor(item,near=false) {
    const s=season.value,p=palettes[s][item.kind]
    color.set(p[floor(item.rand*p.length)])
    if(near){
      if(item.kind===0&&s===0)color.lerp(white,.66)
      else if(s===3)color.lerp(white,.94)
      else color.multiplyScalar(item.kind===2?1.8:1.52)
    }else if(item.kind===0&&s===0)color.multiplyScalar(1.2)
    else color.multiplyScalar(1.21)
    return color
  }
  const white=new T.Color(0xffffff)
  const aerial=far.map((trees,k)=>{
    const [crown,branch]=grove(T,k%3,k<3,mobile)
    const mesh=batch(crown,6,trees.length),wood=batch(branch,0,trees.length)
    mesh.count=wood.count=trees.length
    trees.forEach((tree,i)=>{
      mesh.setMatrixAt(i,tree.mat);wood.setMatrixAt(i,tree.mat)
      wood.setColorAt(i,color.setHex(0x715144))
    })
    return [trees,mesh,k%3]
  })
  const stick=meshData(T)
  stick.rod(new T.Vector3(),new T.Vector3(0,1.36,0),.054,.028,4)
  const trunks=batch(stick.finish(),0,all.length)
  trunks.count=all.length
  all.forEach((tree,i)=>{
    trunks.setMatrixAt(i,tree.mat);trunks.setColorAt(i,color.setHex(0x806153))
  })
  const models=[0,1,2].map(kind=>treeModel(T,kind).map((g,j)=>batch(g,j+1,j===2?210:430)))
  const patches=[0,1,2,3].map(k=>{
    const data=meshData(T)
    if(k===3){
      const rock=new T.IcosahedronGeometry(.72,0),p=rock.attributes.position
      const v=[],c=[]
      for(let i=0;i<p.count;i++){
        const a=.81+p.getY(i)*.4
        v.push(0,0,0);c.push(a,a,a)
      }
      rock.setAttribute("pivot",new T.Float32BufferAttribute(v,3))
      rock.setAttribute("color",new T.Float32BufferAttribute(c,3))
      return batch(rock,5,260)
    }
    const total=k===0?9:6
    for(let i=0;i<total;i++){
      const a=i*2.4,rr=.06+random()*.58
      data.spray(new T.Vector3(cos(a)*rr,-.045,sin(a)*rr),a,random()*.54,.67+.3*random(),.53+.61*random(),.87+random()*.26)
    }
    return batch(data.finish(),4,k===0?1000:500)
  })
  const prev=new T.Vector3(1e8,0,0),direction=new T.Vector3(),look=new T.Vector3()
  let lastQuality=-1
  const dynamic=[...models.flat(),...patches]
  function update(seconds,camera,quality=1){
    wind.value=seconds
    cam.copy(camera.position);camera.getWorldDirection(direction)
    const q=max(0,min(3,quality|0))
    if(lastQuality===q&&prev.distanceToSquared(cam)<6.25&&direction.dot(look)>.985)return
    prev.copy(cam);look.copy(direction);lastQuality=q
    const r=range.value=(mobile?[52,72,96,136]:[70,104,142,196])[q]
    const limit=(r+4)*(r+4),fine=(.38*r+4)**2,under=(.68*r+4)**2
    for(const mesh of dynamic)mesh.count=0
    const groundHere=heightAt(cam.x,cam.z)
    if(cam.y-groundHere<r+18){
      const near=(p,dist)=>{
        const dx=p.x-cam.x,dy=p.y-cam.y,dz=p.z-cam.z,d=dx*dx+dy*dy+dz*dz
        if(d>dist||dx*look.x+dz*look.z<-.28*r-18)return Infinity
        return d
      }
      for(const p of all) {
        const d=near(p,limit)
        if(d>limit)continue
        const meshes=models[p.kind]
        for(let i=0;i<(d<fine?3:2);i++){
          const mesh=meshes[i],k=mesh.count
          if(k>=mesh.instanceMatrix.count)continue
          mesh.setMatrixAt(k,p.mat)
          mesh.setColorAt(k,i?castColor(p,true):color.setScalar(.71+.48*p.rand))
          mesh.count++
        }
      }
      const s=season.value
      for(const p of border){
        if(near(p,under)>under)continue
        const mesh=patches[p.kind],k=mesh.count
        if(k>=mesh.instanceMatrix.count)continue
        const w=p.size,stone=p.kind===3
        m.makeRotationY(p.angle)
        m.scale(new T.Vector3(w,stone?w*.58:w,w*.84))
        m.setPosition(p.x,p.y+(stone?.06:0),p.z)
        mesh.setMatrixAt(k,m)
        if(stone)color.setHex(s===3?0xdce7ec:0x938d7c)
        else if(s===3)color.setHex(0xeeeef3)
        else if(p.kind===2)color.setHex(0xfffaf5)
        else color.setHex([[0x95bd5f,0xa6bc77],[0x58a03f,0x87a840],[0xc39443,0xdea864]][s][p.kind])
        mesh.setColorAt(k,color.multiplyScalar(.77+p.rand*.53))
        mesh.count++
      }
    }
    for(const mesh of dynamic){
      mesh.visible=mesh.count>0
      if(mesh.visible){
        mesh.instanceMatrix.needsUpdate=true
        mesh.instanceColor.needsUpdate=true
      }
    }
  }
  function setSeason(s){
    season.value=s;lastQuality=-1
    for(const [trees,mesh,kind] of aerial){
      groveTile(mesh.geometry,kind,s)
      trees.forEach((tree,i)=>mesh.setColorAt(i,castColor(tree)))
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    }
    models.forEach((parts,k)=>{
      const index=k===2?(s===3?9:8):(s===0&&k===1?1:s)
      setTile(parts[1].geometry,index)
      setTile(parts[2].geometry,k===2?index:index+4)
    })
    for(let j=0;j<3;j++)setTile(patches[j].geometry,
      s===3?15:j===2?(s===0?12:13):s===2?14:10+j)
  }
  setSeason(0)
  return {setSeason,update}
}
