import {visits} from './visit.js'
import * as T from './assets/three.module.min.js'
import {icon} from './icons.js'
import {environment} from './environment.js'
import {createTerrain} from './terrain.js'
import {createZones} from './everland-zones.js'
import {createEverlandRides} from './everland-rides.js'
import {createFestival} from './festival.js'
import {createPromenade} from './everland-promenade.js'
import {createRideGuests} from './ride-guests.js'
import {walkers, parkLights} from './park-life.js'
import {optics} from './optics.js'
import {weather} from './weather.js'
import {createParkAudio} from './audio.js'
import {INFO_CARDS,ANIMAL_KIND_TO_CARD,RIDE_INDEX_TO_CARD,MARKER_VIEW_TO_CARD} from './info-cards.js'

const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const {min,max,sin,cos,PI,hypot,atan2}=Math
const {clamp,lerp}=T.MathUtils

async function loadMap(){
  for(let attempt=0;attempt<2;attempt++){
    try{
      const response=await fetch('./assets/everland.json')
      if(response.ok)return await response.json()
    }catch{}
  }
  $('#loading').textContent='파크 데이터를 불러오지 못했습니다. 새로고침해 주세요.'
  throw new Error('Everland map data unavailable')
}

const map=await loadMap()
const canvas=$('#scene')
const detectMobile=()=>matchMedia('(pointer:coarse)').matches||(navigator.maxTouchPoints>0&&min(innerWidth,innerHeight)<920)||innerWidth<900
let mobile=detectMobile()
const scene=new T.Scene(),camera=new T.PerspectiveCamera(46,1,.5,12000)
let renderer
try{
  renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
}catch(e){
  $('#loading').textContent='3D 장면을 보려면 브라우저에서 WebGL 2를 활성화해 주세요.'
  throw e
}

const env=environment(scene,renderer,map,mobile)
const terrain=createTerrain(scene,map,mobile)
const {heightAt}=terrain
const zones=createZones(T,map,heightAt)
scene.add(zones.group)
const attractionPark=createEverlandRides(T,map,heightAt)
scene.add(attractionPark.group)
const rides=attractionPark.rides
const festival=createFestival(scene,map,terrain,mobile)
const walkway=createPromenade(scene,terrain)
const rideGuests=createRideGuests(T,scene,heightAt)
const updateWalkers=walkers(scene,terrain.loop,heightAt,mobile,map,terrain.paradeLoop)
const setLanterns=parkLights(scene,map,heightAt)
const snowfall=weather(scene,mobile,heightAt)
const render=optics(renderer)
const parkAudio=createParkAudio()

let buildingDetails,loadingFacades=false
function loadNearby(){
  const agl=camera.position.y-heightAt(camera.position.x,camera.position.z)
  if(loadingFacades||agl>340)return
  loadingFacades=true
  import('./everland-facades.js').then(({createFacades})=>{
    buildingDetails=createFacades(T,scene,map,heightAt)
    buildingDetails.setNight(terrain.night.value);buildingDetails.setSeason(season)
    changed=refresh=true
  }).catch(e=>{loadingFacades=false;console.error(e)})
}

let W,H,portrait,selected=0,changed=true,refresh=true
let mode=-1,quality=mobile?1:2,lowPowerScale=1,tiltShift=false,precipitation=true
let frames=0,frameStart=0,fastIntervals=0,initialProbeDone=false,bootRendered=false,lastFps=0,perfThrottleMs=0
let t=0,previousTime=0
const settingsKey='everland.render.1'
try{
  const config=JSON.parse(localStorage.getItem(settingsKey))
  if(config&&[-1,0,1,2,3].includes(config.mode)){
    mode=config.mode
    if(mode>=0)quality=mode
    tiltShift=!!config.tiltShift
    precipitation=config.precipitation!==false
  }
}catch{}

const pairs=[[$('#more'),$('#views')],[$('#tune'),$('#graphics')]]
function closePanels(){
  for(const [button,panel] of pairs){button.setAttribute('aria-expanded','false');panel.hidden=true}
}
for(const [button,panel] of pairs){
  button.onclick=()=>{
    const open=panel.hidden
    closePanels()
    if(open&&panel.id==='graphics')hideInfoCard()
    button.setAttribute('aria-expanded',open);panel.hidden=!open
  }
  panel.querySelector('[data-close]').onclick=()=>{closePanels();button.focus()}
}
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('.flyout,#more,#tune'))closePanels()
})

