import * as T from './assets/three.module.min.js'
import {icon} from './icons.js'
const {clamp,lerp,smoothstep}=T.MathUtils
const $=s=>document.querySelector(s)

const stops={
  panda:[
    ['대나무 맞이길','trees',9],
    ['바오 실내 방사장','panda',16],
    ['야외 대나무원','sun',15],
    ['레서판다 숲','trees',14]
  ],
  safari:[
    ['탐험 베이스캠프','car',9],
    ['바위 협곡 도하','safari',14],
    ['코끼리 오아시스','view',15],
    ['기린 초원 교감','safari',16],
    ['사자 바위 전망대','panorama',15]
  ]
}

export function visits({camera,canvas,start,end,close,onTap}){
  const memory={},pointers=new Map(),keys=new Set()
  const pose={x:0,y:1.65,z:0,pitch:0,yaw:0,fov:68}
  let place='',model,room=0,elapsed=0,auto=false,tap,request=0,step,prev=0,hintUntil=0
  const controls=$('#rooms'),hint=$('#visitHint'),bar=$('.visitBar'),fade=$('#fade')

  function message(text){
    hint.hidden=!text;hint.firstElementChild.textContent=text
  }
  function setAuto(value){
    auto=value
    const el=$('#tour')
    el.textContent=auto?'관람 멈춤':'자동 관람';icon(el,auto?'pause':'play')
    el.setAttribute('aria-pressed',auto)
  }
  function select(i,run=false){
    room=i;elapsed=0;hintUntil=run?3.8:0;step=tap=null
    pointers.clear();keys.clear()
    setAuto(run)
    const [x,y,z,yaw,pitch,fov]=model.view(i)
    Object.assign(pose,{x,y,z,yaw,pitch,fov})
    for(const [n,b] of [...controls.children].entries())b.setAttribute('aria-pressed',n===i)
    const current=controls.children[i]
    if(current)controls.scrollLeft=current.offsetLeft-controls.clientWidth*.5+current.clientWidth*.5
    $('#visitTitle').textContent=stops[place][i][0]
    message('드래그로 둘러보고 바닥을 두 번 눌러 이동하세요')
    fade.hidden=false
    fade.getAnimations?.().forEach(a=>{a.currentTime=0;a.play()})
  }
  fade.onanimationend=()=>fade.hidden=true

  function leave(){
    request++
    $('#loading').hidden=true
    if(!place)return
    model.active(false)
    document.body.classList.remove('inside','aquatic')
    controls.hidden=bar.hidden=hint.hidden=fade.hidden=true
    place='';pointers.clear();keys.clear();step=tap=null;prev=0
    close();end()
  }

  async function enter(which,first=0){
    if(place)leave()
    const id=++request
    close()
    $('#loading').hidden=false
    $('#loading').textContent=(which==='panda'?'판다월드':'로스트밸리')+' 준비 중'
    try{
      if(!memory[which]){
        const mod=await (which==='panda'?import('./panda-world.js'):import('./lost-valley.js'))
        if(id!==request)return
        memory[which]=which==='panda'?mod.createPandaWorld():mod.createLostValley()
      }
    }catch(e){
      if(id!==request)return
      console.error(e);$('#loading').textContent='불러오지 못했습니다. 다시 눌러 주세요.'
      setTimeout(()=>{if(id===request)$('#loading').hidden=true},3200);return
    }
    if(id!==request)return
    $('#loading').hidden=true
    start(which);place=which;model=memory[place];model.active(true)
    document.body.classList.add('inside','aquatic')
    controls.replaceChildren();controls.hidden=bar.hidden=false
    for(const [i,[name,symbol]] of stops[place].entries()){
      const button=document.createElement('button')
      button.dataset.room=i;button.textContent=name;icon(button,symbol)
      button.onclick=()=>select(i,false)
      controls.append(button)
    }
    select(first,true)
  }

  $('#panda').onclick=()=>enter('panda')
  $('#safari').onclick=()=>enter('safari')
  $('#returnCity').onclick=leave
  $('#tour').onclick=()=>{
    if(auto){setAuto(false);return}
    if(room===stops[place].length-1&&elapsed>stops[place][room][2])select(0,true)
    else select(room,true)
  }

  function manual(){
    if(auto)setAuto(false)
    step=null;hintUntil=0;return true
  }
  function zoom(scale){
    if(manual())pose.fov=clamp(pose.fov*scale,30,86)
  }
  function turn(dx,dy){
    if(!manual())return
    const k=pose.fov*.000069
    pose.yaw-=dx*k;pose.pitch=clamp(pose.pitch+dy*k,-1.48,1.42)
  }
  function stride(right,front){
    pose.x+=right*Math.cos(pose.yaw)+front*Math.sin(pose.yaw)
    pose.z+=right*Math.sin(pose.yaw)-front*Math.cos(pose.yaw)
    model.limit(room,pose)
  }
  function moveTo(p){
    const ray=new T.Raycaster()
    ray.setFromCamera({x:p.x/innerWidth*2-1,y:1-2*p.y/innerHeight},camera)
    const dist=ray.ray.direction.y<-.1?Math.min(7.5,1.61/-ray.ray.direction.y):2
    const goal=ray.ray.at(dist,new T.Vector3())
    model.limit(room,goal)
    step={t:elapsed,x:pose.x,z:pose.z,target:goal}
  }
  const pinch=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
  function intercept(el,type,fn){
    el.addEventListener(type,e=>{
      if(!place||$('#modal').open)return
      e.stopImmediatePropagation();e.preventDefault();fn(e)
    },{capture:true,passive:false})
  }
  intercept(canvas,'pointerdown',e=>{
    if(!manual())return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,time:performance.now(),travel:0})
    if(pointers.size>1){tap=null;pointers.forEach(p=>p.travel=500)}
  })
  intercept(canvas,'pointermove',e=>{
    const p=pointers.get(e.pointerId);if(!p)return
    const deltaX=e.clientX-p.x,deltaY=e.clientY-p.y,before=pointers.size===2?pinch():0
    p.x=e.clientX;p.y=e.clientY;p.travel+=Math.hypot(deltaX,deltaY)
    if(before)zoom(before/Math.max(2,pinch()))
    else if(e.buttons===2||e.shiftKey)stride(-deltaX*.014,deltaY*.014)
    else turn(deltaX,deltaY)
  })
  intercept(canvas,'pointerup',e=>{
    const p=pointers.get(e.pointerId);pointers.delete(e.pointerId)
    if(!p||p.travel>8||performance.now()-p.time>370)return
    if(tap&&p.time-tap.time<415&&Math.hypot(p.x-tap.x,p.y-tap.y)<27){moveTo(p);tap=null}
    else{tap=p;onTap?.(p.x,p.y)}
  })
  for(const evt of ['lostpointercapture','pointercancel'])intercept(canvas,evt,e=>pointers.delete(e.pointerId))
  intercept(canvas,'wheel',e=>zoom(Math.exp(clamp(e.deltaY*.0014,-.23,.23))))
  for(const id of ['plus','minus'])intercept($('#'+id),'click',()=>zoom(id==='plus'?.8:1.25))
  window.addEventListener('keydown',e=>{
    if(!place||$('#modal').open||e.target.tagName==='INPUT'&&e.key!=='Escape')return
    if(e.key==='Escape'&&(!$('#graphics').hidden||!$('#infoCard')?.hidden))return
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Escape','Home','+','-','='].includes(e.key)&&!['KeyW','KeyA','KeyS','KeyD'].includes(e.code))return
    e.preventDefault();e.stopImmediatePropagation()
    if(e.key==='Escape'||e.key==='Home'){leave();return}
    if(e.key==='+'||e.key==='='||e.key==='-'){zoom(e.key==='-'?1.25:.8);return}
    if(manual())keys.add(e.code)
  },true)
  window.addEventListener('keyup',e=>keys.delete(e.code))
  window.addEventListener('blur',()=>keys.clear())

  function update(time){
    const dt=prev?Math.min(.1,time-prev):0;prev=time
    elapsed+=dt
    const list=stops[place]
    if(elapsed>list[room][2]&&auto){
      if(room===list.length-1)setAuto(false)
      else select(room+1,true)
    }
    const val=key=>+keys.has(key)
    if(keys.size){
      turn(250*dt*(val('ArrowLeft')-val('ArrowRight')),250*dt*(val('ArrowUp')-val('ArrowDown')))
      stride((val('KeyD')-val('KeyA'))*dt*2.5,(val('KeyW')-val('KeyS'))*dt*2.5)
    }
    if(step){
      const k=smoothstep(elapsed-step.t,0,.79)
      pose.x=lerp(step.x,step.target.x,k);pose.z=lerp(step.z,step.target.z,k)
      model.limit(room,pose)
      if(k===1)step=null
    }
    const status=model.update(room,elapsed,pose,auto)
    if(status)message(status)
    else if(elapsed>=hintUntil)hint.hidden=true
    camera.clearViewOffset()
    camera.up.set(0,1,0)
    camera.fov=pose.fov+(camera.aspect<.8?10:0)
    camera.near=.05;camera.far=160
    camera.position.set(pose.x,pose.y,pose.z);camera.rotation.set(pose.pitch,-pose.yaw,0,'YXZ')
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    model.animate(time)
  }

  return {enter,leave,update,get place(){return place},get room(){return room},get model(){return model}}
}
