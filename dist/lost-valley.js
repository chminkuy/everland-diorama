import * as T from './assets/three.module.min.js'
import {studio,rng,sign,tiles} from './indoor-kit.js'

const {sin,cos,PI,max,min}=Math

// Sculpted close-up safari wildlife for Lost Valley amphibious tour
function buildGiraffe(scale=1){
  const g=new T.Group()
  const coat=new T.MeshLambertMaterial({color:0xe8a948})
  const spot=new T.MeshLambertMaterial({color:0x9c5a25})
  const cream=new T.MeshLambertMaterial({color:0xf7e3b5})
  const dark=new T.MeshLambertMaterial({color:0x231d1a})
  const sph=new T.SphereGeometry(1,14,10), rod=new T.CylinderGeometry(.72,1,1,10)
  const add=(p,geo,m,x,y,z,w,h,d,rx=0,ry=0)=>{
    const mesh=new T.Mesh(geo,m);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.set(rx,ry,0)
    mesh.castShadow=mesh.receiveShadow=true;p.add(mesh);return mesh
  }
  add(g,sph,coat,0,2.08,0,.52,.56,1.02,-.12)
  for(let i=0;i<6;i++)add(g,sph,spot,(i%2?.44:-.44),2.12,-.55+i*.24,.08,.17,.16)
  for(const sx of [-.28,.28])for(const sz of [-.64,.64]){
    add(g,rod,coat,sx,1.02,sz,.10,2.04,.10)
    add(g,rod,dark,sx,.06,sz,.11,.12,.12)
  }
  const neck=new T.Group();neck.position.set(0,2.42,.72);g.add(neck)
  add(neck,rod,coat,0,1.08,.36,.19,2.35,.22,.32)
  for(let i=0;i<5;i++)add(neck,sph,spot,(i%2?.15:-.15),.42+i*.44,.14+i*.14,.07,.13,.12,.32)
  const head=new T.Group();head.position.set(0,2.18,.74);neck.add(head)
  add(head,sph,coat,0,0,.14,.21,.19,.34,.12)
  add(head,sph,cream,0,-.05,.38,.13,.11,.18,.12)
  for(const s of [-1,1]){
    add(head,rod,spot,s*.1,.22,-.02,.032,.2,.032)
    add(head,sph,dark,s*.1,.33,-.02,.042,.042,.042)
    add(head,sph,coat,s*.24,.08,-.04,.12,.055,.06,0,s*.3)
    add(head,sph,dark,s*.18,.04,.18,.032,.032,.032)
  }
  g.scale.setScalar(scale)
  return {group:g,neck,head}
}

function buildElephant(scale=1){
  const g=new T.Group()
  const grey=new T.MeshLambertMaterial({color:0x868c94})
  const ivory=new T.MeshLambertMaterial({color:0xfaf5e6})
  const sph=new T.SphereGeometry(1,14,10), rod=new T.CylinderGeometry(.85,1,1,10)
  const add=(p,geo,m,x,y,z,w,h,d,ry=0)=>{
    const mesh=new T.Mesh(geo,m);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.y=ry
    mesh.castShadow=mesh.receiveShadow=true;p.add(mesh);return mesh
  }
  add(g,sph,grey,0,1.85,0,1.18,1.18,1.72)
  for(const sx of [-.55,.55])for(const sz of [-.88,.88])add(g,rod,grey,sx,.82,sz,.28,1.65,.28)
  const head=new T.Group();head.position.set(0,2.1,1.55);g.add(head)
  add(head,sph,grey,0,0,0,.78,.78,.74)
  const ears=[]
  for(const s of [-1,1])ears.push(add(head,sph,grey,s*.86,-.04,-.12,.12,.76,.58,s*.28))
  const trunk=new T.Group();trunk.position.set(0,-.22,.62);head.add(trunk)
  add(trunk,rod,grey,0,-.68,.18,.18,1.42,.18)
  for(const s of [-.34,.34])add(head,rod,ivory,s,-.38,.62,.065,.78,.065)
  g.scale.setScalar(scale)
  return {group:g,trunk,ears}
}

