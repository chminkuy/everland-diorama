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

// Shared footprint preprocessor so terrain.js and everland-facades.js stay 100% aligned
// and keep Magic Tree's open plaza (-18, -210) & landmark courtyards free of generic OSM boxes.
const PLAZA_CLEAR_BOXES=[
  [-44,8,-235,-184],    // Magic Tree open circular plaza (-18, -210, >=24m clearance)
  [-35,19,-354,-342],   // Global Fair Main Entrance Gate (-8, -348)
  [-236,-160,94,146],   // Rose Garden parterre & Rose Castle Gazebo (-198, 122)
  [-88,-56,-162,-137],  // Panda World Welcome Giant Panda entrance forecourt (-74, -148)
  [-58,-37,-132,-110]   // Outdoor Panda bamboo garden (-50, -121)
]

export function prepareBuildings(map){
  if(map._cleanBuildings)return map._cleanBuildings
  const out=[]
  for(const [h,zone,p] of map.buildings){
    if(p.some(([qx,qz])=>qx>-205&&qx<36&&qz>186&&qz<286))continue
    let polys=[p]
    for(const [x0,x1,z0,z1] of PLAZA_CLEAR_BOXES){
      polys=polys.flatMap(poly=>subtractBox(poly,x0,x1,z0,z1))
    }
    for(const poly of polys)out.push([h,zone,poly])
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
    for(const [h,,p] of parkFootprints)paint(p,'#2f3e542e',min(7,h*.32),true)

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
  // Palettes per zone: 0 Global Fair, 1 American, 2 Magic Land, 3 European, 4 Zootopia
  const zoneWalls=[
    ['#fbf1df','#f4dec2','#f8e7d0','#e8d3be','#fff6e8'],
    ['#c47457','#b5634a','#dfc5ad','#9c604c','#d8b598'],
    ['#f9e8d8','#e8d5e8','#dcebf2','#fbe4ce','#f3efd8'],
    ['#f5ead8','#e8cfb2','#dec09e','#f8f1e5','#d69878'],
    ['#d9c09c','#c4a47c','#e5d2b5','#b5946b','#cdb592']
  ]
  const zoneRoofs=[
    ['#3676a8','#c95b48','#2f857c','#d4923a'],
    ['#6c4c43','#8c4a3c','#54616e','#7d5c4d'],
    ['#4b8cc4','#d95f76','#e59a3c','#5ca388'],
    ['#c4573d','#b54932','#436c8a','#a84e38'],
    ['#7d6245','#5e7848','#8f6f4c','#6b533b']
  ]

  function addBuilding(h,zone,p){
    let points=p.map(a=>v(...a))
    if(T.ShapeUtils.isClockWise(points))points.reverse()
    let cx=0,cz=0
    for(const q of points){cx+=q.x/points.length;cz+=q.y/points.length}
    const baseY=heightAt(cx,cz), topY=baseY+h, bottomY=baseY-7.5
    const wall=new T.Color(pick(zoneWalls[zone]||zoneWalls[0]))
    const roof=new T.Color(pick(zoneRoofs[zone]||zoneRoofs[0]))

    // Flat/eave cap + pitched hip ridge peak for storybook miniature charm
    let offset=vertices.length/3
    for(let i=0;i<points.length;i++)pt(points[i].x,topY,points[i].y,roof,0,0,-2)
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(points,[]))faces.push(a+offset,c+offset,b+offset)

    // Pitched roof peak on compact park buildings
    if(points.length<=16){
      let span=0
      for(const q of points)span=max(span,hypot(q.x-cx,q.y-cz))
      if(span<34){
        const peakY=topY+min(5.2,max(1.8,span*.24))
        const peakIdx=vertices.length/3
        pt(cx,peakY,cz,roof,0,0,-2)
        for(let i=0;i<points.length;i++){
          const q1=points[i],q2=points[(i+1)%points.length]
          const i1=vertices.length/3
          pt(q1.x,topY,q1.y,roof,0,0,-2)
          pt(q2.x,topY,q2.y,roof,0,0,-2)
          faces.push(i1,peakIdx,i1+1)
        }
      }
    }

    const floors=max(1,Math.round(h/3.5))
    const seed=floor(rnd()*140)*5+1
    for(let i=0;i<points.length;i++){
      const {x,y:z}=points[i],{x:a,y:b}=points[(i+1)%points.length]
      offset=vertices.length/3
      const count=max(1,Math.round(hypot(x-a,z-b)/3.15))
      pt(x,bottomY,z,wall,seed,-2.1,zone);pt(x,topY,z,wall,seed,floors,zone)
      pt(a,topY,b,wall,seed+count,floors,zone);pt(a,bottomY,b,wall,seed+count,-2.1,zone)
      faces.push(offset,offset+1,offset+2,offset,offset+2,offset+3)
    }
  }

  for(const [h,zone,p] of parkFootprints)addBuilding(h,zone,p)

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
          vec2 f=fract(win.xy);
          vec2 aliasing=min(fwidth(win.xy),vec2(1.));
          float amount=max(aliasing.x,aliasing.y);
          float nearView=1.-smoothstep(.032,.28,amount);
          float streak=fract(sin(dot(floor(win.xy),vec2(13.451,95.41)))*6751.2);
          bool arched=(win.z<.5||abs(win.z-3.)<.5);
          vec2 opening=vec2(.265,.30);
          vec2 q=f-vec2(.5,.48);
          float archDist=arched&&q.y>.08?length(vec2(q.x,max(0.,q.y-.08))*vec2(1.,1.18))-.265:max(abs(q.x)-opening.x,abs(q.y)-opening.y);
          float rawPane=1.-smoothstep(-aliasing.x*.5,aliasing.x*.5+.002,archDist);
          float pane=mix(rawPane,opening.x*opening.y*3.8,clamp(amount,0.,1.));
          vec3 tint=vec3(.11,.21,.31)*(.7+.52*streak);
          if(nearView>.001){
            vec3 outward=inverseTransformDirection(normalize(vNormal),viewMatrix);
            vec3 eyeRay=inverseTransformDirection(normalize(-vViewPosition),viewMatrix);
            vec3 skyRay=reflect(eyeRay,outward);
            float spec=pow(1.-abs(dot(outward,eyeRay)),2.2);
            tint=mix(tint,mix(vec3(.07,.16,.24),vec3(.38,.68,.90),smoothstep(-.2,.45,skyRay.y)),.52);
            tint+=spec*vec3(.09,.17,.22);
            // Cross mullions & stone/wood window frame bevel
            float vline=smoothstep(.013,.024,abs(f.x-.5));
            float hline=smoothstep(.012,.024,abs(f.y-.54));
            float frameRing=smoothstep(-.042,-.022,archDist)*(1.-smoothstep(-.004,.012,archDist));
            float frame=max(frameRing,rawPane*(1.-vline*hline));
            vec3 frameCol=abs(win.z-4.)<.5?vec3(.44,.31,.21):vec3(.95,.92,.86);
            tint=mix(tint,frameCol,frame*nearView*.84);
            // Brick & stone masonry mortar courses
            bool brick=(abs(win.z-1.)<.5||abs(win.z-3.)<.5)&&diffuseColor.r>diffuseColor.b+.07;
            vec2 grid=brick?vec2(win.x*11.,win.y*24.):vec2(win.x*4.5,win.y*8.5);
            grid.x+=mod(floor(grid.y),2.)*.5;
            vec2 cell=fract(grid);
            float seam=1.-smoothstep(.02,.09,min(cell.x,cell.y));
            float mottled=fract(sin(dot(floor(grid),vec2(22.,75.1)))*884.4);
            float detail=nearView*(1.-smoothstep(.014,.055,amount));
            diffuseColor.rgb*=1.+(mottled-.5)*(brick?.26:.11)*detail;
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.64,.59,.52),seam*detail*(brick?.52:.26));
            pane*=1.-nearView*frame*.14;
          }
          // Floor cornice ledges & vertical bay shadow lines
          float ledge=(1.-smoothstep(.038,.085+.16*amount,abs(f.y-.04)))*(1.-smoothstep(.2,.72,amount));
          float bay=smoothstep(.43,.54,abs(f.x-.5));
          diffuseColor.rgb*=1.-.11*bay*(1.-amount);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.92,.86),ledge*.56);
          diffuseColor.rgb=mix(diffuseColor.rgb,tint,pane*.92);
          diffuseColor.rgb*=.74+.26*smoothstep(0.,2.5,win.y);
          totalEmissiveRadiance+=(.24+.76*night)*night*pane*mix(step(.30,streak),.42,amount)*mix(vec3(1.,.64,.26),vec3(1.,.84,.58),streak)*1.08;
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
