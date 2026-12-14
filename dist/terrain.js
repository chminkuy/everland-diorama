import * as T from './assets/three.module.min.js'
import {plant} from './trees.js'

const {sin,cos,atan2,hypot,PI,min,max,floor}=Math
const v=(x,z)=>new T.Vector2(x,z)

function randomSequence(seed){
  return ()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
}

function inPoly(x,z,poly){
  let inside=false
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [xi,zi]=poly[i],[xj,zj]=poly[j]
    if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))inside=!inside
  }
  return inside
}

function clipHalf(poly,nx,nz,c){
  if(!poly.length)return []
  const out=[]
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length]
    const da=nx*a[0]+nz*a[1]-c,db=nx*b[0]+nz*b[1]-c
    if(da<=0){
      out.push(a)
      if(db>0){const t=da/(da-db);out.push([+(a[0]+(b[0]-a[0])*t).toFixed(2),+(a[1]+(b[1]-a[1])*t).toFixed(2)])}
    }else if(db<=0){
      const t=da/(da-db);out.push([+(a[0]+(b[0]-a[0])*t).toFixed(2),+(a[1]+(b[1]-a[1])*t).toFixed(2)])
    }
  }
  return out.length>=3?out:[]
}

function polyArea2(poly){
  let a=0
  for(let i=0;i<poly.length;i++){
    const [x1,z1]=poly[i],[x2,z2]=poly[(i+1)%poly.length]
    a+=x1*z2-z1*x2
  }
  return Math.abs(a)*.5
}

function subtractBox(poly,x0,x1,z0,z1){
  let minX=1e9,maxX=-1e9,minZ=1e9,maxZ=-1e9
  for(const [x,z] of poly){minX=min(minX,x);maxX=max(maxX,x);minZ=min(minZ,z);maxZ=max(maxZ,z)}
  if(maxX<=x0||minX>=x1||maxZ<=z0||minZ>=z1)return [poly]
  const north=clipHalf(poly,0,1,z0)
  const south=clipHalf(poly,0,-1,-z1)
  const mid=clipHalf(clipHalf(poly,0,-1,-z0),0,1,z1)
  const west=clipHalf(mid,1,0,x0)
  const east=clipHalf(mid,-1,0,-x1)
  return [north,south,west,east].filter(p=>p.length>=3&&polyArea2(p)>=36)
}

// Shared footprint & village shopfront-bay preprocessor so terrain.js and everland-facades.js
// match 100% on realistic 1–2.5 story heights (4.2–8.2m), stepped bay rooflines, and bay widths (7–12m).
const PLAZA_CLEAR_BOXES=[
  [-44,8,-235,-184],    // Magic Tree open circular plaza (-18, -210, >=24m clearance)
  [-35,19,-354,-342],   // Global Fair Main Entrance Gate (-8, -348)
  [-236,-160,94,146],   // Rose Garden parterre & Rose Castle Gazebo (-198, 122)
  [-88,-56,-162,-137],  // Panda World Welcome Giant Panda entrance forecourt (-74, -148)
  [-58,-37,-132,-110]   // Outdoor Panda bamboo garden (-50, -121)
]

function hash01(seed){
  let x=Math.imul(seed^0x9e3779b9,1664525)+1013904223>>>0
  x^=x>>>15;x=Math.imul(x,0x85ebca6b)>>>0;x^=x>>>13
  return (x>>>0)/4294967296
}

function villageBaseHeight(zone,area,cx,cz,seed){
  // Panda World central pavilion tucks cleanly under its 7.6m bamboo roof ring
  if(hypot(cx+69,cz+128)<28)return 7.1
  const u=hash01(seed*17+3)
  // Intimate 1-story kiosks & cottages
  if(area<105)return 4.2+u*1.25
  // Medium village shops & cafés (1.5 to 2 stories)
  if(area<390){
    return (zone===2||zone===4)?4.5+u*1.85:4.9+u*2.25
  }
  // Larger village retail wings capped to realistic 1.5–2.5 story theme-park scale (5.2–8.1m)
  return (zone===2||zone===4)?5.2+u*1.95:5.7+u*2.35
}

