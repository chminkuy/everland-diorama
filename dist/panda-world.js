import * as T from './assets/three.module.min.js'
import {studio,tau,rng,sign,tiles} from './indoor-kit.js'

const {sin,cos,PI,max,min}=Math

// Sculpted articulated Giant Panda & Red Panda figures for close-up 1st-person viewing
function buildPanda(scale=1,sitting=true){
  const g=new T.Group()
  const white=new T.MeshLambertMaterial({color:0xf7f6f0})
  const black=new T.MeshLambertMaterial({color:0x1e2026})
  const bambooMat=new T.MeshLambertMaterial({color:0x66b848})
  const sphere=new T.SphereGeometry(1,16,12)

  function part(parent,mat,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
    const m=new T.Mesh(sphere,mat)
    m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz)
    m.castShadow=m.receiveShadow=true
    parent.add(m);return m
  }

  const torso=new T.Group();g.add(torso)
  if(sitting){
    part(torso,white,0,.56,0,.52,.58,.48,-.12,0,0)
    part(torso,black,0,.86,.02,.51,.22,.46,-.1,0,0)
    for(const s of [-1,1]){
      part(torso,black,s*.34,.22,.36,.19,.18,.34,.15,s*-.2,0)
    }
  }else{
    part(torso,white,0,.62,0,.44,.42,.68)
    part(torso,black,0,.66,.26,.45,.39,.25)
    for(const s of [-1,1]){
      part(torso,black,s*.26,.28,.34,.15,.28,.16)
      part(torso,black,s*.26,.28,-.36,.15,.28,.16)
    }
  }

  const head=new T.Group()
  head.position.set(0,sitting?1.18:.92,sitting?.16:.56)
  torso.add(head)
  part(head,white,0,0,0,.36,.33,.34)
  part(head,white,0,-.08,.28,.17,.14,.16)
  part(head,black,0,-.03,.41,.065,.048,.045)
  for(const s of [-1,1]){
    part(head,black,s*.27,.27,-.04,.125,.125,.075)
    part(head,black,s*.14,.05,.27,.095,.11,.05,0,0,s*-.35)
    part(head,white,s*.14,.06,.315,.024,.024,.02)
  }

  const rightArm=new T.Group()
  rightArm.position.set(.38,sitting?.88:.55,sitting?.14:.34)
  torso.add(rightArm)
  part(rightArm,black,.06,-.16,.24,.15,.15,.32,.3,0,0)
  if(sitting){
    const shoot=new T.Mesh(new T.CylinderGeometry(.032,.038,.85,8),bambooMat)
    shoot.position.set(-.08,-.05,.42);shoot.rotation.set(.35,0,.65)
    rightArm.add(shoot)
  }

  const leftArm=new T.Group()
  leftArm.position.set(-.38,sitting?.88:.55,sitting?.14:.34)
  torso.add(leftArm)
  part(leftArm,black,-.06,-.22,.22,.15,.15,.3,.45,0,0)

  g.scale.setScalar(scale)
  return {group:g,head,rightArm,leftArm,torso}
}

function buildRedPanda(){
  const g=new T.Group()
  const rust=new T.MeshLambertMaterial({color:0xc94e28})
  const dark=new T.MeshLambertMaterial({color:0x2b1d19})
  const cream=new T.MeshLambertMaterial({color:0xf7efe2})
  const sphere=new T.SphereGeometry(1,14,10)
  const add=(p,m,x,y,z,w,h,d)=>{
    const mesh=new T.Mesh(sphere,m);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);p.add(mesh);return mesh
  }
  add(g,rust,0,.26,0,.17,.16,.34)
  add(g,rust,0,.35,.32,.14,.13,.14)
  add(g,cream,0,.32,.43,.08,.07,.07)
  for(const s of [-1,1]){
    add(g,cream,s*.11,.45,.30,.055,.065,.03)
    add(g,dark,s*.10,.12,.19,.055,.12,.055)
    add(g,dark,s*.10,.12,-.19,.055,.12,.055)
  }
  const tail=new T.Group();tail.position.set(0,.26,-.32);g.add(tail)
  for(let i=0;i<5;i++){
    add(tail,i%2?dark:rust,0,-.02*i,-.09*i,.085,.085,.09)
  }
  return {group:g,tail}
}