function preferences(){
  const name=['가벼움','보통','최고','울트라'][quality]
  all('[data-quality]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.quality===mode))
  $('#tilt').setAttribute('aria-checked',tiltShift);$('#weather').setAttribute('aria-checked',precipitation)
  const powerSuffix=mode<0&&quality===0&&lowPowerScale<1?' (초절전 해상도 적용)':''
  $('#qualityNote').textContent=mode<0?'현재 ‘'+name+'’ 품질입니다'+powerSuffix+'. 움직임이 느려지면 해상도와 세부 묘사를 자동으로 조정합니다.':
    ['해상도와 그리는 거리를 줄여 기기 부담을 낮춥니다.','화질과 움직임의 균형을 맞춥니다.','수목과 그림자, 야간 불빛을 세밀하게 보여 줍니다.','먼 산자락의 단풍과 목재 트러스까지 가장 세밀하게 그립니다.'][quality]
  try{localStorage.setItem(settingsKey,JSON.stringify({mode,tiltShift,precipitation}))}catch{}
  changed=refresh=true
}
function setResolution(){
  if(mode!==-1||quality>0)lowPowerScale=1
  const pixelBudget=(mobile?[.42,.80,1.22,1.72]:[.85,1.55,2.55,4.2])[quality]*1e6
  const prCap=(mobile?[1,1.25,1.5,1.75]:[1,1.4,1.75,2])[quality]
  const basePr=min(devicePixelRatio||1,prCap,Math.sqrt(pixelBudget/max(1,W*H)))
  renderer.setPixelRatio(max(.45,basePr*lowPowerScale))
  renderer.setSize(W,H,false)
  renderer.shadowMap.needsUpdate=true
  frameStart=frames=fastIntervals=0
  preferences()
}
all('[data-quality]').forEach(b=>b.onclick=()=>{
  mode=+b.dataset.quality;quality=mode===-1?(mobile?1:2):mode
  lowPowerScale=1;initialProbeDone=false
  setResolution()
})
$('#tilt').onclick=()=>{tiltShift=!tiltShift;preferences()}
$('#weather').onclick=()=>{precipitation=!precipitation;preferences()}

rides.forEach((ride,i)=>{
  const b=document.createElement('button')
  b.textContent=ride.name;b.dataset.view=11+i;b.setAttribute('aria-pressed','false')
  icon(b,i===0?'coaster':i===5?'cable':'wheel')
  $('#rideList').append(b)
})

function applyFpsSample(fps,isInitial=false){
  lastFps=fps
  if(mode!==-1)return
  if(isInitial){
    initialProbeDone=true
    if(fps<25){
      if(quality>0){quality=0;if(fps<18)lowPowerScale=.78;setResolution()}
      else if(fps<24&&lowPowerScale>.78){lowPowerScale=.78;setResolution()}
    }else if(fps<(mobile?32:42)&&quality>0){
      quality--;setResolution()
    }
    return
  }
  if(fps<(mobile?30:42)){
    fastIntervals=0
    if(quality>0){quality--;setResolution()}
    else if(fps<24&&lowPowerScale>.78){lowPowerScale=.78;setResolution()}
  }else if(fps>(mobile?48:56)){
    fastIntervals++
    if(fastIntervals>=6){
      if(lowPowerScale<1){lowPowerScale=1;setResolution()}
      else if(quality<(mobile?1:2)){quality++;setResolution()}
    }
  }else fastIntervals=0
}

function adaptive(now){
  if(!bootRendered)return
  if(!frameStart){frameStart=now;frames=0;return}
  frames++
  const elapsed=now-frameStart
  const windowMs=initialProbeDone?1400:900
  if(elapsed<windowMs)return
  const fps=frames*1000/elapsed
  frameStart=now;frames=0
  applyFpsSample(fps,!initialProbeDone)
}

const VIEW_SLUGS=['overview','fourseasons','texpress','globalfair','safari','tulip','magictree','windmill','rosegarden','pandagate','fireworks','texpress-closeup','thunderfalls','columbus','amazon','spacewheel','skycruise']
const SEASON_SLUGS=['spring','summer','fall','winter']
const DAILY_CHAPTERS=[
  {id:0,hour:9.5,short:'개장',badge:'개장 · 아침 정원'},
  {id:1,hour:14,short:'퍼레이드',badge:'주간 카니발 퍼레이드'},
  {id:2,hour:18,short:'해 질 녘',badge:'해 질 녘 황금빛 계곡'},
  {id:3,hour:21,short:'불꽃놀이',badge:'문라이트 퍼레이드 · 불꽃쇼'},
  {id:4,hour:22,short:'폐장',badge:'폐장 · 고요한 밤'}
]
function chapterIndexForHour(h){
  if(h>=6&&h<12.5)return 0
  if(h>=12.5&&h<16.8)return 1
  if(h>=16.8&&h<19.8)return 2
  if(h>=19.8&&h<21.85)return 3
  return 4
}
function timelapseRate(h){
  const g=(c,w)=>Math.exp(-Math.pow((h-c)/w,2))
  const slow=.32*g(9.5,.45)+.42*g(14,.55)+.60*g(18,.52)+.66*g(21,.52)+.45*g(22.3,.35)
  return max(.18,.86*(1-min(.79,slow)))
}
let gondolaTour=false,gondolaStart=0,coasterPOV=false,skyline=true,animation=null,walk=false,walkStart=0,play=false,hour=14,season=0
let lastViewSlug='overview',activeVisit='',applyingHash=false,hashTimer=0,lastPlaySync=0

function formatHourParam(h){
  const totalMin=clamp(Math.round(h*60),0,1440)
  const hh=Math.floor(totalMin/60),mm=totalMin%60
  return mm===0?String(hh):String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')
}
function parseHourParam(raw){
  if(raw==null||raw==='')return null
  const s=String(raw).trim()
  if(/^\d{1,2}:\d{1,2}$/.test(s)){
    const [hh,mm]=s.split(':').map(Number)
    if(hh>=0&&hh<=24&&mm>=0&&mm<60)return clamp(hh+mm/60,0,24)
    return null
  }
  const n=Number(s)
  return Number.isFinite(n)?clamp(n,0,24):null
}
function currentViewSlug(){
  if(activeVisit)return activeVisit
  if(coasterPOV)return 'coaster'
  if(gondolaTour)return 'gondola'
  if(walk)return 'walk'
  if(selected>=0&&VIEW_SLUGS[selected])return VIEW_SLUGS[selected]
  return lastViewSlug||'overview'
}
let weatherPreset='clear'
function setWeatherPreset(mode,fromUser=false){
  weatherPreset=snowfall.setPreset(mode)
  for(const b of document.querySelectorAll('#weatherPresets button'))b.setAttribute('aria-pressed',b.dataset.weather===weatherPreset)
  if(fromUser&&weatherPreset==='mist'){playback(false,false);setHour(6.75,false)}
  syncHash(true)
}
for(const b of document.querySelectorAll('#weatherPresets button'))b.onclick=()=>setWeatherPreset(b.dataset.weather,true)
function writeHashNow(){
  clearTimeout(hashTimer);hashTimer=0
  if(applyingHash)return
  const wq=weatherPreset&&weatherPreset!=='clear'?'&weather='+weatherPreset:''
  const next='#view='+currentViewSlug()+'&season='+(SEASON_SLUGS[season]||'spring')+'&t='+formatHourParam(hour)+wq
  if(location.hash!==next){
    try{history.replaceState(null,'',next)}catch{}
  }
}
function syncHash(immediate=false){
  if(applyingHash)return
  if(immediate){writeHashNow();return}
  clearTimeout(hashTimer)
  hashTimer=setTimeout(writeHashNow,180)
}
let orbit={x:-110,y:24,z:15,d:920,angle:-.62,tilt:.44}
const aim=new T.Vector3()
const occRay=new T.Raycaster(),occOrig=new T.Vector3(),occGoal=new T.Vector3(),occDir=new T.Vector3()
let occBlocked=false,occStrength=0

function countOrbitOcclusion(cand){
  const r=cand.d*cos(cand.tilt)
  const cx=cand.x+r*sin(cand.angle),cz=cand.z+r*cos(cand.angle)
  const cy=max(heightAt(cx,cz)+1.6,cand.y+cand.d*sin(cand.tilt))
  const distToAim=hypot(cx-cand.x,cy-cand.y,cz-cand.z)
  if(distToAim<=7)return {hits:0,minHit:distToAim,distToAim}
  const fx=cand.x-cx,fz=cand.z-cz,fl=hypot(fx,fz)||1
  const rx=-fz/fl,rz=fx/fl,spread=clamp(cand.d*.055,1.4,4.5)
  const bMat=terrain.parkBuildings.material,prevSide=bMat.side
  bMat.side=T.DoubleSide
  let hits=0,minHit=distToAim
  try{
    for(const off of [0,-1,1]){
      occOrig.set(cx+rx*off*spread,cy,cz+rz*off*spread)
      occGoal.set(cand.x+rx*off*spread*.35,cand.y,cand.z+rz*off*spread*.35)
      occDir.subVectors(occGoal,occOrig)
      const segLen=occDir.length()
      if(segLen<=6.5)continue
      occRay.set(occOrig,occDir.divideScalar(segLen))
      occRay.near=.2;occRay.far=segLen-6
      const hit=occRay.intersectObject(terrain.parkBuildings,false)[0]
      if(hit){hits++;minHit=min(minHit,hit.distance)}
    }
  }finally{
    bMat.side=prevSide
  }
  return {hits,minHit,distToAim}
}

let occSearchOffsets
function resolveViewOcclusion(base){
  const first=countOrbitOcclusion(base)
  if(!first.hits)return base
  if(!occSearchOffsets){
    occSearchOffsets=[]
    for(const ds of [1,.84,1.1,.7]){
      for(const dt of [0,.06,.12,.19,.27]){
        for(const da of [0,.16,-.16,.32,-.32,.5,-.5,.72,-.72,1,-1,1.35,-1.35,1.75,-1.75,2.2,-2.2,2.65,-2.65,PI]){
          if(!da&&!dt&&ds===1)continue
          occSearchOffsets.push({da,dt,ds,cost:Math.abs(da)+dt*2.4+Math.abs(ds-1)*1.8})
        }
      }
    }
    occSearchOffsets.sort((a,b)=>a.cost-b.cost)
  }
  let best=base,bestHits=first.hits,bestRatio=first.minHit/max(1,first.distToAim)
  for(const {da,dt,ds} of occSearchOffsets){
    const cand={x:base.x,y:base.y,z:base.z,d:max(10,base.d*ds),angle:base.angle+da,tilt:clamp(base.tilt+dt,.1,1.15)}
    const res=countOrbitOcclusion(cand)
    if(!res.hits)return cand
    const ratio=res.minHit/max(1,res.distToAim)
    if(res.hits<bestHits||(res.hits===bestHits&&ratio>bestRatio+.05)){
      best=cand;bestHits=res.hits;bestRatio=ratio
    }
  }
  return best
}

function view(id){
  // x/y/z denote the orbit centre in local east/up/south metres.
  const positions=[
    // 0: 전경 (North-West aerial panorama overlooking the entire Everland valley bowl)
    [-95, 22, 18, 910, -.58, .44],
    // 1: 포시즌스 가든 (From north parterre looking south across Fountain -> Dutch Gables, Windmill & Temple!)
    [-302, heightAt(-302,132)+6, 132, 148, 2.98, .33],
    // 2: 티익스프레스 (From north valley floor looking south up at the 56m wooden coaster truss!)
    [-105, heightAt(-42,196)+24, 238, 178, 2.92, .25],
    // 3: 글로벌페어 (Main Street, Onion Domes & Magic Tree)
    [-14, heightAt(-14,-235)+8, -235, 158, .28, .36],
    // 4: 주토피아 · 사파리 (Lost Valley & Safari World savannah)
    [432, heightAt(432,118)+6, 118, 215, -2.45, .36],
    // 5: 봄 튤립 정원 (Eye-level parterre & fountain facing Temple & Windmill)
    [-302, heightAt(-302,134)+2.5, 134, 58, 3.04, .18],
    // 6: 매직트리 앞 (Intimate close-up of Magic Tree lanterns)
    [-18, heightAt(-18,-210)+7.5, -210, 42, .34, .16],
    // 7: 네덜란드 풍차 (Facing front of rotating windmill sails & stepped Dutch gables)
    [-342, heightAt(-348,156)+7.2, 158, 48, 2.86, .17],
    // 8: 장미원 산책길 (Rose Castle & rose arches)
    [-198, heightAt(-198,122)+3.8, 122, 56, 2.78, .23],
    // 9: 판다월드 입구 (Welcome Giant Panda & bamboo atrium)
    [-72, heightAt(-72,-141)+4.2, -141, 44, -2.92, .24],
    // 10: 불꽃놀이 야경 (21:00 Night looking south over glowing Garden, Parade & Fireworks above Temple!)
    [-296, heightAt(-302,145)+22, 148, 198, 3.02, .20],
    ...rides.map(r=>r.view)
  ]
  let [x,y,z,d,angle,tilt]=positions[id]
  if(portrait){
    d*=([1.18,1.1,1.12,1.1,1.14,1.06,1.08,1.08,1.08,1.08,1.14][id]||1.06)
    if(id===0)tilt=.48
  }
  if(id===0&&!portrait&&W/H<1.3)d*=1.08
  return resolveViewOcclusion({x,y,z,d,angle,tilt})
}

function resize(){
  const prevMobile=mobile
  mobile=detectMobile()
  if(mobile!==prevMobile&&mode===-1){
    quality=mobile?min(quality,1):(initialProbeDone?quality:max(quality,2))
  }
  W=innerWidth;H=innerHeight;portrait=W<=860&&W<H
  setResolution()
  camera.aspect=W/H
  camera.fov=coasterPOV?(portrait?74:64):T.MathUtils.radToDeg(2*Math.atan(Math.tan(23*PI/180)*max(1,(portrait?1.04:1.19)/camera.aspect)))
  camera.clearViewOffset()
  if(portrait&&!coasterPOV)camera.setViewOffset(W,H,0,min(84,H*.1),W,H)
  camera.updateProjectionMatrix()
  if(!animation&&selected>=0&&!coasterPOV)orbit=view(selected)
  changed=refresh=true
}

function setCamera(){
  const {x,y,z,d,angle,tilt}=orbit
  document.body.classList.toggle('near',d<720||tilt>.52)
  const r=d*cos(tilt)
  const near=clamp(d*.003,.2,1.8)
  if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}
  const cx=x+r*sin(angle), cz=z+r*cos(angle)
  const minGround=heightAt(cx,cz)+1.6
  camera.up.set(0,1,0)
  aim.set(x,y,z)
  camera.position.set(cx,max(minGround,y+d*sin(tilt)),cz)
  camera.lookAt(aim);camera.updateMatrixWorld()
  $('#compass').style.transform='rotate('+angle+'rad)'
}