function buildLion(male=true){
  const g=new T.Group()
  const gold=new T.MeshLambertMaterial({color:0xdca24e})
  const mane=new T.MeshLambertMaterial({color:0x7d461d})
  const sph=new T.SphereGeometry(1,12,10)
  const add=(m,x,y,z,w,h,d)=>{const mesh=new T.Mesh(sph,m);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);g.add(mesh);return mesh}
  add(gold,0,.52,0,.38,.36,.78)
  if(male)add(mane,0,.74,.58,.46,.48,.42)
  const head=add(gold,0,.76,.74,.28,.26,.3)
  for(const sx of [-.24,.24])for(const sz of [-.46,.46])add(gold,sx,.22,sz,.11,.24,.14)
  return {group:g,head}
}

export function createLostValley(){
  const scene=new T.Scene()
  scene.background=new T.Color(0xc4e5f7)
  scene.fog=new T.Fog(0xd8ecfa,24,95)

  const sun=new T.DirectionalLight(0xfff3dc,2.15)
  sun.position.set(-18,28,16)
  const hemi=new T.HemisphereLight(0xf0f8ff,0xdcc296,1.6)
  scene.add(sun,hemi)

  const rooms=[], actors=[]
  const sandMat=new T.MeshLambertMaterial({color:0xd8bc8c})
  const deckMat=tiles(0xb8966e,1.1)
  const waterMat=new T.MeshLambertMaterial({color:0x2ba4ba})

  // Shared open-air amphibious safari deck rail framing the viewer
  function addSafariDeck(s,w=12,zFront=1.1,amphibious=false){
    s.box(amphibious?0xeab83e:0x8a6240,0,.44,zFront,w,.84,.22)
    s.box(0x5c4330,0,.9,zFront,w+.2,.09,.28)
    for(const sx of [-w*.46,w*.46])s.beam(0x5c4330,[sx,.9,zFront],[sx,3.55,zFront+.5],.11)
    s.box(0xf7efe0,0,3.62,zFront+3.1,w+.4,.14,3.6)
  }

  // Room 0: 탐험 베이스캠프 (Lost Valley Expedition Basecamp)
  {
    const g=new T.Group();rooms.push(g);scene.add(g)
    const floor=new T.Mesh(new T.PlaneGeometry(20,16),deckMat);floor.rotation.x=-PI/2;g.add(floor)
    const s=studio(g)
    for(const sx of [-8.8,8.8])s.box(0xd9c29c,sx,2.6,0,.5,5.2,15)
    s.box(0xc9ab7e,0,2.6,-7.4,18,5.2,.5)
    for(let z=-6;z<=6;z+=3)s.beam(0x745034,[-8.8,4.9,z],[8.8,4.9,z],.22)
    // Parked Yellow Amphibious Safari Vehicle ready for boarding!
    s.box(0xf0be3d,0,1.25,-3.2,2.7,1.45,6.4,PI/2)
    s.box(0xfaf4e6,0,2.75,-3.2,2.8,.22,5.8,PI/2)
    for(const dx of [-2.1,2.1])for(const dz of [-4.45,-1.95])s.rod(0x23272e,dx,.56,dz,.56,.36)
    sign(g,'로스트밸리 베이스캠프','LOST VALLEY · 수륙양용 사파리 탐험',4.8,0,3.9,-7.05,0,'#4a331f','#fff9eb','#f5c96b')
    s.person(-2.6,1.6,.2,0x5a8f49,1.02,false)
    s.person(2.2,2.1,-.3,0xe86452,.98,true)
    s.finish()
  }

  // Room 1: 바위 협곡 도하 (Amphibious River Crossing & Flamingos)
  {
    const g=new T.Group();rooms.push(g);scene.add(g)
    const river=new T.Mesh(new T.PlaneGeometry(44,36),waterMat)
    river.rotation.x=-PI/2;river.position.set(0,-.35,-8);g.add(river)
    const deck=new T.Mesh(new T.PlaneGeometry(11,5.2),deckMat)
    deck.rotation.x=-PI/2;deck.position.z=3.4;g.add(deck)

    const s=studio(g), r=rng(505)
    addSafariDeck(s,10.5,1.0,true)
    // Towering sandstone canyon cliffs & twin waterfalls
    for(let i=0;i<18;i++){
      const side=i%2?-1:1, x=side*(8.5+r()*7), z=-2-r()*18, h=6+r()*8
      s.rock(0xc69463,x,h*.42,z,4.2+r()*2.5,h*.65,3.8+r()*2)
    }
    s.box(0xdff8ff,-9.2,3.4,-11.5,1.6,7.2,.6,.3,'lamp')
    // Pink Flamingos wading in the shallows!
    for(let i=0;i<11;i++){
      const fx=-4.5+i*.95+(r()-.5)*.4, fz=-4.2-r()*3.5
      s.rod(0xe87a90,fx,.15,fz,.03,.85)
      s.ball(0xff7d9c,fx,.62,fz,.24,.17,.32,r()*3)
      s.beam(0xff8fa8,[fx,.68,fz+.18],[fx,.98,fz+.26],.045)
    }
    sign(g,'바위 협곡 수륙양용 도하','물길을 가르며 만나는 홍학과 협곡 폭포',3.8,6.2,2.4,-7.5,-.32,'#4a331f','#fff9eb','#f5c96b')
    s.finish()
  }

  // Room 2: 코끼리 · 백호 오아시스 (Ancient Temple Oasis)
  {
    const g=new T.Group();rooms.push(g);scene.add(g)
    const ground=new T.Mesh(new T.PlaneGeometry(42,32),sandMat)
    ground.rotation.x=-PI/2;ground.position.set(0,-.15,-7);g.add(ground)
    const pool=new T.Mesh(new T.CircleGeometry(5.5,24),waterMat)
    pool.rotation.x=-PI/2;pool.position.set(-2.5,-.06,-5.2);g.add(pool)
    const deck=new T.Mesh(new T.PlaneGeometry(12,5.4),deckMat)
    deck.rotation.x=-PI/2;deck.position.z=3.5;g.add(deck)

    const s=studio(g), r=rng(606)
    addSafariDeck(s,11.5,1.0,true)
    // Ancient stone colonnade ruins & boulders
    for(let i=-3;i<=3;i++){
      s.rod(0xb8a88e,i*2.8,2.2,-12.5,.46,4.6)
      if(i<3)s.box(0xc2b298,i*2.8+1.4,4.6,-12.5,3.0,.55,.9)
    }
    for(let i=0;i<7;i++)s.rock(0xb8936a,5.2+r()*4,1.1+r(),-5.5-r()*4,2.2,1.5,2.0)
    // White Tigers lounging on the right rocky outcrop
    for(const [tx,ty,tz] of [[5.8,2.15,-5.8],[7.2,1.85,-4.9]]){
      s.ball(0xf6f5f0,tx,ty,tz,.34,.32,.72,-.3)
      s.ball(0xf6f5f0,tx-.18,ty+.22,tz+.55,.24,.23,.25)
    }
    s.finish()

    const eleA=buildElephant(1.05)
    eleA.group.position.set(-2.4,-.12,-4.6);eleA.group.rotation.y=.32
    g.add(eleA.group)

    const eleB=buildElephant(.76)
    eleB.group.position.set(.8,-.12,-5.8);eleB.group.rotation.y=-.25
    g.add(eleB.group)

    actors.push((t)=>{
      eleA.trunk.rotation.x=-.35+.28*sin(t*1.8)
      eleA.ears.forEach((e,i)=>{e.rotation.y=(i?1:-1)*(.28+.18*sin(t*2.4))})
      eleB.trunk.rotation.x=-.2+.24*sin(t*2.2+1.2)
    })
  }

  // Room 3: 기린 초원 (Eye-Level Giraffe Encounter!)
  {
    const g=new T.Group();rooms.push(g);scene.add(g)
    const savanna=new T.Mesh(new T.PlaneGeometry(44,34),sandMat)
    savanna.rotation.x=-PI/2;savanna.position.set(0,-.1,-8);g.add(savanna)
    const deck=new T.Mesh(new T.PlaneGeometry(13,5.5),deckMat)
    deck.rotation.x=-PI/2;deck.position.z=3.5;g.add(deck)

    const s=studio(g)
    addSafariDeck(s,12.5,1.0,false)
    // Flat-topped Savannah Acacia trees
    for(const [ax,az,h] of [[-6.5,-7.5,5.8],[6.2,-8.8,6.2],[.5,-13.5,6.5]]){
      s.rod(0x6e4d36,ax,h*.5,az,.28,h)
      s.ball(0x6da844,ax,h+.3,az,3.6,.85,3.4)
    }
    // Grazing Zebras in the midground
    for(const [zx,zz] of [[-4.8,-6.2],[-3.1,-7.4]]){
      s.ball(0xf5f5f2,zx,.94,zz,.27,.29,.62)
      for(let k=-2;k<=2;k++)s.box(0x22242a,zx,.95,zz+k*.17,.54,.34,.045)
      for(const sx of [-.15,.15])for(const sz of [-.38,.38])s.rod(0xf2f2ee,zx+sx,.44,zz+sz,.052,.92)
      s.beam(0xf5f5f2,[zx,1.04,zz+.44],[zx,1.46,zz+.68],.11)
      s.ball(0x25262c,zx,1.48,zz+.78,.11,.11,.22)
    }
    s.person(-3.2,2.1,.15,0xf2be44,.98,true)
    s.finish()

    // Hero Giraffe right beside the viewing rail dipping its neck down to greet guests!
    const girNear=buildGiraffe(1.02)
    girNear.group.position.set(1.1,-.1,-3.1);girNear.group.rotation.y=-.38
    g.add(girNear.group)

    const girMid=buildGiraffe(.98)
    girMid.group.position.set(4.8,-.1,-6.4);girMid.group.rotation.y=-.65
    g.add(girMid.group)

    actors.push((t)=>{
      girNear.neck.rotation.x=.32+.22*sin(t*1.05)
      girNear.head.rotation.y=.18*sin(t*1.5)
      girMid.neck.rotation.x=.12*sin(t*.85+1)
    })
  }

  // Room 4: 사자 바위 · 프라이드 록 (Pride Rock Lions & Rhinos)
  {
    const g=new T.Group();rooms.push(g);scene.add(g)
    const savanna=new T.Mesh(new T.PlaneGeometry(44,34),sandMat)
    savanna.rotation.x=-PI/2;savanna.position.set(0,-.1,-8);g.add(savanna)
    const deck=new T.Mesh(new T.PlaneGeometry(12,5.5),deckMat)
    deck.rotation.x=-PI/2;deck.position.z=3.5;g.add(deck)

    const s=studio(g)
    addSafariDeck(s,11.5,1.0,false)
    // Monumental Pride Rock granite outcrop
    s.rock(0xb88f64,-.6,1.25,-5.8,4.2,1.6,3.2)
    s.rock(0xc69d70,.8,2.1,-6.6,3.1,2.2,2.6)
    // White Rhino grazing on the left plain
    s.ball(0x8e9094,-5.4,1.05,-5.4,.68,.66,1.35,.35)
    s.ball(0x888a8e,-4.9,.98,-4.3,.44,.42,.52,.35)
    s.rod(0xeae3d2,-4.65,1.28,-3.85,.07,.45)
    sign(g,'사자 바위 전망대','초원의 왕 사자 가족과 흰코뿔소',3.8,-6.2,2.4,-7.6,.28,'#4a331f','#fff9eb','#f5c96b')
    s.finish()

    const king=buildLion(true)
    king.group.position.set(.7,3.15,-6.1);king.group.rotation.y=-.12
    g.add(king.group)

    const queen=buildLion(false)
    queen.group.position.set(-1.3,2.05,-5.3);queen.group.rotation.y=.28
    g.add(queen.group)

    actors.push((t)=>{
      king.head.rotation.y=.22*sin(t*.8)
      queen.head.rotation.y=-.18*sin(t*.95+1.4)
    })
  }

  const views=[
    [0,1.65,5.0,0,-.03,68],
    [0,1.65,3.8,0,-.02,70],
    [-.3,1.65,3.9,0,-.04,68],
    [.3,1.65,3.9,0,.06,68],
    [0,1.65,3.9,0,.04,68]
  ]
  const bounds=[
    [-6.5,6.5,1.4,5.8],
    [-4.2,4.2,1.8,4.8],
    [-4.8,4.8,1.8,4.9],
    [-5.2,5.2,1.8,4.9],
    [-4.8,4.8,1.8,4.9]
  ]

  function selectRoom(i){
    rooms.forEach((g,idx)=>{g.visible=idx===i})
    scene.background.setHex(i===0?0xeae0cc:0xc4e5f7)
    scene.fog.color.copy(scene.background)
  }
  selectRoom(0)

  return {
    scene,
    active(){},
    view(i){selectRoom(i);return views[i]},
    limit(i,p){
      const [x0,x1,z0,z1]=bounds[i]
      p.x=max(x0,min(x1,p.x));p.z=max(z0,min(z1,p.z))
    },
    update(i){selectRoom(i);return ''},
    animate(t){for(const fn of actors)fn(t)}
  }
}