export function prepareBuildings(map){
  if(map._cleanBuildings)return map._cleanBuildings
  const rawList=[]
  for(const [h,zone,p] of map.buildings){
    if(p.some(([qx,qz])=>qx>-205&&qx<36&&qz>186&&qz<286))continue
    let polys=[p]
    for(const [x0,x1,z0,z1] of PLAZA_CLEAR_BOXES){
      polys=polys.flatMap(poly=>subtractBox(poly,x0,x1,z0,z1))
    }
    for(const poly of polys)rawList.push([h,zone,poly])
  }

  const out=[]
  for(let id=0;id<rawList.length;id++){
    const [,zone,rawPoly]=rawList[id]
    if(rawPoly.length<3)continue
    let pts=rawPoly.map(([x,z])=>[x,z])
    const v2=pts.map(a=>v(...a))
    if(T.ShapeUtils.isClockWise(v2))pts.reverse()
    const area=polyArea2(pts)
    if(area<24)continue
    let cx=0,cz=0,r=0,span=0
    for(let i=0;i<pts.length;i++){
      const [ax,az]=pts[i],[bx,bz]=pts[(i+1)%pts.length]
      cx+=ax/pts.length;cz+=az/pts.length
      span=max(span,hypot(bx-ax,bz-az))
    }
    for(const [ax,az] of pts)r=max(r,hypot(ax-cx,az-cz))
    const bSeed=(id*131+Math.round((cx+2400)*7)+Math.round((cz+2400)*13)+911)>>>0
    const baseH=+villageBaseHeight(zone,area,cx,cz,bSeed).toFixed(2)
    const isPanda=hypot(cx+69,cz+128)<28

    const edges=[]
    let minH=baseH,maxH=baseH
    for(let i=0;i<pts.length;i++){
      const [x1,z1]=pts[i],[x2,z2]=pts[(i+1)%pts.length]
      const l=hypot(x2-x1,z2-z1)
      if(l<.45)continue
      // dx,dz from pt[i] -> pt[i+1]; outward unit normal in (X,Z) is (dz/l, -dx/l)
      const ux=(x2-x1)/l,uz=(z2-z1)/l
      const nBays=l>16?max(2,Math.round(l/9.2)):1
      const weights=[]
      let wSum=0
      for(let m=0;m<nBays;m++){
        const w=nBays===1?1:.76+.48*hash01(bSeed+i*53+m*19+1)
        weights.push(w);wSum+=w
      }
      const bays=[]
      let acc=0
      for(let m=0;m<nBays;m++){
        const u0=acc/wSum,u1=(acc+weights[m])/wSum
        acc+=weights[m]
        const bw=l*(u1-u0)
        const sBay=bSeed+i*97+m*37
        let bayH=baseH
        if(!isPanda){
          if(nBays>1){
            // Distinct stepped village shopfront heights (±0.8..1.35m) along long walls
            const step=(hash01(sBay+5)-.46)*2.4
            bayH=min(8.35,max(4.2,+(baseH+step).toFixed(2)))
          }else if(pts.length>6&&l>8){
            bayH=min(8.35,max(4.2,+(baseH+(hash01(sBay+7)-.5)*.95).toFixed(2)))
          }
        }
        minH=min(minH,bayH);maxH=max(maxH,bayH)
        const pitch=+(2.7+hash01(sBay+11)*1.4).toFixed(2) // 2.7m - 4.1m varied window pitch
        const cols=max(1,Math.round(bw/pitch))
        const floors=bayH<5.45?1:2
        const winStyle=floor(hash01(sBay+17)*4) // 0 arched, 1 casement, 2 narrow gallery, 3 boutique display
        const wallIdx=floor(hash01(sBay+23)*8)
        const roofIdx=floor(hash01(sBay+29)*5)
        const roofKind=isPanda?2:(nBays>1?floor(hash01(sBay+31)*3):(area<340?1:2))
        const ax=x1+(x2-x1)*u0,az=z1+(z2-z1)*u0
        const bx=x1+(x2-x1)*u1,bz=z1+(z2-z1)*u1
        bays.push({
          m,u0,u1,ax,az,bx,bz,sx:(ax+bx)*.5,sz:(az+bz)*.5,
          bw,bayH,pitch,cols,floors,winStyle,wallIdx,roofIdx,roofKind,seed:sBay
        })
      }
      edges.push({i,x1,z1,x2,z2,l,ux,uz,bays})
    }
    out.push({id,h:baseH,minH,maxH,zone,p:pts,cx,cz,r,span,area,edges,seed:bSeed})
  }
  map._cleanBuildings=out
  return out
}