function updateRideBar(statusText=''){
  const active=gondolaTour||coasterPOV
  $('#rideBar').hidden=!active
  $('#rideStatus').textContent=statusText
  $('#stopDrive').textContent=coasterPOV?'코스터 하차':'탑승 멈춤'
  icon($('#stopDrive'),'pause')
  $('#coaster').setAttribute('aria-pressed',coasterPOV)
  document.body.classList.toggle('coasterPOV',coasterPOV)
}

function mark(id){
  selected=id
  if(id>=0&&VIEW_SLUGS[id])lastViewSlug=VIEW_SLUGS[id]
  $('#more').classList.toggle('active',id>=5)
  all('[data-view]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.view===id))
  $('#walk').setAttribute('aria-pressed',walk)
  $('#walk span').textContent=walk?'산책 멈춤':'가든 산책'
  icon($('#walk'),walk?'pause':'walk')
  updateRideBar(gondolaTour?'스카이크루즈 곤돌라 탑승 중':'')
}

function stopCoasterPOV(){
  if(!coasterPOV)return
  coasterPOV=false
  camera.up.set(0,1,0)
  resize()
  updateRideBar()
}

function manual(){
  animation=null
  if(coasterPOV)stopCoasterPOV()
  if(walk||gondolaTour||selected!==-1){walk=gondolaTour=false;mark(-1)}
  changed=true
}

function fly(to,ms=1350){
  to.angle=orbit.angle+atan2(sin(to.angle-orbit.angle),cos(to.angle-orbit.angle))
  animation={start:performance.now(),from:{...orbit},to,ms}
  changed=true
}

function chooseSeason(i,sync=true){
  if(season===i){if(sync)syncHash(true);return}
  season=i
  all('#season button').forEach((el,j)=>el.setAttribute('aria-pressed',i===j))
  terrain.season(i);env.season(i);zones.setSeason(i);festival.setSeason(i)
  walkway.setSeason(i);buildingDetails?.setSeason(i)
  renderer.shadowMap.needsUpdate=true
  changed=refresh=true
  if(sync)syncHash(true)
}

function go(id,opts={}){
  const {instant=false,keepTime=false,keepSeason=false,sync=true}=opts
  if(visit.place)visit.leave()
  if(coasterPOV)stopCoasterPOV()
  gondolaTour=false;closePanels()
  if(id===10&&!keepTime){playback(false,false);setHour(21,false)}
  if(id===5&&!keepSeason)chooseSeason(0,false)
  if(id===8&&!keepSeason)chooseSeason(1,false)
  skyline=id===0
  walk=false;mark(id)
  const target=view(id)
  if(instant){
    animation=null;orbit=target;changed=refresh=true
  }else{
    fly(target,id>=11?1050:1420)
  }
  if(sync)syncHash(true)
}

function stroll(sec){
  const u=(.02+sec*.00095)%1
  const p=terrain.loop.getPointAt(u),ahead=terrain.loop.getPointAt((u+.01)%1)
  const a=atan2(p.x-ahead.x,p.z-ahead.z)+.14
  const r=16
  const gy=heightAt(p.x,p.z)
  return {x:p.x-r*sin(a),z:p.z-r*cos(a),y:gy+1.65,d:hypot(r,.75),tilt:atan2(.75,r),angle:a}
}

all('[data-view]').forEach(b=>b.onclick=()=>go(+b.dataset.view))

function startWalk(instant=false,sync=true){
  if(visit.place)visit.leave()
  if(coasterPOV)stopCoasterPOV()
  closePanels()
  gondolaTour=skyline=false;walk=true;lastViewSlug='walk';mark(-1)
  if(instant){
    animation=null;orbit=stroll(0);walkStart=t;changed=refresh=true
  }else{
    fly(stroll(0),1650)
    walkStart=t+animation.ms*.001
  }
  if(sync)syncHash(true)
}
function startGondola(instant=false,sync=true){
  if(visit.place)visit.leave()
  if(coasterPOV)stopCoasterPOV()
  closePanels()
  gondolaTour=true;walk=skyline=false;lastViewSlug='gondola';mark(-1)
  if(instant){
    animation=null;orbit=attractionPark.getSkyCruiseOrbit(0);gondolaStart=t;changed=refresh=true
  }else{
    fly(attractionPark.getSkyCruiseOrbit(0),1550)
    gondolaStart=t+1.55
  }
  if(sync)syncHash(true)
}
function startCoasterPOV(sync=true){
  if(visit.place)visit.leave()
  closePanels()
  animation=null;walk=gondolaTour=skyline=false
  coasterPOV=true;selected=-1;lastViewSlug='coaster'
  all('[data-view]').forEach(b=>b.setAttribute('aria-pressed','false'))
  $('#walk').setAttribute('aria-pressed','false')
  $('#walk span').textContent='가든 산책';icon($('#walk'),'walk')
  resize()
  updateRideBar('티익스프레스 1인칭 탑승 중')
  changed=true
  if(sync)syncHash(true)
}

$('#walk').onclick=()=>{
  if(walk){closePanels();manual();syncHash(true);return}
  startWalk(false,true)
}

$('#drive').onclick=()=>startGondola(false,true)

$('#coaster').onclick=()=>{
  if(coasterPOV){
    closePanels();stopCoasterPOV();go(2)
    return
  }
  startCoasterPOV(true)
}

$('#stopDrive').onclick=()=>{
  if(coasterPOV){stopCoasterPOV();go(2)}
  else{manual();syncHash(true)}
}

const ray=new T.Raycaster()
const pickSpherePt=new T.Vector3()
let activeCardKey=''

function hideInfoCard(){
  activeCardKey=''
  $('#infoCard').hidden=true
}

function showInfoCard(key){
  const data=INFO_CARDS[key]
  if(!data)return false
  if(!$('#graphics').hidden)closePanels()
  activeCardKey=key
  $('#cardCat').textContent=data.category
  $('#cardTitle').textContent=data.name
  $('#cardSpec').textContent=data.spec
  $('#cardDesc').textContent=data.desc
  const actionsEl=$('#cardActions')
  actionsEl.replaceChildren()
  for(const act of data.actions){
    const btn=document.createElement('button')
    btn.textContent=act.label
    if(act.primary)btn.classList.add('primary')
    icon(btn,act.icon||'view')
    btn.onclick=()=>{
      if(act.view!==undefined){
        go(act.view)
      }else if(act.tour==='coaster'){
        hideInfoCard();startCoasterPOV(true)
      }else if(act.tour==='gondola'){
        hideInfoCard();startGondola(false,true)
      }else if(act.tour==='walk'){
        hideInfoCard();startWalk(false,true)
      }else if(act.visit){
        hideInfoCard();visit.enter(act.visit[0],act.visit[1]||0)
      }else if(act.orbit){
        const [ox,oyOff,oz,od,oang,otilt]=act.orbit
        if(visit.place)visit.leave()
        if(coasterPOV)stopCoasterPOV()
        gondolaTour=walk=skyline=false;closePanels();mark(-1)
        fly(resolveViewOcclusion({x:ox,y:heightAt(ox,oz)+oyOff,z:oz,d:od,angle:oang,tilt:otilt}),1150)
        syncHash(true)
      }
    }
    actionsEl.append(btn)
  }
  const card=$('#infoCard')
  card.hidden=false
  card.getAnimations?.().forEach(a=>{a.currentTime=0;a.play()})
  return true
}
$('#cardClose').onclick=hideInfoCard

function pickSceneEntity(clientX,clientY){
  ray.setFromCamera({x:clientX/W*2-1,y:1-clientY/H*2},camera)
  if(visit.place&&visit.model?.scene){
    const vHits=ray.intersectObject(visit.model.scene,true)
    for(const h of vHits){
      const kind=h.object?.userData?.animalKind
      if(kind&&ANIMAL_KIND_TO_CARD[kind])return ANIMAL_KIND_TO_CARD[kind]
    }
    return null
  }

  let bestAnimal=null,bestAnimalDist=Infinity
  const aHits=ray.intersectObjects(zones.animalMeshes,false)
  if(aHits.length){
    const kind=aHits[0].object?.userData?.animalKind
    if(kind&&ANIMAL_KIND_TO_CARD[kind]){
      bestAnimal=ANIMAL_KIND_TO_CARD[kind]
      bestAnimalDist=aHits[0].distance
    }
  }
  const padScale=clamp(orbit.d/210,1.05,2.2)
  for(const sp of zones.animalSpots){
    pickSpherePt.set(sp.x,sp.y,sp.z)
    const along=pickSpherePt.clone().sub(ray.ray.origin).dot(ray.ray.direction)
    if(along<=0||along>=bestAnimalDist)continue
    const rad=sp.r*padScale
    if(ray.ray.distanceSqToPoint(pickSpherePt)<=rad*rad){
      bestAnimal=sp.key
      bestAnimalDist=along
    }
  }

  let bestRideKey=null,bestRideDist=Infinity
  for(let j=0;j<rides.length;j++){
    const root=rides[j].objects
    const hit=root&&ray.intersectObjects(root,true)[0]
    if(hit&&hit.distance<bestRideDist){bestRideDist=hit.distance;bestRideKey=RIDE_INDEX_TO_CARD[j]}
  }
  // Open-lattice / spoked silhouette volumes (T Express truss, Space Wheel disc, Columbus swing)
  const tBase=heightAt(-42,196)
  const tBox=new T.Box3(new T.Vector3(-206,tBase+2,194),new T.Vector3(14,tBase+55,286))
  if(ray.ray.intersectBox(tBox,pickSpherePt)){
    const d=ray.ray.origin.distanceTo(pickSpherePt)
    if(d<bestRideDist){bestRideDist=d;bestRideKey='texpress'}
  }
  if(Math.abs(ray.ray.direction.z)>.02){
    const wheelT=(-64-ray.ray.origin.z)/ray.ray.direction.z
    if(wheelT>0&&wheelT<bestRideDist){
      const wx=ray.ray.origin.x+ray.ray.direction.x*wheelT
      const wy=ray.ray.origin.y+ray.ray.direction.y*wheelT
      const wCy=heightAt(-372,-64)+28
      if(hypot(wx+372,wy-wCy)<27){bestRideDist=wheelT;bestRideKey='spacewheel'}
    }
  }
  pickSpherePt.set(-226,heightAt(-226,-88)+15,-88)
  const colAlong=pickSpherePt.clone().sub(ray.ray.origin).dot(ray.ray.direction)
  if(colAlong>0&&colAlong<bestRideDist&&ray.ray.distanceSqToPoint(pickSpherePt)<=19*19){
    bestRideDist=colAlong;bestRideKey='columbus'
  }

  if(bestAnimal&&bestAnimalDist<=bestRideDist+2)return bestAnimal
  if(bestRideKey)return bestRideKey

  const gHit=ray.intersectObjects([zones.group,terrain.parkBuildings,terrain.ground],true)[0]
  if(!gHit)return bestAnimal
  const {x,y,z}=gHit.point
  const gy=heightAt(x,z)
  if(hypot(x+482,z+182)<38)return 'thunderfalls'
  if(hypot(x-232,z-76)<46)return 'amazon'
  if(hypot(x+352,z-30.5)<13.5)return 'carousel'
  if(hypot(x+202,z+138)<36&&(y>gy+1.6||hypot(x+202,z+138)<18))return 'rollingxtrain'
  if(hypot(x+18,z+210)<13.5)return 'magictree'
  if(hypot(x+348,z-156)<12.5)return 'windmill'
  if(Math.abs(x+198)<40&&Math.abs(z-122)<15)return 'rosegarden'
  if(hypot(x+69,z+128)<27)return 'pandaworld'
  if(x>-336&&x<-268&&z>94&&z<190)return 'fourseasons'
  if(x>345&&x<548&&z>52&&z<204)return 'lostvalley'
  return null
}
function focus(x,y){
  manual()
  ray.setFromCamera({x:x/W*2-1,y:1-y/H*2},camera)
  const hit=ray.intersectObjects([attractionPark.group,zones.group,terrain.parkBuildings,terrain.ground],true)[0]
  if(!hit)return
  const p=hit.point
  skyline=false
  fly({
    ...orbit,
    x:clamp(p.x,-980,980),
    y:clamp(p.y,-18,190),
    z:clamp(p.z,-980,980),
    d:clamp(orbit.d*.36,8,360),
    tilt:max(.18,orbit.tilt)
  },920)
}

function zoom(factor,smooth=false){
  if(coasterPOV)return
  manual()
  const d=clamp(orbit.d*factor,4.5,2200)
  const groundY=heightAt(orbit.x,orbit.z)+1.8
  const y=skyline?clamp(groundY+(orbit.y-groundY)*d/orbit.d,groundY,220):orbit.y
  if(smooth)fly({...orbit,d,y},330)
  else{orbit.d=d;orbit.y=y}
}

function move(dx,dy){
  if(coasterPOV)return
  const {d,angle}=orbit
  const factor=d*Math.tan(camera.fov*PI/360)*2/H
  orbit.x=clamp(orbit.x-(dx*cos(angle)+dy*sin(angle))*factor,-980,980)
  orbit.z=clamp(orbit.z-(dy*cos(angle)-dx*sin(angle))*factor,-980,980)
  orbit.y=max(orbit.y,heightAt(orbit.x,orbit.z)+1.2)
}

function rotate(dx,dy){
  if(coasterPOV)return
  orbit.angle-=dx*.005
  orbit.tilt=clamp(orbit.tilt+dy*.0044,.05,1.48)
}

const pointers=new Map()
const pinch=()=>{const [a,b]=pointers.values();return hypot(a.x-b.x,a.y-b.y)}
let tap=null

canvas.onpointerdown=e=>{
  if(coasterPOV)return
  manual();canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,t:performance.now(),travel:0})
  if(pointers.size>1){tap=null;pointers.forEach(p=>p.travel=100)}
}
canvas.onpointermove=e=>{
  const p=pointers.get(e.pointerId)
  if(!p)return
  const dx=e.clientX-p.x,dy=e.clientY-p.y,dist=pointers.size===2?pinch():0
  p.x=e.clientX;p.y=e.clientY;p.travel+=hypot(dx,dy)
  if(dist>0){zoom(dist/max(pinch(),2));move(dx/2,dy/2)}
  else if(e.buttons===2||e.shiftKey)move(dx,dy)
  else if(pointers.size===1)rotate(dx,dy)
  changed=true
}
canvas.onpointerup=e=>{
  const p=pointers.get(e.pointerId);pointers.delete(e.pointerId)
  if(!p||p.travel>7||performance.now()-p.t>320||e.button!==0)return
  if(tap&&p.t-tap.t<390&&hypot(p.x-tap.x,p.y-tap.y)<24){focus(p.x,p.y);tap=null}
  else{
    tap=p
    const picked=pickSceneEntity(p.x,p.y)
    if(picked)showInfoCard(picked)
    else if(activeCardKey)hideInfoCard()
  }
}
canvas.onlostpointercapture=canvas.onpointercancel=e=>pointers.delete(e.pointerId)
canvas.oncontextmenu=e=>e.preventDefault()
canvas.addEventListener('wheel',e=>{
  e.preventDefault()
  if(!coasterPOV)zoom(Math.exp(clamp(e.deltaY*(e.deltaMode?.025:e.ctrlKey?.008:.0015),-.27,.27)))
},{passive:false})