export function createPandaWorld(){
  const scene=new T.Scene()
  scene.background=new T.Color(0xdcf0e4)
  scene.fog=new T.Fog(0xdcf0e4,18,68)

  const sun=new T.DirectionalLight(0xfff8e8,2.0)
  sun.position.set(12,24,14)
  const hemi=new T.HemisphereLight(0xf2fbff,0xc8dec0,1.65)
  scene.add(sun,hemi)

  const rooms=[], actors=[]
  const floorMat=tiles(0xd8cfc0,1.15)
  const turfMat=new T.MeshLambertMaterial({color:0x7bbd5c})
  const woodDeckMat=new T.MeshLambertMaterial({color:0xa87952})

  // Room 0: 대나무 맞이길 (Welcome Bamboo Atrium)
  {
    const g=new T.Group();rooms.push(g);scene.add(g)
    const floor=new T.Mesh(new T.PlaneGeometry(18,16),floorMat);floor.rotation.x=-PI/2;g.add(floor)
    const s=studio(g), r=rng(101)
    // Circular skylight timber ribs & warm atrium walls
    for(let i=0;i<16;i++){
      const a=i*tau/16, x=sin(a)*8.2, z=cos(a)*8.2
      if(z>6.2&&Math.abs(x)<3.2)continue
      s.box(0xf3ede0,x,3.2,z,3.4,6.4,.45,a)
      s.beam(0x8c6240,[x,6.2,z],[sin(a)*2.5,7.8,cos(a)*2.5],.16)
    }
    s.rod(0xe9f8ff,0,7.85,0,2.7,.12,'lamp')
    // Central bamboo island planter
    s.rod(0xc8b89e,0,.42,-1.5,3.2,.84)
    s.rod(0x6eb352,0,.86,-1.5,2.95,.08)
    for(let i=0;i<22;i++){
      const a=r()*tau, d=.4+r()*2.2
      s.bamboo(sin(a)*d,-1.5+cos(a)*d,4.5+r()*2.4,.85)
    }
    sign(g,'판다월드','PANDA WORLD · 바오 가족의 대나무 숲',4.8,0,4.2,-7.6,0,'#1c4a32','#ffffff','#a9f0b8')
    s.person(-2.3,1.8,.35,0xe85d68,1,true)
    s.person(2.5,2.2,-.45,0x3a78b8,.98,false)
    s.person(1.9,2.4,-.35,0xf4be42,.68,false)
    s.finish()
  }

  // Room 1: 실내 방사장 (Indoor Bao Family Habitat)
  {
    const g=new T.Group();rooms.push(g);scene.add(g)
    // Visitor gallery (z: 1..6.5) + Habitat meadow (z: -9..1)
    const gallery=new T.Mesh(new T.PlaneGeometry(22,7),floorMat)
    gallery.rotation.x=-PI/2;gallery.position.z=3.8;g.add(gallery)
    const meadow=new T.Mesh(new T.PlaneGeometry(22,12),turfMat)
    meadow.rotation.x=-PI/2;meadow.position.set(0,.15,-3.2);g.add(meadow)

    const s=studio(g), r=rng(202)
    // Low stone wall + crystal clear viewing glass
    s.box(0x8f8578,0,.48,.75,20,.96,.38)
    s.box(0xdaf4ff,0,1.75,.75,19.6,1.65,.06,0,'glass')
    // Back mural wall & skylight ceiling
    s.box(0xd9ebd8,0,4.2,-9.1,22,8.4,.4)
    for(let i=-4;i<=4;i++)s.box(0xf4fbf7,i*2.2,7.8,-2,1.5,.12,11,0,'lamp')
    // Timber climbing deck, ice rock & waterfall boulders
    s.box(0x9c6e46,-3.2,1.35,-3.4,3.8,.28,2.6,.12)
    for(const dx of [-4.8,-1.6])for(const dz of [-4.4,-2.4])s.rod(0x7c5436,dx,.68,dz,.18,1.35)
    s.beam(0x8a5f3c,[-1.3,.2,-2.2],[-1.5,1.35,-3.2],.22)
    for(let i=0;i<8;i++)s.rock(0x93989c,5.2+(r()-.5)*3.2,.6+r()*.8,-5.2+(r()-.5)*2.5,1.3+r(),.9+r()*.7,1.2+r())
    s.box(0xbfefff,5.1,1.35,-4.4,1.1,2.2,.4,0,'lamp') // cascading stream
    s.rock(0xe9f6fc,1.6,.42,-2.2,1.35,.45,1.15) // cooling ice rock!
    for(let i=0;i<34;i++){
      const bx=-8.5+r()*17, bz=-8.2+r()*4.2
      if(bx>-8.6&&bx<-3.6)continue
      s.bamboo(bx,bz,4.8+r()*2.6,.15)
    }

    sign(g,'바오 가족 실내 방사장','시원한 얼음 바위와 대나무 만찬',4.2,-6.2,4.8,-8.85,0)
    s.person(-3.4,2.1,.08,0xf2bc46,1,true)
    s.person(.8,1.9,-.12,0x4988c4,1.02,true)
    s.person(1.45,2.05,-.18,0xef7c96,.66,false)
    s.finish()

    // Adult Panda eating bamboo + Parent on deck + Twin Cubs playing!
    const eater=buildPanda(1.08,true)
    eater.group.position.set(1.5,.38,-2.1);eater.group.rotation.y=-.25
    g.add(eater.group)

    const lounger=buildPanda(1.02,true)
    lounger.group.position.set(-3.2,1.49,-3.3);lounger.group.rotation.y=.32
    g.add(lounger.group)

    const cubA=buildPanda(.58,false)
    cubA.group.position.set(-1.2,.18,-2.8)
    g.add(cubA.group)

    const cubB=buildPanda(.56,true)
    cubB.group.position.set(-4.6,.18,-2.5);cubB.group.rotation.y=.75
    g.add(cubB.group)

    actors.push((t)=>{
      eater.rightArm.rotation.x=.24*sin(t*3.6)
      eater.head.rotation.x=.08*sin(t*3.6)+.06
      eater.head.rotation.y=-.15+.12*sin(t*.9)
      lounger.head.rotation.y=.25*sin(t*.75)
      lounger.leftArm.rotation.z=-.18*sin(t*1.5)
      cubA.group.position.x=-1.2+sin(t*.85)*.85
      cubA.group.position.z=-2.8+cos(t*.85)*.55
      cubA.group.rotation.y=atan2(cos(t*.85),-sin(t*.85))
      cubB.torso.rotation.z=.16*sin(t*2.3)
    })
  }

  function atan2(y,x){return Math.atan2(y,x)}

  // Room 2: 야외 대나무원 (Sunlit Outdoor Panda Garden)
  {
    const g=new T.Group();rooms.push(g);scene.add(g)
    const deck=new T.Mesh(new T.PlaneGeometry(20,6),woodDeckMat)
    deck.rotation.x=-PI/2;deck.position.z=4.0;g.add(deck)
    const garden=new T.Mesh(new T.PlaneGeometry(28,18),turfMat)
    garden.rotation.x=-PI/2;garden.position.set(0,-.15,-5.5);g.add(garden)

    const s=studio(g), r=rng(303)
    s.box(0x7c5638,0,.55,1.15,19,.14,.18)
    for(let x=-9;x<=9;x+=1.8)s.rod(0x7c5638,x,.52,1.15,.06,1.05)
    s.box(0xd8f4ff,0,1.25,1.05,18.8,1.2,.05,0,'glass')

    // Multi-tier outdoor timber playground & pond
    s.box(0x9a6b43,.5,1.6,-4.2,4.4,.26,3.2,-.08)
    for(const dx of [-1.4,2.4])for(const dz of [-5.5,-2.9])s.rod(0x744c2e,dx,.75,dz,.2,1.75)
    s.beam(0x885c3a,[-3.2,-.1,-3.2],[-1.2,1.6,-4.0],.26)
    s.rod(0x52b6cc,-4.8,-.08,-3.6,2.4,.08)
    for(let i=0;i<45;i++){
      const a=PI*(.08+.84*r()), d=6.8+r()*5.5
      s.bamboo(cos(a)*d*1.3,-1-sin(a)*d,5.5+r()*3.2,-.15)
    }
    sign(g,'야외 대나무 정원','햇살 아래 나무 타워와 시냇물',3.8,6.8,2.6,-6.8,-.35)
    s.person(-2.8,2.4,.15,0x3982b8,1,true)
    s.person(3.1,2.5,-.25,0xe66c55,.96,false)
    s.finish()

    const climber=buildPanda(1.05,true)
    climber.group.position.set(.6,1.74,-4.1)
    g.add(climber.group)

    const walker=buildPanda(.96,false)
    walker.group.position.set(4.2,-.12,-3.4)
    g.add(walker.group)

    actors.push((t)=>{
      climber.rightArm.rotation.z=.35+.28*sin(t*2.4)
      climber.head.rotation.y=.22*sin(t*1.1)
      const a=t*.45
      walker.group.position.x=3.8+cos(a)*1.9
      walker.group.position.z=-3.5+sin(a)*1.1
      walker.group.rotation.y=-a
    })
  }

  // Room 3: 레서판다 숲 (Red Panda Canopy Walk)
  {
    const g=new T.Group();rooms.push(g);scene.add(g)
    const deck=new T.Mesh(new T.PlaneGeometry(16,6),woodDeckMat)
    deck.rotation.x=-PI/2;deck.position.z=3.4;g.add(deck)
    const forest=new T.Mesh(new T.PlaneGeometry(22,14),turfMat)
    forest.rotation.x=-PI/2;forest.position.set(0,-.1,-3.8);g.add(forest)

    const s=studio(g), r=rng(404)
    s.box(0x886244,0,.52,.8,15.5,.98,.22)
    // Twin tree towers connected by an overhead suspension log bridge!
    for(const tx of [-4.2,4.2]){
      s.rod(0x6e4b33,tx,1.9,-2.8,.48,4.0)
      s.rod(0x9b6e48,tx,2.65,-2.8,1.35,.18)
      s.ball(0x5ca848,tx,4.4,-2.8,2.4,1.6,2.2)
    }
    s.beam(0x8c603c,[-4.0,2.68,-2.8],[4.0,2.68,-2.8],.22)
    for(let i=0;i<28;i++)s.bamboo(-8+r()*16,-7.5+r()*4.2,4.8+r()*2.5,-.1)
    sign(g,'레서판다 숲','나무다리를 건너는 귀여운 레서판다',3.6,0,3.8,-6.8,0)
    s.person(1.8,2.1,-.1,0xd95f76,.95,true)
    s.finish()

    const redA=buildRedPanda()
    g.add(redA.group)
    const redB=buildRedPanda()
    redB.group.position.set(-4.1,2.74,-2.6);redB.group.rotation.y=.5
    g.add(redB.group)

    actors.push((t)=>{
      const u=sin(t*.65)
      redA.group.position.set(u*3.1,2.74,-2.8)
      redA.group.rotation.y=cos(t*.65)>=0?PI/2:-PI/2
      redA.tail.rotation.y=.28*sin(t*3.4)
      redB.tail.rotation.x=.18*sin(t*2.2)
    })
  }

  const views=[
    [0,1.65,5.2,0,-.03,68],
    [-.4,1.65,4.1,0,-.06,66],
    [0,1.65,4.6,0,-.04,68],
    [0,1.65,3.8,0,.08,68]
  ]
  const bounds=[
    [-6.2,6.2,1.6,5.8],
    [-8.2,8.2,1.6,5.8],
    [-7.8,7.8,1.9,5.8],
    [-6.0,6.0,1.5,5.2]
  ]

  function selectRoom(i){
    rooms.forEach((g,idx)=>{g.visible=idx===i})
    const outdoor=i>=2
    scene.background.setHex(outdoor?0xc6e6f8:0xdcf0e4)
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