export function createTerrain(scene,map,mobile){
  const rnd=randomSequence(7719)
  const pick=a=>a[floor(rnd()*a.length)]
  const night={value:0},snow={value:0}
  const parkFootprints=prepareBuildings(map)
  const occludeRay={
    cameraPos:new T.Vector3(),
    aimPos:new T.Vector3(),
    active:{value:0},
    set(cam,aim,active){
      this.cameraPos.copy(cam)
      this.aimPos.copy(aim)
      this.active.value=active
    }
  }

  const {n:N,size,h:grid}=map.dem
  const half=size/2, step=size/(N-1)

  // Carve real depressed beds for all ponds, rivers, fountain & splash basins
  const pools=[
    ...map.waters.map(w=>({pts:w.pts,y:w.y})),
    {pts:[[-316,104],[-288,104],[-288,129],[-316,129]],y:1.72},
    {pts:[[-482,-196],[-444,-196],[-444,-168],[-482,-168]],y:28.18}
  ]
  for(let j=0;j<N;j++){
    const z=-half+j*step
    for(let i=0;i<N;i++){
      const x=-half+i*step
      for(const pool of pools){
        if(inPoly(x,z,pool.pts))grid[j][i]=min(grid[j][i],pool.y-.9)
      }
    }
  }

  // Exact triangle barycentric height matching the rendered ground BufferGeometry
  function heightAt(x,z){
    const u=max(0,min(N-1.0001,(x+half)/step))
    const w=max(0,min(N-1.0001,(z+half)/step))
    const i=floor(u),j=floor(w),fx=u-i,fz=w-j
    const h00=grid[j][i],h10=grid[j][i+1],h01=grid[j+1][i],h11=grid[j+1][i+1]
    return fx+fz<=1?h00+fx*(h10-h00)+fz*(h01-h00):h11+(1-fx)*(h01-h11)+(1-fz)*(h10-h11)
  }

  function slopeAt(x,z){
    const d=4.5
    const dx=(heightAt(x+d,z)-heightAt(x-d,z))/(2*d)
    const dz=(heightAt(x,z+d)-heightAt(x,z-d))/(2*d)
    return hypot(dx,dz)
  }

  // Build 3D valley terrain mesh
  const posArr=new Float32Array(N*N*3),uvArr=new Float32Array(N*N*2), indices=[]
  for(let j=0;j<N;j++){
    const z=-half+j*step
    for(let i=0;i<N;i++){
      const x=-half+i*step, k=j*N+i
      posArr[k*3]=x;posArr[k*3+1]=grid[j][i];posArr[k*3+2]=z
      uvArr[k*2]=x/size+.5;uvArr[k*2+1]=.5-z/size
    }
  }
  for(let j=0;j<N-1;j++){
    for(let i=0;i<N-1;i++){
      const a=j*N+i,b=a+1,c=a+N,d=c+1
      indices.push(a,c,b,b,c,d)
    }
  }
  const terrainGeo=new T.BufferGeometry()
  terrainGeo.setAttribute('position',new T.BufferAttribute(posArr,3))
  terrainGeo.setAttribute('uv',new T.BufferAttribute(uvArr,2))
  terrainGeo.setIndex(indices)
  terrainGeo.computeVertexNormals()

  // Outer surrounding skirt beyond 2.28 km so horizon blends seamlessly into distant mountains
  const surrounding=new T.Mesh(new T.PlaneGeometry(18000,18000),new T.MeshLambertMaterial({color:'#8db07c'}))
  surrounding.rotation.x=-PI/2;surrounding.position.y=-28;scene.add(surrounding)

  const detail=mobile?2048:4096
  const paper=document.createElement('canvas')
  paper.width=paper.height=detail
  const ctx=paper.getContext('2d',{alpha:false})
  const tex=new T.CanvasTexture(paper)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4

  const cleanWalk=[
    [8,-340],[-5,-275],[-18,-218],[-78,-188],[-145,-140],[-210,-95],[-285,-55],
    [-342,-5],[-348,46],[-365,74],[-366,118],[-362,158],[-302,162],[-238,158],
    [-198,142],[-152,96],[-105,22],[-58,-52],[-28,-128],[-12,-195],[8,-285]
  ]
  const walkCurve=new T.CatmullRomCurve3(cleanWalk.map(([x,z])=>new T.Vector3(x,heightAt(x,z),z)),true)
  walkCurve.arcLengthDivisions=1600
  const walkPts=walkCurve.getPoints(640).map(p=>[p.x,p.z])

  const paradeCurve=new T.CatmullRomCurve3(map.tracks.parade.map(([x,z])=>new T.Vector3(x,heightAt(x,z),z)),true)
  paradeCurve.arcLengthDivisions=1200
  const paradePts=paradeCurve.getPoints(420).map(p=>[p.x,p.z])

  function draw(s){
    const winter=s===3, fall=s===2, spring=s===0
    ctx.setTransform(detail/size,0,0,detail/size,detail/2,detail/2)
    ctx.lineJoin='round';ctx.lineCap='round'
    const paint=(pts,c,width=0,close=false)=>{
      if(!pts.length)return
      ctx.beginPath()
      pts.forEach(([x,z],i)=>i?ctx.lineTo(x,z):ctx.moveTo(x,z))
      if(close)ctx.closePath()
      if(width){ctx.lineWidth=width;ctx.strokeStyle=c;ctx.stroke()}
      else{ctx.closePath();ctx.fillStyle=c;ctx.fill()}
    }

    // 1. Mountain forest floor & subtle topographic contour bands
    ctx.fillStyle=['#92b874','#76a45b','#b29a68','#e6eef5'][s]
    ctx.fillRect(-half,-half,size,size)
    for(let j=0;j<N-1;j+=2){
      for(let i=0;i<N-1;i+=2){
        const x=-half+i*step, z=-half+j*step, sl=slopeAt(x,z), el=grid[j][i]
        if(sl>.35){
          ctx.fillStyle=winter?'#cfd9e288':'#8f7e6858'
          ctx.fillRect(x-step,z-step,step*2.2,step*2.2)
        }else if(el>55){
          ctx.fillStyle=winter?'#f4f8fc66':fall?'#c7884836':'#5e874926'
          ctx.fillRect(x-step,z-step,step*2.2,step*2.2)
        }
      }
    }

    // 2. Everland Park manicured turf inside boundary
    paint(map.boundary,['#a8ce82','#90c168','#c4b278','#eef3f8'][s])
    paint(map.boundary,winter?'#cfd9e2':'#7a9964',4,true)

    // 3. Themed Zone Plazas & Surfaces
    // Global Fair Main Plaza (warm cream mosaic & compass star)
    ctx.fillStyle=winter?'#e8ecef':'#efe4cf'
    ctx.beginPath();ctx.roundRect(-86,-362,152,190,26);ctx.fill()
    ctx.fillStyle=winter?'#d9e1e8':'#e2cbb0'
    ctx.beginPath();ctx.arc(-18,-210,32,0,PI*2);ctx.fill()
    ctx.strokeStyle=winter?'#c5d0da':'#c99d74';ctx.lineWidth=2.5;ctx.stroke()

    // American Adventure brick & charcoal street
    ctx.fillStyle=winter?'#dde4ea':'#d8bfb0'
    ctx.beginPath();ctx.roundRect(-265,-185,126,118,22);ctx.fill()

    // Magic Land storybook plaza & Carousel terrace
    ctx.fillStyle=winter?'#e4ebf0':'#ebd9c8'
    ctx.beginPath();ctx.roundRect(-442,-115,112,162,28);ctx.fill()

    // Zootopia Savannah & Lost Valley sandy ochre basin
    ctx.fillStyle=winter?'#e4e9ee':fall?'#d9be8c':'#dfCA9c'
    ctx.beginPath();ctx.roundRect(332,38,248,196,46);ctx.fill()
    // Safari dirt loop track
    paint(map.tracks.safari,winter?'#cbd3da':'#b99b6b',9.5,true)
    paint(map.tracks.safari,winter?'#dce3e8':'#cfaF7c',6.5,true)

    // Amazon Express lush river island
    ctx.fillStyle=winter?'#dfe8ec':'#7eab5e'
    ctx.beginPath();ctx.roundRect(148,36,176,84,32);ctx.fill()

    // Snow Buster Alpine slope (groomed white snow lanes in Winter, green alpine meadow otherwise)
    ctx.save();ctx.translate(-8,168);ctx.rotate(.62)
    ctx.fillStyle=winter?'#f8fbff':'#99c472'
    ctx.beginPath();ctx.roundRect(-78,-34,162,68,14);ctx.fill()
    if(winter){
      for(let lane=-24;lane<=24;lane+=12){
        ctx.strokeStyle='#b9d6ee';ctx.lineWidth=1.4
        ctx.beginPath();ctx.moveTo(-72,lane);ctx.lineTo(76,lane);ctx.stroke()
      }
      ctx.strokeStyle='#df5a4e';ctx.lineWidth=2.2;ctx.strokeRect(-74,-30,152,60)
    }
    ctx.restore()

    // 4. Four Seasons Garden & Rose Garden Versailles Parterre!
    ctx.fillStyle=winter?'#eceff2':'#f2e7d3'
    ctx.beginPath();ctx.roundRect(-382,62,258,128,18);ctx.fill()
    // Four symmetric floral parterres around (-302, 116)
    const bedColors=[
      ['#f25c8a','#ffbe3b','#e83f5b','#a25ce8'], // Spring Tulips
      ['#56ad57','#d93654','#74bf5e','#f06c88'], // Summer Roses & Lawn
      ['#e57c24','#f2b632','#c84b28','#d99b38'], // Fall Chrysanthemums & Harvest
      ['#f5f9fd','#dcebf7','#eef5fc','#d4e6f5']  // Winter Snow & Ice Illumination
    ][s]
    for(const sx of [-1,1]){
      for(const sz of [-1,1]){
        const bx=-302+sx*34, bz=116+sz*25
        ctx.fillStyle=winter?'#e4edf5':'#7ec065'
        ctx.beginPath();ctx.roundRect(bx-24,bz-16,48,32,6);ctx.fill()
        // Inner decorative floral ribbons
        for(let stripe=0;stripe<4;stripe++){
          ctx.fillStyle=bedColors[(stripe+(sx>0?1:0)+(sz>0?2:0))%4]
          ctx.beginPath();ctx.roundRect(bx-20+stripe*10.2,bz-12,8.2,24,3);ctx.fill()
        }
        ctx.strokeStyle=winter?'#ffffff':'#f6efe0';ctx.lineWidth=1.5
        ctx.strokeRect(bx-21,bz-13,42,26)
      }
    }
    // Rose Garden concentric parterre (-198, 122)
    for(let ring=3;ring>=1;ring--){
      ctx.beginPath();ctx.arc(-198,122,ring*11.5,0,PI*2)
      ctx.fillStyle=ring===2?(s===1?'#d92b4b':spring?'#f06d96':fall?'#d9822b':'#e7eff6'):(winter?'#f3f7fb':'#8bc46e')
      ctx.fill()
    }

    // 5. Outer entry asphalt roads + lane markings
    for(const [w,p] of map.roads)paint(p,winter?'#c8d2dc':'#cfd2cc',w+4)
    for(const [w,p] of map.roads){
      paint(p,winter?'#9aa8b6':'#7b828a',w)
      ctx.setLineDash([4,5]);paint(p,'#faf7e8bb',.55);ctx.setLineDash([])
    }

    // 6. Real OSM pedestrian walkways & Moonlight Parade route
    for(const [w,kind,p] of map.paths){
      paint(p,winter?'#eef2f6':'#f7f0e2',w+1.8)
      paint(p,winter?'#d2dae2':kind===2?'#e7c29f':kind===1?'#cdbda9':'#e3ccb2',w)
    }
    paint(walkPts,winter?'#dfe6ec':'#edd0ae',7.2,true)
    paint(paradePts,winter?'#d8e2ec':'#e9be96',9.4,true)

    // 7. Pond & river stone coping + building ambient contact shadows
    for(const pool of pools){
      paint(pool.pts,winter?'#cfd9e0':'#8b967c',4.5,true)
      paint(pool.pts,winter?'#254f73':'#1c6f86')
    }
    for(const b of parkFootprints)paint(b.p,'#2f3e542a',min(5.2,b.h*.42),true)

    // 8. Tree canopy contact shadows
    for(const [x,z,,r] of map.trees){
      ctx.beginPath();ctx.arc(x,z,r*1.08,0,2*PI)
      ctx.fillStyle=winter?'#5c779926':'#2c4d2934';ctx.fill()
    }
    tex.needsUpdate=true
  }
  draw(0)

  const ground=new T.Mesh(terrainGeo,new T.MeshLambertMaterial({map:tex}))
  ground.receiveShadow=true
  scene.add(ground)

  // Batched themed park buildings extruded from real OSM footprints onto 3D valley height
  const vertices=[],colors=[],faces=[],windows=[]
  function pt(x,y,z,c,u=0,v=0,s=-1){
    vertices.push(x,y,z);colors.push(c.r,c.g,c.b);windows.push(u,v,s)
  }
  // Expanded 8-tone village palettes per zone: 0 Global Fair, 1 American, 2 Magic Land, 3 European, 4 Zootopia
  const zoneWalls=[
    ['#fbf1df','#f3dcc0','#f7e5ce','#e9d4bf','#fff7ea','#edd5cb','#e3e8df','#f5e1b9'],
    ['#c47457','#b26149','#dfc5ad','#9c604c','#d8b598','#cfa07d','#8d5748','#e8d7c3'],
    ['#f9e8d8','#ead8ea','#dcebf2','#fbe4ce','#f3efd8','#f7dce2','#dfeee2','#fff3db'],
    ['#f5ead8','#e8cfb2','#dec09e','#f8f1e5','#d69878','#ead7c3','#d8a984','#e5dfd2'],
    ['#d9c09c','#c4a47c','#e5d2b5','#b5946b','#cdb592','#dfd0b2','#a88963','#ece0c8']
  ]
  const zoneRoofs=[
    ['#3676a8','#c95b48','#2f857c','#d4923a','#526680'],
    ['#6c4c43','#8c4a3c','#54616e','#7d5c4d','#9c5940'],
    ['#4b8cc4','#d95f76','#e59a3c','#5ca388','#7c6bb0'],
    ['#c4573d','#b54932','#436c8a','#a84e38','#6e5a4f'],
    ['#7d6245','#5e7848','#8f6f4c','#6b533b','#997b52']
  ]

  function emitTri(p0,p1,p2,nx,ny,nz,c,u0=0,v0=0,u1=0,v1=0,u2=0,v2=0,s=-2){
    const ax=p1[0]-p0[0],ay=p1[1]-p0[1],az=p1[2]-p0[2]
    const bx=p2[0]-p0[0],by=p2[1]-p0[1],bz=p2[2]-p0[2]
    const cx=ay*bz-az*by,cy=az*bx-ax*bz,cz=ax*by-ay*bx
    const i0=vertices.length/3
    pt(p0[0],p0[1],p0[2],c,u0,v0,s)
    pt(p1[0],p1[1],p1[2],c,u1,v1,s)
    pt(p2[0],p2[1],p2[2],c,u2,v2,s)
    if(cx*nx+cy*ny+cz*nz>=0)faces.push(i0,i0+1,i0+2)
    else faces.push(i0,i0+2,i0+1)
  }

  function emitQuad(p0,p1,p2,p3,nx,ny,nz,c,s=-2){
    emitTri(p0,p1,p2,nx,ny,nz,c,0,0,0,0,0,0,s)
    emitTri(p0,p2,p3,nx,ny,nz,c,0,0,0,0,0,0,s)
  }

  function addBuilding(b){
    const {zone,p,cx,cz,minH,edges,area,span}=b
    const points=p.map(a=>v(...a))
    const baseY=heightAt(cx,cz), capY=baseY+minH, bottomY=baseY-7.5
    const wallList=zoneWalls[zone]||zoneWalls[0]
    const roofList=zoneRoofs[zone]||zoneRoofs[0]
    const mainRoof=new T.Color(roofList[b.seed%roofList.length])

    // Base interior roof deck at minH so stepped bays are 100% watertight
    let offset=vertices.length/3
    for(let i=0;i<points.length;i++)pt(points[i].x,capY,points[i].y,mainRoof,0,0,-2)
    for(const [a,bIdx,c] of T.ShapeUtils.triangulateShape(points,[]))faces.push(a+offset,c+offset,bIdx+offset)

    // Compact standalone cottages & kiosks (single-bay edges) get a cozy hipped roof peak
    const hasMultiBay=edges.some(e=>e.bays.length>1)
    if(!hasMultiBay&&points.length<=14&&b.r<19&&area<360){
      const topY=baseY+b.h
      const peakY=topY+min(2.3,max(.95,b.r*.2))
      for(let i=0;i<points.length;i++){
        const q1=points[i],q2=points[(i+1)%points.length]
        emitTri([q1.x,topY,q1.y],[cx,peakY,cz],[q2.x,topY,q2.y],0,1,0,mainRoof)
      }
    }

    for(const edge of edges){
      const {ux,uz,bays}=edge
      // Outward normal in XZ: (uz, -ux); Inward normal into building: (-uz, ux)
      const outX=uz,outZ=-ux,inX=-uz,inZ=ux
      for(let m=0;m<bays.length;m++){
        const bay=bays[m]
        const {ax,az,bx,bz,sx,sz,bw,bayH,cols,floors,winStyle,wallIdx,roofIdx,roofKind,seed}=bay
        const topY=baseY+bayH
        const wall=new T.Color(wallList[wallIdx%wallList.length])
        const roof=new T.Color(roofList[roofIdx%roofList.length])
        const styleCode=zone+winStyle*8
        const uSeed=((seed>>>0)%83)*7+1.15

        // Street-facing shopfront bay wall quad
        offset=vertices.length/3
        pt(ax,bottomY,az,wall,uSeed,-2.1,styleCode)
        pt(ax,topY,az,wall,uSeed,floors,styleCode)
        pt(bx,topY,bz,wall,uSeed+cols,floors,styleCode)
        pt(bx,bottomY,bz,wall,uSeed+cols,-2.1,styleCode)
        faces.push(offset,offset+1,offset+2,offset,offset+2,offset+3)

        // If this bay rises above capY (or differs from neighbor bay), build an inward village roof module!
        let depth=0
        for(const cand of [min(6.4,max(3.4,bw*.58)),3.6,2.4]){
          if(inPoly(sx+inX*cand,sz+inZ*cand,p)&&
             inPoly(ax+ux*.6+inX*cand,az+uz*.6+inZ*cand,p)&&
             inPoly(bx-ux*.6+inX*cand,bz-uz*.6+inZ*cand,p)){depth=cand;break}
        }

        if(depth>2.&& (bays.length>1||topY>capY+.05)){
          const aInX=ax+inX*depth,aInZ=az+inZ*depth
          const bInX=bx+inX*depth,bInZ=bz+inZ*depth
          // Side & back walls of stepped bay box down to capY so there are never open gaps
          if(topY>capY+.04){
            emitQuad([bx,capY,bz],[bx,topY,bz],[bInX,topY,bInZ],[bInX,capY,bInZ],ux,0,uz,wall)
            emitQuad([aInX,capY,aInZ],[aInX,topY,aInZ],[ax,topY,az],[ax,capY,az],-ux,0,-uz,wall)
            emitQuad([bInX,capY,bInZ],[bInX,topY,bInZ],[aInX,topY,aInZ],[aInX,capY,aInZ],inX,0,inZ,wall)
          }

          const ridgeRise=.85+hash01(seed+41)*.75 // 0.85m - 1.60m varied gable/ridge height
          if(roofKind===0&&bw<=12.8){
            // Street-facing Storybook Gable! (Triangular front wall + twin pitched roof slopes)
            const peakY=topY+ridgeRise
            const fMid=[sx,peakY,sz],bMid=[sx+inX*depth,peakY,sz+inZ*depth]
            emitTri([ax,topY,az],fMid,[bx,topY,bz],outX,.1,outZ,wall)
            emitTri([bInX,topY,bInZ],bMid,[aInX,topY,aInZ],inX,.1,inZ,roof)
            emitQuad([ax,topY,az],[aInX,topY,aInZ],bMid,fMid,-ux,1,-uz,roof)
            emitQuad([bx,topY,bz],fMid,bMid,[bInX,topY,bInZ],ux,1,uz,roof)
          }else if(roofKind===1){
            // Parallel Pitched Village Ridge Rooflet!
            const peakY=topY+ridgeRise
            const rA=[ax+ux*min(1.4,bw*.16)+inX*depth*.5,peakY,az+uz*min(1.4,bw*.16)+inZ*depth*.5]
            const rB=[bx-ux*min(1.4,bw*.16)+inX*depth*.5,peakY,bz-uz*min(1.4,bw*.16)+inZ*depth*.5]
            emitQuad([ax,topY,az],rA,rB,[bx,topY,bz],outX,1,outZ,roof)
            emitQuad([bInX,topY,bInZ],rB,rA,[aInX,topY,aInZ],inX,1,inZ,roof)
            emitTri([ax,topY,az],[aInX,topY,aInZ],rA,-ux,1,-uz,roof)
            emitTri([bx,topY,bz],rB,[bInX,topY,bInZ],ux,1,uz,roof)
          }else{
            // Flat stepped village deck cap at topY
            emitQuad([ax,topY,az],[aInX,topY,aInZ],[bInX,topY,bInZ],[bx,topY,bz],0,1,0,roof)
          }
        }
      }
    }
  }

  for(const b of parkFootprints)addBuilding(b)

  const bGeo=new T.BufferGeometry()
  bGeo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  bGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  bGeo.setAttribute('windowData',new T.Float32BufferAttribute(windows,3))
  bGeo.setIndex(faces);bGeo.computeVertexNormals()

  const bMat=new T.MeshLambertMaterial({vertexColors:true})
  bMat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{
      night,snow,
      occludeCam:{value:occludeRay.cameraPos},
      occludeAim:{value:occludeRay.aimPos},
      occludeActive:occludeRay.active
    })
    s.vertexShader='attribute vec3 windowData; varying vec3 win; varying vec3 vWPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwin=windowData;\nvWPos=(modelMatrix*vec4(transformed,1.)).xyz;')
    s.fragmentShader='varying vec3 win;varying vec3 vWPos;uniform float night,snow,occludeActive;uniform vec3 occludeCam,occludeAim;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        if(occludeActive>.01){
          vec3 seg=occludeAim-occludeCam;
          float segLen=length(seg);
          if(segLen>7.){
            vec3 dir=seg/segLen;
            vec3 rel=vWPos-occludeCam;
            float along=dot(rel,dir);
            if(along>.4&&along<segLen-5.5){
              vec3 perp=rel-dir*along;
              float radial=length(vec3(perp.x,perp.y*.78,perp.z));
              float rOuter=clamp(segLen*.17,8.5,16.5);
              float endFade=smoothstep(.4,3.2,along)*(1.-smoothstep(segLen-9.5,segLen-5.2,along));
              float cyl=(1.-smoothstep(rOuter*.46,rOuter,radial))*endFade*occludeActive;
              if(cyl>.02){
                float alpha=1.-.84*cyl;
                vec2 bp=mod(floor(gl_FragCoord.xy),4.);
                float b2=mod(bp.x,2.)*2.+mod(bp.y,2.);
                float m0=b2<.5?0.:(b2<1.5?3.:(b2<2.5?2.:1.));
                float bSub=mod(floor(bp.x*.5),2.)*2.+mod(floor(bp.y*.5),2.);
                float m1=bSub<.5?0.:(bSub<1.5?3.:(bSub<2.5?2.:1.));
                float bayer=(m0*4.+m1+.5)/16.;
                if(alpha<bayer)discard;
              }
            }
          }
        }
        if(win.z<-1.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.98,1.),snow*.86);
        if(win.z>-.5&&win.y>0.){
          float zoneId=mod(floor(win.z+.5),8.);
          float winStyle=floor((win.z+.5)/8.);
          vec2 f=fract(win.xy);
          vec2 aliasing=min(fwidth(win.xy),vec2(1.));
          float amount=max(aliasing.x,aliasing.y);
          float nearView=1.-smoothstep(.032,.28,amount);
          vec2 cellId=floor(win.xy);
          float streak=fract(sin(dot(cellId,vec2(13.451,95.41)))*6751.2);
          float rhythm=fract(sin(dot(cellId,vec2(41.23,17.89)))*4319.7);
          bool groundFloor=win.y<1.;
          // Occasional blind/plaster-niche bay (~13% of upper bays) breaks mechanical grid repetition
          bool blindBay=!groundFloor&&rhythm<.13;
          bool arched=(winStyle<.5)||(abs(winStyle-2.)<.5&&!groundFloor);
          vec2 opening=winStyle<.5?vec2(.255,.30):
            abs(winStyle-1.)<.5?vec2(.285,.265):
            abs(winStyle-2.)<.5?vec2(.195,.345):
            (groundFloor?vec2(.355,.335):vec2(.225,.235));
          vec2 q=f-vec2(.5,groundFloor&&winStyle>2.5?.45:.50);
          float archDist=arched&&q.y>.07?length(vec2(q.x,max(0.,q.y-.07))*vec2(1.,1.16))-opening.x:max(abs(q.x)-opening.x,abs(q.y)-opening.y);
          float rawPane=blindBay?0.:(1.-smoothstep(-aliasing.x*.5,aliasing.x*.5+.002,archDist));
          float pane=blindBay?0.:mix(rawPane,opening.x*opening.y*3.6,clamp(amount,0.,1.));
          vec3 tint=vec3(.11,.21,.31)*(.7+.52*streak);
          if(nearView>.001){
            vec3 outward=inverseTransformDirection(normalize(vNormal),viewMatrix);
            vec3 eyeRay=inverseTransformDirection(normalize(-vViewPosition),viewMatrix);
            vec3 skyRay=reflect(eyeRay,outward);
            float spec=pow(1.-abs(dot(outward,eyeRay)),2.2);
            tint=mix(tint,mix(vec3(.07,.16,.24),vec3(.38,.68,.90),smoothstep(-.2,.45,skyRay.y)),.52);
            tint+=spec*vec3(.09,.17,.22);
            // Varied mullion bars per window style + warm stone/timber frame bevel
            float vBar=abs(winStyle-1.)<.5?min(abs(f.x-.5),abs(abs(f.x-.5)-.14)):abs(f.x-.5);
            float vline=smoothstep(.011,.022,vBar);
            float hline=smoothstep(.011,.023,abs(f.y-(arched?.56:.51)));
            float frameRing=smoothstep(-.042,-.020,archDist)*(1.-smoothstep(-.004,.012,archDist));
            float frame=max(frameRing,rawPane*(1.-vline*hline));
            vec3 frameCol=abs(zoneId-4.)<.5?vec3(.44,.31,.21):(abs(zoneId-1.)<.5&&rhythm>.55?vec3(.32,.27,.24):vec3(.95,.92,.86));
            tint=mix(tint,frameCol,frame*nearView*.84);
            if(blindBay){
              // Subtle recessed blind arch / decorative plaster panel
              float niche=1.-smoothstep(-.01,.02,archDist);
              diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.86+vec3(.04,.03,.02),niche*nearView*.75);
              diffuseColor.rgb=mix(diffuseColor.rgb,frameCol,frameRing*nearView*.65);
            }
            // Brick & stone masonry mortar courses
            bool brick=(abs(zoneId-1.)<.5||abs(zoneId-3.)<.5)&&diffuseColor.r>diffuseColor.b+.07;
            vec2 grid=brick?vec2(win.x*11.,win.y*20.):vec2(win.x*4.5,win.y*7.5);
            grid.x+=mod(floor(grid.y),2.)*.5;
            vec2 cell=fract(grid);
            float seam=1.-smoothstep(.02,.09,min(cell.x,cell.y));
            float mottled=fract(sin(dot(floor(grid),vec2(22.,75.1)))*884.4);
            float detail=nearView*(1.-smoothstep(.014,.055,amount));
            diffuseColor.rgb*=1.+(mottled-.5)*(brick?.26:.11)*detail;
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.64,.59,.52),seam*detail*(brick?.52:.26));
            pane*=1.-nearView*frame*.14;
          }
          // Floor cornice ledges & subtle vertical bay shadow lines
          float ledge=(1.-smoothstep(.038,.085+.16*amount,abs(f.y-.04)))*(1.-smoothstep(.2,.72,amount));
          float bay=smoothstep(.45,.54,abs(f.x-.5));
          diffuseColor.rgb*=1.-.08*bay*(1.-amount);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.92,.86),ledge*.52);
          diffuseColor.rgb=mix(diffuseColor.rgb,tint,pane*.92);
          diffuseColor.rgb*=.78+.22*smoothstep(0.,1.8,win.y);
          totalEmissiveRadiance+=(.24+.76*night)*night*pane*mix(step(.28,streak),.42,amount)*mix(vec3(1.,.64,.26),vec3(1.,.84,.58),streak)*1.08;
        }`)
  }
  const parkBuildings=new T.Mesh(bGeo,bMat)
  parkBuildings.castShadow=parkBuildings.receiveShadow=true
  scene.add(parkBuildings)
  parkBuildings.updateMatrixWorld(true)

  const trees=plant(T,scene,map,mobile,walkCurve,heightAt)
  let prevSeason=0

  return {
    night,heightAt,slopeAt,ground,parkBuildings,trees,occludeRay,footprints:parkFootprints,
    loop:walkCurve,paradeLoop:paradeCurve,
    season(s){
      if(s!==prevSeason)draw(s)
      prevSeason=s;snow.value=s===3?1:0;trees.setSeason(s)
      surrounding.material.color.set(['#8fb474','#74a158','#b09866','#e3ecf5'][s])
    }
  }
}
