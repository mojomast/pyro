import * as T from 'three/webgpu'
import {Game} from './game.js'
import {fieldKit,tint} from './gear.js'
import {feedback,debrisKind} from './workshop.js'
import {createDisplay} from './display.js'
import {createWalk} from './walk.js'
import {createEffects} from './effects.js'
import {held,stream} from './arsenal.js'
import {Sound} from './sound.js'
import {setupUI} from './ui.js'
import {buildLandscape} from './district-landscape.js'
import {buildBlocks} from './district-mesh.js'
import {createDistrictSim} from './district-sim.js'
import {sites,collision,districtMap} from './district-map.js'

const $=id=>document.getElementById(id)

export async function playDistrict(){
  $('loading').querySelector('span').textContent='Opening the Ironworks district…'
  const game=new Game(),sound=new Sound()
  const display=await createDisplay($('scene'))
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(68,1,.075,280)
  const kit=fieldKit(scene,camera,game)
  camera.position.set(0,1.7,0)
  scene.fog=new T.FogExp2(0x928894,.012)
  const sun=new T.DirectionalLight(0xffcf9c,3.2)
  sun.position.set(-38,50,29)
  sun.castShadow=true
  // The sun and street furniture are static; only falling assemblies change
  // the depth map. Rebuild it on the first frame and after renderer recovery.
  sun.shadow.autoUpdate=false
  sun.shadow.needsUpdate=true
  Object.assign(sun.shadow.camera,{left:-57,right:57,top:53,bottom:-53,near:.5,far:150})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.setScalar(2048)
  sun.shadow.bias=-.00023;sun.shadow.normalBias=.021
  const lights=Array.from({length:3},()=>new T.PointLight(0xff7320,0,10))
  scene.add(sun,new T.HemisphereLight(0xc7dfff,0x936155,1.35),...lights)
  const pending=buildBlocks(scene,sites)
  const landscape=buildLandscape(scene,sites)
  const blocks=await pending
  const {parts,pickables}=blocks
  const wreckage=new Set(game.state.district.wreckage.filter(i=>i<parts.length))
  const sim=createDistrictSim(parts,sites,[...wreckage])
  for(const p of parts)if(p.dead)blocks.update(p,1)
  const map=districtMap(game,camera,parts,sim)
  const arena=$('arena'),cursor=$('reticle'),contact=$('contact')
  const fx=createEffects(scene),drawHeld=held($('held')),jet=stream($('stream'),$('held'))
  const prefKey='pyro.preferences'
  const settings={quality:2,muted:false,mouseLook:true,shake:!matchMedia('(prefers-reduced-motion: reduce)').matches}
  try{Object.assign(settings,JSON.parse(localStorage.getItem(prefKey)))}catch{}
  const aim=new T.Vector2(),ray=new T.Raycaster(),spot=new T.Vector3()
  let ui,trigger=null,space=false,shake=0
  const falling=new Set()
  const walk=createWalk({camera,element:arena,paused:()=>!!ui?.paused,motion:()=>settings.shake,
    onUnlock:()=>ui.open('settings'),onDenied:()=>ui.toast('Right-drag to look · L to retry mouse capture'),
    district:collision(parts,landscape.colliders),onChange(active,locked){
      stop()
      $('move-hint').textContent=locked?'WASD · M map · Esc pause':'WASD · Right-drag to look · L lock · M map'
      $('touch-hint').textContent='Move / Look'
    }})
  function center(){
    aim.set(0,0)
    cursor.style.left=cursor.style.top='50%'
  }
  function stop(){
    trigger=null;space=false;contact.hidden=true
    center()
    sound.update(0,0,false,game.state.tool)
  }
  function resize(){
    camera.aspect=innerWidth/Math.max(innerHeight,1)
    camera.fov=Math.min(96,68/Math.min(1,Math.sqrt(camera.aspect)))
    camera.updateProjectionMatrix()
    display.resize([.6,.8,1][settings.quality])
    jet.resize()
  }
  function save(){
    try{localStorage.setItem(prefKey,JSON.stringify(settings))}catch{}
    resize()
  }
  function activate(){
    kit.toggle(ui)
  }
  ui=setupUI(game,sound,settings,{stop,save,activate,district:map.snapshot,hud:map.hud,track:map.track,
    resume:()=>walk.enter(settings.mouseLook),
    start:()=>location.reload(),get backend(){return display.backend}})
  resize()
  walk.enter(false)
  let firstMove=true
  function capture(){
    if(!firstMove||!settings.mouseLook||walk.locked||matchMedia('(pointer: coarse)').matches)return false
    firstMove=false
    walk.enter()
    return true
  }
  if(settings.mouseLook&&!matchMedia('(pointer: coarse)').matches)ui.toast('Click or move with WASD to look around · M for map')
  $('hud').classList.add('walking')
  function point(e){
    if(walk.aiming)return center()
    aim.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
    cursor.style.left=e.clientX+'px';cursor.style.top=e.clientY+'px'
  }
  arena.addEventListener('contextmenu',e=>e.preventDefault())
  arena.addEventListener('pointerdown',e=>{
    if(ui.paused||e.button!==0||trigger!==null)return
    if(e.pointerType==='mouse'&&capture())return
    if(!walk.locked)arena.setPointerCapture(e.pointerId)
    trigger=e.pointerId;point(e)
  })
  arena.addEventListener('pointermove',e=>{if(!ui.paused&&(trigger===null||trigger===e.pointerId))point(e)})
  for(const event of ['pointerup','pointercancel','lostpointercapture'])arena.addEventListener(event,e=>{
    if(e.pointerId===trigger){
      trigger=null
      if(e.pointerType==='touch')center()
    }
  })
  window.addEventListener('pointerdown',()=>sound.unlock(),{passive:true})
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
    sound.unlock()
    if(e.code==='Escape')return ui.escape()
    if(e.code==='KeyM')return ui.paused?ui.escape():ui.open('contracts')
    if(ui.paused)return
    if(/^Key[WASD]$/.test(e.code))capture()
    if(e.code==='Space'){e.preventDefault();space=true}
    if(e.code==='KeyL'||e.code==='KeyV')walk.enter()
    if(e.code==='KeyF')activate()
    if(e.code==='KeyR')ui.open('restart')
    if(/^[1-5]$/.test(e.key))ui.choose(+e.key-1)
  })
  window.addEventListener('keyup',e=>{if(e.code==='Space')space=false})
  window.addEventListener('resize',resize)
  window.addEventListener('blur',stop)
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&!ui.paused)ui.open('settings')})
  const pick=()=>{
    ray.setFromCamera(aim,camera)
    ray.far=24
    const hits=ray.intersectObjects(pickables,false)
    for(const hit of hits){
      const part=hit.object.userData.part
      if(!part.dead&&!part.falling)return {part,point:hit.point,distance:hit.distance}
    }
  }
  function simulate(dt){
    const state=game.state,tool=game.tool
    game.elapsed+=dt
    kit.update()
    blocks.viewer.value=game.gear===2?1:0
    if(walk.aiming)center()
    const hit=pick(),target=hit?.part
    const working=trigger!==null||space
    const near=target&&hit.distance<=tool.reach
    const using=near&&working&&!game._refilling
    game.exert(dt,using,tool)
    if(using){
      spot.copy(hit.point).addScaledVector(ray.ray.direction,-.14)
      target.contact??=spot.clone()
      fx.work(spot,tool,target.kind,dt)
    }
    contact.hidden=!target
    if(target){
      const prefix=game.gear===1?`${hit.distance.toFixed(1)} m · `:map.isGoal(target)?'Target · ':target.role==='support'?'Support · ':''
      contact.textContent=working&&!near?'Move closer · '+target.name:game._refilling?'Resting':
        using||game.gear===2?feedback(target,target.kind,tool,using,game.gear===2):prefix+target.name+(target.burning?' · burning':'')
      contact.style.setProperty('--heat',`${100*(tool.hot&&!target.burning?target.heat:target.consumed)}%`)
    }
    const events=sim.update(dt,using?target.index:-1,tool)
    let bursts=0
    for(const {index,reason} of events){
      const p=parts[index]
      wreckage.add(index);falling.add(p)
      p.fallTime=0
      p.duration=(reason==='collapse'?.45:.16)+Math.sqrt(Math.max(.1,p.y)/8)
      if(p.center.distanceToSquared(camera.position)<32**2&&bursts++<5){
        fx.burst(p.contact||p.center,p.kind,tint[p.kind],reason==='collapse'?1.18:.77,reason==='burn'&&!!p.lit)
        sound.burst(debrisKind(p.kind))
        shake=Math.max(shake,reason==='collapse'?.1:.036)
      }
    }
    if(events.length){
      game.saveDistrict(wreckage)
      map.reward(ui,sound)
    }
    if(falling.size)sun.shadow.needsUpdate=true
    for(const p of falling){
      p.fallTime+=dt
      blocks.update(p,p.fallTime/p.duration)
      if(p.fallTime>=p.duration)falling.delete(p)
    }
    for(const {from,to,t} of sim.embers){
      spot.lerpVectors(parts[from].center,parts[to].center,t)
      spot.y+=20*t*(1-t)
      fx.fire(spot,.98,0xff942c,'rubber')
    }
    const live=[]
    for(const p of parts){
      if(p.dead)continue
      blocks.update(p)
      if(!p.burning)continue
      p.lit=true
      p.distance=p.center.distanceToSquared(camera.position)
      live.push(p)
    }
    live.sort((a,b)=>a.distance-b.distance)
    for(const p of live.slice(0,24)){
      const size=Math.min(2.45,.81+p.size.length()*.31)*(.78+.5*Math.sin(p.consumed*Math.PI))
      fx.fire(p.contact||p.center,size,tint[p.kind],p.kind)
    }
    for(const [i,light] of lights.entries()){
      const p=live[i]
      if(!p){light.intensity=0;continue}
      light.position.copy(p.contact||p.center)
      light.position.y+=.68
      light.intensity=16+5*Math.sin(game.elapsed*16+i)
      light.color.set(tint[p.kind])
    }
    if(settings.shake&&shake>.001)camera.position.y+=shake*(Math.random()-.5)
    shake*=Math.exp(-dt*7)
    fx.update(dt,game.elapsed)
    landscape.update(game.elapsed)
    drawHeld(game.elapsed,state.tool,using,state.owned[1])
    jet.draw(state.tool,using,aim,game.elapsed)
    sound.update(dt,Math.min(1,live.reduce((s,p)=>s+1/(4+p.distance*.08),0)),using,state.tool)
    ui.update()
    if(target===map.waypoint)$('waypoint').hidden=true
  }
  let last=performance.now()
  async function loop(now){
    const dt=Math.max(.001,Math.min(.15,(now-last)*.001))
    last=now
    if(!document.hidden&&innerWidth&&innerHeight){
      walk.update(dt,game.gear===3?.8:1)
      if(!ui.paused)simulate(dt)
      if(!ui.paused||display.checking){
        try{
          if(display.failed)throw display.failed
          display.render(scene,camera)
          $('loading').hidden=true
        }catch(error){
          stop()
          $('loading').hidden=false
          $('loading').querySelector('span').textContent='Restoring the district with WebGL 2…'
          await display.recover(error)
          sun.shadow.needsUpdate=true
        }
      }
    }
    requestAnimationFrame(frame)
  }
  function frame(now){
    loop(now).catch(error=>{
      console.error(error)
      $('loading').hidden=false
      $('loading').querySelector('span').textContent='District rendering stopped. Reload to retry.'
    })
  }
  frame(last)
}