$('#plus').onclick=()=>zoom(.71,true)
$('#minus').onclick=()=>zoom(1.4,true)
$('#north').onclick=()=>{if(!coasterPOV){manual();fly({...orbit,angle:0},750)}}

window.addEventListener('keydown',e=>{
  if($('#modal').open||e.target.tagName==='INPUT')return
  if(e.key==='Escape'){
    if(!$('#infoCard').hidden){hideInfoCard();return}
    closePanels()
    if(coasterPOV){stopCoasterPOV();go(2)}
    return
  }
  if(e.key==='Home')go(0)
  if(e.key==='+'||e.key==='=')zoom(.85)
  if(e.key==='-')zoom(1.16)
  if(e.key.startsWith('Arrow')&&!coasterPOV){
    manual();e.preventDefault()
    rotate(({ArrowLeft:16,ArrowRight:-16})[e.key]||0,({ArrowUp:14,ArrowDown:-14})[e.key]||0)
  }
})

const points=[
  ['포시즌스 가든',-302,heightAt(-302,118)+16,118,1,24],
  ['티익스프레스',-135,heightAt(-42,196)+56,262,2,26],
  ['글로벌페어 · 매직트리',-18,heightAt(-18,-210)+21,-210,3,22],
  ['로스트밸리 · 사파리',435,heightAt(435,112)+18,112,4,24],
  ['판다월드',-69,heightAt(-69,-128)+16,-128,9,20],
  ['아메리칸 어드벤처',-198,heightAt(-198,-140)+24,-140,-1],
  ['매직랜드',-405,heightAt(-405,-35)+16,-35,-1],
  ...rides.filter((_,i)=>i!==0).map((r,idx)=>{
    const rideIdx=idx+1
    return [r.name,...r.anchor,11+rideIdx,20]
  })
].map(([label,x,y,z,id,h])=>{
  const el=document.createElement(id<0?'span':'button')
  el.textContent=label;el.className=id<0?'zoneLabel':'marker'
  if(id>=0){
    if(id>=11){el.classList.add('rideTag');icon(el,id===16?'cable':'wheel')}
    el.onclick=()=>{
      go(id)
      const cardKey=MARKER_VIEW_TO_CARD[id]
      if(cardKey)showInfoCard(cardKey)
    }
    el.style.setProperty('--stem',h+'px')
  }
  $('#labels').append(el)
  return {el,pos:new T.Vector3(x,y,z),id,h:h||0}
})

