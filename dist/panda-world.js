import * as T from './assets/three.module.min.js'
import {studio,tau,rng,sign,tiles} from './indoor-kit.js'
import {createWildlifeKit} from './everland-wildlife.js'

const {sin,cos,PI,max,min,atan2}=Math

export function createPandaWorld(){
  const scene=new T.Scene()
  scene.background=new T.Color(0xdcf0e4)
  scene.fog=new T.Fog(0xdcf0e4,18,68)

  const sun=new T.DirectionalLight(0xfff8e8,2.05)
  sun.position.set(12,24,14)
  const hemi=new T.HemisphereLight(0xf2fbff,0xc8dec0,1.65)
  scene.add(sun,hemi)

  const wild=createWildlifeKit(T)
  const rooms=[], actors=[]
  const floorMat=tiles(0xd8cfc0,1.15)
  const turfMat=new T.MeshLambertMaterial({color:0x7bbd5c})
  const woodDeckMat=new T.MeshLambertMaterial({color:0xa87952})

  // Room 0: 대나무 맞이길 (Welcome Bamboo Atrium)
  {
    const g=new T.Group();rooms.push(g);scene.add(g)
    const floor=new T.Mesh(new T.PlaneGeometry(18,16),floorMat);floor.rotation.x=-PI/2;g.add(floor)
    const s=studio(g), r=rng(101)
    for(let i=0;i<16;i++){
      const a=i*tau/16, x=sin(a)*8.2, z=cos(a)*8.2
      if(z>6.2&&Math.abs(x)<3.2)continue
      s.box(0xf3ede0,x,3.2,z,3.4,6.4,.45,a)
      s.beam(0x8c6240,[x,6.2,z],[sin(a)*2.5,7.8,cos(a)*2.5],.16)
    }
    s.rod(0xe9f8ff,0,7.85,0,2.7,.12,'lamp')
    s.rod(0xc8b89e,0,.42,-1.5,3.2,.84)
    s.rod(0x6eb352,0,.86,-1.5,2.95,.08)
    for(let i=0;i<22;i++){
      const a=r()*tau, d=.4+r()*2.2
      s.bamboo(sin(a)*d,-1.5+cos(a)*d,4.5+r()*2.4,.85)
    }
    // Welcome Giant Panda topiary statue in center planter
    const statue=wild.createSingle('pandaSit',.95)
    statue.position.set(0,.88,-.1)
    g.add(statue)

    sign(g,'판다월드','PANDA WORLD · 바오 가족의 대나무 숲',4.8,0,4.2,-7.6,0,'#1c4a32','#ffffff','#a9f0b8')
    s.person(-2.3,1.8,.35,0xe85d68,1,true)
    s.person(2.5,2.2,-.45,0x3a78b8,.98,false)
    s.person(1.9,2.4,-.35,0xf4be42,.68,false)
    s.finish()
  }

  // Room 1: 바오 실내 방사장 (Indoor Bao Family Habitat)
  {
    const g=new T.Group();rooms.push(g);scene.add(g)
    const gallery=new T.Mesh(new T.PlaneGeometry(22,7),floorMat)
    gallery.rotation.x=-PI/2;gallery.position.z=3.8;g.add(gallery)
    const meadow=new T.Mesh(new T.PlaneGeometry(22,12),turfMat)
    meadow.rotation.x=-PI/2;meadow.position.set(0,.15,-3.2);g.add(meadow)

    const s=studio(g), r=rng(202)
    s.box(0x8f8578,0,.48,.75,20,.96,.38)
    s.box(0xdaf4ff,0,1.75,.75,19.6,1.65,.06,0,'glass')
    s.box(0xd9ebd8,0,4.2,-9.1,22,8.4,.4)
    for(let i=-4;i<=4;i++)s.box(0xf4fbf7,i*2.2,7.8,-2,1.5,.12,11,0,'lamp')
    s.box(0x9c6e46,-3.2,1.35,-3.4,3.8,.28,2.6,.12)
    for(const dx of [-4.8,-1.6])for(const dz of [-4.4,-2.4])s.rod(0x7c5436,dx,.68,dz,.18,1.35)
    s.beam(0x8a5f3c,[-1.3,.2,-2.2],[-1.5,1.35,-3.2],.22)
    for(let i=0;i<8;i++)s.rock(0x93989c,5.2+(r()-.5)*3.2,.6+r()*.8,-5.2+(r()-.5)*2.5,1.3+r(),.9+r()*.7,1.2+r())
    s.box(0xbfefff,5.1,1.35,-4.4,1.1,2.2,.4,0,'lamp')
    s.rock(0xe9f6fc,1.6,.42,-2.2,1.35,.45,1.15)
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

    const eater=wild.createSingle('pandaSit',1.06)
    eater.position.set(1.55,.46,-2.15);eater.rotation.y=-.22
    g.add(eater)

    const lounger=wild.createSingle('pandaSit',1.02)
    lounger.position.set(-3.2,1.49,-3.35);lounger.rotation.y=.28
    g.add(lounger)

    const cubA=wild.createSingle('pandaWalk',.62)
    cubA.position.set(-1.1,.15,-2.7)
    g.add(cubA)

    const cubB=wild.createSingle('pandaSit',.58)
    cubB.position.set(-4.6,.15,-2.5);cubB.rotation.y=.65
    g.add(cubB)

    actors.push((t)=>{
      cubA.position.x=-1.1+sin(t*.85)*.85
      cubA.position.z=-2.7+cos(t*.85)*.55
      cubA.rotation.y=atan2(cos(t*.85)*.85,-sin(t*.85)*.55)
    })
  }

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

    const climber=wild.createSingle('pandaSit',1.05)
    climber.position.set(.6,1.74,-4.1)
    g.add(climber)

    const walker=wild.createSingle('pandaWalk',.96)
    walker.position.set(3.8,-.14,-3.4)
    g.add(walker)

    actors.push((t)=>{
      const a=t*.45
      walker.position.x=3.8+cos(a)*1.9
      walker.position.z=-3.5+sin(a)*1.1
      walker.rotation.y=atan2(-sin(a)*1.9,cos(a)*1.1)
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

    const redA=wild.createSingle('redPanda',1.15)
    g.add(redA)
    const redB=wild.createSingle('redPanda',1.1)
    redB.position.set(-4.1,2.75,-2.55);redB.rotation.y=.5
    g.add(redB)

    actors.push((t)=>{
      const u=sin(t*.65)
      redA.position.set(u*3.0,2.78,-2.8)
      redA.rotation.y=cos(t*.65)>=0?PI/2:-PI/2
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
    animate(t){
      wild.update(t)
      for(const fn of actors)fn(t)
    }
  }
}
