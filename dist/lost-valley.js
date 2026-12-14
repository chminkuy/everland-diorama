import * as T from './assets/three.module.min.js'
import {studio,rng,sign,tiles} from './indoor-kit.js'
import {createWildlifeKit} from './everland-wildlife.js'

const {PI,max,min}=Math

export function createLostValley(){
  const scene=new T.Scene()
  scene.background=new T.Color(0xc4e5f7)
  scene.fog=new T.Fog(0xd8ecfa,24,95)

  const sun=new T.DirectionalLight(0xfff3dc,2.15)
  sun.position.set(-18,28,16)
  const hemi=new T.HemisphereLight(0xf0f8ff,0xdcc296,1.6)
  scene.add(sun,hemi)

  const wild=createWildlifeKit(T)
  const rooms=[]
  const sandMat=new T.MeshLambertMaterial({color:0xd8bc8c})
  const deckMat=tiles(0xb8966e,1.1)
  const waterMat=new T.MeshLambertMaterial({color:0x2ba4ba})

  function addSafariDeck(s,w=12,zFront=1.1,amphibious=false){
    s.box(amphibious?0xeab83e:0x8a6240,0,.44,zFront,w,.84,.22)
    s.box(0x5c4330,0,.9,zFront,w+.2,.09,.28)
    for(const sx of [-w*.46,w*.46])s.beam(0x5c4330,[sx,.9,zFront],[sx,3.55,zFront+.5],.11)
    s.box(0xf7efe0,0,3.62,zFront+3.1,w+.4,.14,3.6)
  }

  // Room 0: 탐험 베이스캠프
  {
    const g=new T.Group();rooms.push(g);scene.add(g)
    const floor=new T.Mesh(new T.PlaneGeometry(20,16),deckMat);floor.rotation.x=-PI/2;g.add(floor)
    const s=studio(g)
    for(const sx of [-8.8,8.8])s.box(0xd9c29c,sx,2.6,0,.5,5.2,15)
    s.box(0xc9ab7e,0,2.6,-7.4,18,5.2,.5)
    for(let z=-6;z<=6;z+=3)s.beam(0x745034,[-8.8,4.9,z],[8.8,4.9,z],.22)
    s.box(0xf0be3d,0,1.25,-3.2,2.7,1.45,6.4,PI/2)
    s.box(0xfaf4e6,0,2.75,-3.2,2.8,.22,5.8,PI/2)
    for(const dx of [-2.1,2.1])for(const dz of [-4.45,-1.95])s.rod(0x23272e,dx,.56,dz,.56,.36)
    sign(g,'로스트밸리 베이스캠프','LOST VALLEY · 수륙양용 사파리 탐험',4.8,0,3.9,-7.05,0,'#4a331f','#fff9eb','#f5c96b')
    s.person(-2.6,1.6,.2,0x5a8f49,1.02,false)
    s.person(2.2,2.1,-.3,0xe86452,.98,true)
    s.finish()
  }

  // Room 1: 바위 협곡 도하 (Sculpted Flamingos & Canyon Waterfalls)
  {
    const g=new T.Group();rooms.push(g);scene.add(g)
    const river=new T.Mesh(new T.PlaneGeometry(44,36),waterMat)
    river.rotation.x=-PI/2;river.position.set(0,-.35,-8);g.add(river)
    const deck=new T.Mesh(new T.PlaneGeometry(11,5.2),deckMat)
    deck.rotation.x=-PI/2;deck.position.z=3.4;g.add(deck)

    const s=studio(g), r=rng(505)
    addSafariDeck(s,10.5,1.0,true)
    for(let i=0;i<18;i++){
      const side=i%2?-1:1, x=side*(8.5+r()*7), z=-2-r()*18, h=6+r()*8
      s.rock(0xc69463,x,h*.42,z,4.2+r()*2.5,h*.65,3.8+r()*2)
    }
    s.box(0xdff8ff,-9.2,3.4,-11.5,1.6,7.2,.6,.3,'lamp')
    sign(g,'바위 협곡 수륙양용 도하','물길을 가르며 만나는 홍학과 협곡 폭포',3.8,6.2,2.4,-7.5,-.32,'#4a331f','#fff9eb','#f5c96b')
    s.finish()

    const flock=[]
    for(let i=0;i<12;i++){
      flock.push([-5.2+i*.95+(r()-.5)*.4,-.32,-3.2-r()*4.2,r()*PI*2,.94+r()*.16,1])
    }
    wild.createHerd(g,'flamingo',flock)
  }

  // Room 2: 코끼리 · 백호 오아시스 (Sculpted Elephants & Striped White Tigers)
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
    for(let i=-3;i<=3;i++){
      s.rod(0xb8a88e,i*2.8,2.2,-12.5,.46,4.6)
      if(i<3)s.box(0xc2b298,i*2.8+1.4,4.6,-12.5,3.0,.55,.9)
    }
    for(let i=0;i<7;i++)s.rock(0xb8936a,5.2+r()*4,.9+r()*.8,-5.5-r()*4,2.2,1.2,2.0)
    s.finish()

    wild.createHerd(g,'elephant',[
      [-2.5,-.14,-4.5,.34,1.06,1],
      [.9,-.14,-5.9,-.28,.78,.96]
    ])
    wild.createHerd(g,'tiger',[
      [5.5,1.55,-5.4,-.45,1.05,1],
      [7.1,1.32,-4.7,-.22,.96,1]
    ])
  }

  // Room 3: 기린 초원 교감 (Voronoi Reticulated Giraffes & Striped Zebras!)
  {
    const g=new T.Group();rooms.push(g);scene.add(g)
    const savanna=new T.Mesh(new T.PlaneGeometry(44,34),sandMat)
    savanna.rotation.x=-PI/2;savanna.position.set(0,-.1,-8);g.add(savanna)
    const deck=new T.Mesh(new T.PlaneGeometry(13,5.5),deckMat)
    deck.rotation.x=-PI/2;deck.position.z=3.5;g.add(deck)

    const s=studio(g)
    addSafariDeck(s,12.5,1.0,false)
    for(const [ax,az,h] of [[-6.5,-7.5,5.8],[6.2,-8.8,6.2],[.5,-13.5,6.5]]){
      s.rod(0x6e4d36,ax,h*.5,az,.28,h)
      s.ball(0x6da844,ax,h+.3,az,3.6,.85,3.4)
    }
    s.person(-3.2,2.1,.15,0xf2be44,.98,true)
    s.finish()

    wild.createHerd(g,'giraffe',[
      [1.1,-.1,-3.1,-.36,1.0,1],
      [4.9,-.1,-6.4,-.68,.94,.97],
      [-2.2,-.1,-9.4,.42,.92,.95]
    ])
    wild.createHerd(g,'zebra',[
      [-4.6,-.1,-5.8,.48,1.0,1],
      [-3.0,-.1,-7.2,.24,.94,1]
    ])
  }

  // Room 4: 사자 바위 전망대 (Sculpted Pride Rock Lions & White Rhinos)
  {
    const g=new T.Group();rooms.push(g);scene.add(g)
    const savanna=new T.Mesh(new T.PlaneGeometry(44,34),sandMat)
    savanna.rotation.x=-PI/2;savanna.position.set(0,-.1,-8);g.add(savanna)
    const deck=new T.Mesh(new T.PlaneGeometry(12,5.5),deckMat)
    deck.rotation.x=-PI/2;deck.position.z=3.5;g.add(deck)

    const s=studio(g)
    addSafariDeck(s,11.5,1.0,false)
    s.rock(0xb88f64,-1.2,.85,-5.4,3.6,1.15,2.8)
    s.rock(0xc69d70,1.1,1.35,-6.2,2.9,1.6,2.5)
    sign(g,'사자 바위 전망대','초원의 왕 사자 가족과 흰코뿔소',3.8,-6.2,2.4,-7.6,.28,'#4a331f','#fff9eb','#f5c96b')
    s.finish()

    const king=wild.createSingle('lionMale',1.12)
    king.position.set(1.0,2.55,-6.0);king.rotation.y=-.18
    g.add(king)

    wild.createHerd(g,'lioness',[
      [-1.3,1.68,-5.2,.32,1.04,1],
      [2.8,-.1,-5.4,-.45,1.0,.97]
    ])
    wild.createHerd(g,'rhino',[
      [-5.1,-.1,-5.2,.42,1.05,1],
      [-6.8,-.1,-7.4,.18,.88,.95]
    ])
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
    animate(t){wild.update(t)}
  }
}