function updateOverlay(){
  const occupied=[]
  for(const {el,pos,id,h} of points){
    const p=pos.clone().project(camera)
    const x=(p.x+1)*W/2, y=(1-p.y)*H/2-h
    const left=id<0?28:48
    const visible=p.z<1&&p.z>0&&x>left&&x<W-48&&y<(portrait?H-202:H-(H<520?74:98))&&y>(portrait?92:56)&&
      (id>=11?orbit.d<=560&&orbit.d>95&&selected!==id:orbit.d>360)&&!walk&&!gondolaTour&&!coasterPOV&&
      !(x<(W<861?146:194)&&!portrait&&y>H*.24&&y<H*.72)&&
      !occupied.some(o=>Math.abs(o.x-x)<(id<0?64:102)&&Math.abs(o.y-y)<(id<0?22:40))
    el.hidden=!visible;el.style.display=visible?'':'none'
    if(!visible)continue
    occupied.push({x,y})
    el.style.transform='translate('+x+'px,'+y+'px) translate(-50%,'+(id<0?'-50%':'-100%')+')'
  }
  const m=2*orbit.d*Math.tan(camera.fov*PI/360)/H
  const scale=[1,2,5,10,20,50,100,200,500].reduce((n,a)=>Math.abs(a/m-78)<Math.abs(n/m-78)?a:n)
  $('#metric').textContent=scale+' m';$('.scale i').style.width=(scale/m)+'px'
}

$('#pins').onclick=()=>{
  $('#labels').hidden=!$('#labels').hidden
  $('#pins').setAttribute('aria-pressed',!$('#labels').hidden)
}

function setHour(h,sync=false,immediate=false){
  hour=h
  const {night}=env.setTime(h)
  terrain.night.value=night
  zones.setNight(night)
  attractionPark.setNight(night)
  festival.setNight(night)
  walkway.setNight(night)
  buildingDetails?.setNight(night)
  setLanterns(night)
  document.body.classList.toggle('dark',night>.45)
  const minutes=Math.round(h*60)
  const value=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')
  $('#hour').value=minutes
  $('#hour').setAttribute('aria-valuetext',value)
  $('output').textContent=value
  const clock=$('.clock'),symbol=night>.45?'moon':'sun'
  if(clock.dataset.icon!==symbol){clock.dataset.icon=symbol;icon(clock,symbol)}
  const chapIdx=chapterIndexForHour(h),chap=DAILY_CHAPTERS[chapIdx]
  const badge=$('#stageBadge')
  if(badge){badge.textContent=chap.badge;badge.dataset.stage=chapIdx}
  all('.chapterPill').forEach((b,i)=>b.setAttribute('aria-pressed',i===chapIdx))
  all('.chapterDots i').forEach((d,i)=>d.classList.toggle('active',i===chapIdx))
  changed=refresh=true
  if(sync)syncHash(immediate)
}

function playback(state,sync=true){
  if(state&&(hour>=22.3||hour<8.5))setHour(9,false,false)
  play=state
  const btn=$('#play')
  btn.setAttribute('aria-pressed',play)
  btn.title=play?'하루 타임랩스 일시정지':'하루 타임랩스 재생'
  btn.setAttribute('aria-label',btn.title)
  icon(btn,play?'pause':'play')
  if(!play&&sync)syncHash(true)
}
$('#play').onclick=()=>playback(!play)
$('#hour').oninput=e=>{playback(false,false);setHour(+e.target.value/60,true,false)}
$('#hour').onchange=()=>syncHash(true)
all('.chapterPill').forEach(b=>b.onclick=()=>{
  playback(false,false)
  setHour(+b.dataset.hour,true,true)
})
all('#season button').forEach((b,i)=>b.onclick=()=>chooseSeason(i))

let toastTimer=0
function showToast(msg){
  const el=$('#toast')
  if(!el)return
  clearTimeout(toastTimer)
  el.textContent=msg
  el.hidden=false
  el.getAnimations?.().forEach(a=>{a.currentTime=0;a.play()})
  toastTimer=setTimeout(()=>{el.hidden=true},2300)
}
async function copyText(text){
  try{
    if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);return true}
  }catch{}
  const ta=document.createElement('textarea')
  ta.value=text;ta.setAttribute('readonly','')
  ta.style.cssText='position:fixed;opacity:0;pointer-events:none;left:-9999px'
  document.body.append(ta);ta.select()
  let ok=false
  try{ok=document.execCommand('copy')}catch{}
  ta.remove()
  return ok
}
$('#share').onclick=async()=>{
  closePanels()
  writeHashNow()
  await copyText(location.href)
  showToast('현재 장면 링크를 복사했습니다')
}

const soundBtn=$('#sound')
soundBtn.onclick=async()=>{
  const on=await parkAudio.toggle()
  soundBtn.setAttribute('aria-pressed',on)
  const label=on?'환경음 끄기':'환경음 켜기'
  soundBtn.setAttribute('aria-label',label)
  soundBtn.title=label
  icon(soundBtn,on?'soundOn':'soundOff')
}

const dlg=$('#modal')
for(const id of ['info','help'])$('#'+id).onclick=()=>{
  const info=id==='info'
  $('#sources').hidden=!info;$('#instructions').hidden=info
  $('#modal h2').textContent=info?'제작 기준':'조작 방법'
  dlg.showModal()
}
$('.dialogHead button').onclick=()=>dlg.close()
dlg.onclick=e=>{if(e.target===dlg)dlg.close()}

const fs=$('#expand')
if(document.fullscreenEnabled){
  fs.onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
  document.onfullscreenchange=()=>{
    const active=!!document.fullscreenElement
    fs.title=active?'전체 화면 종료':'전체 화면'
    fs.setAttribute('aria-label',fs.title);icon(fs,active?'collapse':'expand')
  }
}else fs.style.display='none'

let savedPark
const visit=visits({
  camera,canvas,close:closePanels,
  onTap(x,y){
    const picked=pickSceneEntity(x,y)
    if(picked)showInfoCard(picked)
    else if(activeCardKey)hideInfoCard()
  },
  start(which){
    if(coasterPOV)stopCoasterPOV()
    savedPark={orbit:{...orbit},selected:animation?-1:selected,skyline,playing:play,slug:lastViewSlug}
    activeVisit=which==='panda'?'panda':'lostvalley'
    lastViewSlug=activeVisit
    manual();pointers.clear();tap=null
    playback(false,false)
    renderer.shadowMap.needsUpdate=true;refresh=changed=true
    syncHash(true)
  },
  end(){
    activeVisit=''
    orbit={...savedPark.orbit};skyline=savedPark.skyline
    lastViewSlug=savedPark.slug||(savedPark.selected>=0?VIEW_SLUGS[savedPark.selected]:'overview')
    mark(savedPark.selected);playback(savedPark.playing,false)
    camera.far=12000;camera.up.set(0,1,0);camera.rotation.order='XYZ';resize()
    orbit={...savedPark.orbit};renderer.shadowMap.needsUpdate=true
    changed=true
    syncHash(true)
  }
})

function parseHashState(rawHash=location.hash){
  const clean=String(rawHash||'').replace(/^#\??/,'').trim()
  if(!clean)return null
  const params=new URLSearchParams(clean)
  const vRaw=params.get('view')?.trim().toLowerCase()||''
  const sRaw=params.get('season')?.trim().toLowerCase()||''
  const tRaw=params.get('t')
  let parsedSeason=null
  if(sRaw){
    const sAlias=sRaw==='autumn'?'fall':sRaw
    const sIdx=SEASON_SLUGS.indexOf(sAlias)
    if(sIdx>=0)parsedSeason=sIdx
    else if(/^[0-3]$/.test(sAlias))parsedSeason=+sAlias
  }
  const parsedHour=parseHourParam(tRaw)
  let parsedView=null
  if(vRaw){
    if(['walk','gondola','coaster','panda','lostvalley'].includes(vRaw))parsedView=vRaw
    else if(vRaw==='texpress')parsedView=2
    else{
      const idx=VIEW_SLUGS.indexOf(vRaw)
      if(idx>=0)parsedView=idx
      else if(/^\d+$/.test(vRaw)&&+vRaw>=0&&+vRaw<VIEW_SLUGS.length)parsedView=+vRaw
    }
  }
  const wRaw=(params.get('weather')||'').toLowerCase()
  const parsedWeather=['clear','rain','mist','firstsnow'].includes(wRaw)?wRaw:null
  if(parsedView===null&&parsedSeason===null&&parsedHour===null&&parsedWeather===null)return null
  return {view:parsedView,season:parsedSeason,hour:parsedHour,weather:parsedWeather}
}

function applyHash(instant=false){
  const parsed=parseHashState(location.hash)
  if(!parsed)return false
  applyingHash=true
  try{
    if(parsed.season!==null)chooseSeason(parsed.season,false)
    if(parsed.hour!==null){playback(false,false);setHour(parsed.hour,false)}
    if(parsed.weather!==null)setWeatherPreset(parsed.weather,false)
    if(parsed.view!==null){
      if(typeof parsed.view==='number'){
        go(parsed.view,{instant,keepTime:parsed.hour!==null,keepSeason:parsed.season!==null,sync:false})
      }else if(parsed.view==='walk'){
        startWalk(instant,false)
      }else if(parsed.view==='gondola'){
        startGondola(instant,false)
      }else if(parsed.view==='coaster'){
        startCoasterPOV(false)
      }else if(parsed.view==='panda'){
        lastViewSlug='panda';visit.enter('panda')
      }else if(parsed.view==='lostvalley'){
        lastViewSlug='lostvalley';visit.enter('safari')
      }
    }
  }finally{
    applyingHash=false
  }
  writeHashNow()
  return true
}

window.addEventListener('resize',resize)
window.addEventListener('hashchange',()=>applyHash(false))
orbit=view(0);resize();setHour(14)
if(location.hash)applyHash(true)

let last=0,lightTime=0
function animate(now){
  requestAnimationFrame(animate)
  if(document.hidden||dlg.open){last=previousTime=now;frameStart=0;return}
  if(perfThrottleMs>0&&now-last<perfThrottleMs)return
  if(mobile&&now-last<12&&!changed)return
  t+=previousTime?clamp((now-previousTime)*.001,0,.1):0;previousTime=now
  if(play&&now-lightTime>=45){
    const dtSec=min(.14,(now-lightTime)*.001)
    const nextHour=hour+dtSec*timelapseRate(hour)
    lightTime=now
    if(nextHour>=22.5){
      setHour(22.5,true,true)
      playback(false,true)
    }else{
      setHour(nextHour,false)
      if(now-lastPlaySync>=1200){writeHashNow();lastPlaySync=now}
    }
  }else if(!play)lightTime=now

  if(animation){
    const {from,to,start,ms}=animation
    const f=clamp((now-start)/ms,0,1),k=f*f*(3-2*f)
    for(const key in orbit)orbit[key]=lerp(from[key],to[key],k)
    if(ms>=900)orbit.d+=sin(k*PI)*min(165,hypot(to.x-from.x,to.z-from.z)*.2)
    if(f===1)animation=null
    changed=true
  }else if(walk){
    orbit=stroll(max(0,t-walkStart));changed=true
  }else if(gondolaTour){
    orbit=attractionPark.getSkyCruiseOrbit(max(0,t-gondolaStart));changed=true
  }

  adaptive(now)

  if(visit.place){
    terrain.occludeRay.set(camera.position,aim,0);occStrength=0
    visit.update(t)
    parkAudio.update({t,hour,night:terrain.night.value,camera,coasterPOV:false,visitPlace:visit.place,season})
    render(visit.model.scene,camera,quality,.18,false,14)
    bootRendered=true;last=now;changed=false;return
  }

  zones.update(t,camera,quality)
  attractionPark.update(t)
  festival.update(t,hour,camera)

  const range=coasterPOV?140:orbit.d
  if(coasterPOV){
    camera.near=.28
    camera.updateProjectionMatrix()
    const status=attractionPark.applyTExpressPOV(camera,t)
    if($('#rideStatus').textContent!==status)$('#rideStatus').textContent=status
    aim.copy(camera.position)
    occBlocked=false;occStrength=0
    terrain.occludeRay.set(camera.position,aim,0)
  }else{
    if(changed){
      setCamera();updateOverlay()
      occBlocked=orbit.d<180&&countOrbitOcclusion(orbit).hits>0
    }
    if(occBlocked)occStrength=1
    else if(occStrength>0)occStrength=max(0,occStrength-.08)
    terrain.occludeRay.set(camera.position,aim,orbit.d<180?occStrength:0)
  }

  loadNearby()
  const night=terrain.night.value
  parkAudio.update({t,hour,night,camera,coasterPOV,visitPlace:'',season})
  env.configure(quality,aim,range,t)
  updateWalkers(t,camera,range,hour,quality,season)
  rideGuests.update(t,camera,quality,hour)
  walkway.update(camera,quality)
  terrain.trees.update(t,camera,quality)
  buildingDetails?.update(t,camera,quality,terrain.occludeRay)
  snowfall.update(t,camera,season,night,quality,precipitation,scene.fog)
  env.prepare(camera,t,range)
  if(!coasterPOV&&t>.25&&quality>0){
    env.capture(t,hour,season,[snowfall.field])
    env.prepare(camera,t,range)
  }
  render(scene,camera,quality,night,tiltShift&&!coasterPOV,range)
  bootRendered=true;last=now;changed=false
}

window.__everlandPerf={
  get quality(){return quality},
  get qualityName(){return ['가벼움','보통','최고','울트라'][quality]},
  get fps(){return lastFps},
  get mode(){return mode},
  get mobile(){return mobile},
  get lowPowerScale(){return lowPowerScale},
  get pixelRatio(){return renderer.getPixelRatio()},
  get bufferPixels(){return canvas.width*canvas.height},
  throttleFrameMs(ms=0){perfThrottleMs=max(0,+ms||0);frameStart=frames=0;return perfThrottleMs},
  simulateFps(fps,isInitial=!initialProbeDone){
    applyFpsSample(+fps,isInitial)
    return {
      quality,
      qualityName:['가벼움','보통','최고','울트라'][quality],
      lowPowerScale,
      pixelRatio:renderer.getPixelRatio(),
      canvasW:canvas.width,
      canvasH:canvas.height,
      qualityNote:$('#qualityNote')?.textContent||''
    }
  }
}

window.__everlandAudio=parkAudio
window.__diorama={
  view,
  resolveViewOcclusion,
  countOrbitOcclusion,
  checkAllPresets(){
    const out=[]
    for(let i=0;i<=16;i++){
      const v=view(i),c=countOrbitOcclusion(v)
      out.push({id:i,orbit:v,...c})
    }
    return out
  },
  setOrbit(o){manual();Object.assign(orbit,o);changed=true},
  applyHash,
  parseHashState,
  currentViewSlug,
  showInfoCard,
  hideInfoCard,
  pickSceneEntity,
  projectPoint(x,y,z){
    const v=new T.Vector3(x,y,z).project(camera)
    return {x:(v.x+1)*W/2,y:(1-v.y)*H/2,z:v.z}
  },
  getAnimalSpots(){return zones.animalSpots},
  timelapseRate,
  chapterIndexForHour,
  getState(){
    return {
      mobile,mode,quality,lowPowerScale,lastFps,W,H,
      selected,season,hour,play,
      chapter:DAILY_CHAPTERS[chapterIndexForHour(hour)],
      hash:location.hash,viewSlug:currentViewSlug(),
      activeCardKey,
      canvasW:canvas.width,canvasH:canvas.height,
      pixelRatio:renderer.getPixelRatio(),
      orbit:{...orbit},
      occludeActive:terrain.occludeRay.active.value,
      qualityNote:$('#qualityNote')?.textContent||''
    }
  }
}

animate(performance.now())
$('#loading').hidden=true
canvas.addEventListener('webglcontextrestored',()=>{
  renderer.shadowMap.needsUpdate=true
  changed=refresh=true
})
