import * as T from 'three/webgpu'
import {createDisplay} from './display.js'
import {Sound} from './sound.js'
import {createSandbox,MATERIALS} from './sandbox-sim.js'
import {buildSamples} from './sandbox-mesh.js'
import {sandboxUI} from './sandbox-ui.js'
import {presets,populate} from './experiments.js'
import {workbench} from './workbench.js'

const $=id=>document.getElementById(id)
const clamp=T.MathUtils.clamp
const key='pyro.sandbox.v1'
const winds={calm:{x:0,z:0},north:{x:0,z:-1},east:{x:1,z:0},south:{x:0,z:1},west:{x:-1,z:0}}
const colors={heat:0xff8834,water:0x52cfff,erase:0xff5339,inspect:0xfff1bd}
const modes=['place','heat','water','erase','inspect']
export async function playSandbox(){
  document.title='PYRO — Materials sandbox'
  for(const id of ['hud','stream','held','shade'])$(id).hidden=true
  $('loading').querySelector('span').textContent='Setting up the materials bench…'
  $('scene').style.cursor='crosshair'
  $('scene').ariaLabel='Materials sandbox'
  const arena=$('arena'),scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,180)
  const [display,bench]=await Promise.all([createDisplay($('scene')),workbench(scene)])
  const sim=createSandbox(),samples=buildSamples(scene,MATERIALS)
  const sound=new Sound(),prefs={quality:2,muted:false}
  const state={selected:'pine',mode:'heat',radius:0,wind:'calm',rain:false,speed:1,
    hover:null,total:0,burning:0,time:0,events:[],canUndo:false,canRedo:false,hasSave:false}
  try{
    Object.assign(prefs,JSON.parse(localStorage.getItem('pyro.preferences')))
    state.hasSave=!!localStorage.getItem(key)
  }catch{}
  sound.mute(prefs.muted)
  state.muted=prefs.muted
  const undo=[],redo=[]
  const pointers=new Map()
  let baseline=null,stroke=null,pointer=null,lastSpeed=1,accumulator=0
  const ui=sandboxUI(MATERIALS,presets,{do:command})
  const library=$('sb-library')
  const aim=new T.Vector3(0,.45,0),ray=new T.Raycaster(),mouse=new T.Vector2(),ground=new T.Vector3()
  let yaw=0,pitch=0,zoom=1,portrait=false
  function frameCamera(){
    const w=innerWidth,h=innerHeight
    const inset=w>=1060&&h>=620&&!library.hidden?library.getBoundingClientRect().right+10:0
    const top=h<=510?46:65,bottom=h<=510?56:132
    const room=Math.max(130,h-top-bottom)
    const size=Math.max((portrait?18.1:24.8)*h/(w-inset),(portrait?24:17.8)*h/room*Math.sin(pitch)+2)
    const distance=(size/(2*Math.tan(camera.fov*Math.PI/360))+3.6)/zoom
    camera.position.setFromSphericalCoords(distance,Math.PI/2-pitch,yaw).add(aim)
    camera.lookAt(aim)
    camera.setViewOffset(w,h,-inset/2,(bottom-top)/2,w,h)
    camera.updateMatrixWorld()
  }
  function resetView(){
    portrait=innerWidth<innerHeight*.76
    aim.set(0,.45,0);yaw=portrait?Math.PI/2+.025:.09;pitch=portrait?1.11:.92;zoom=1
    frameCamera()
  }
  function resize(){
    display.resize([.6,.8,1][prefs.quality]??1)
    if(portrait!==(innerWidth<innerHeight*.76))resetView()
    else frameCamera()
  }
  resetView();resize()
  new ResizeObserver(frameCamera).observe(library)
  window.addEventListener('resize',resize)
  const snapshot=()=>({tray:sim.serialize(),time:state.time,wind:state.wind,rain:state.rain})
  const frame=()=>({now:snapshot(),baseline})
  function push(stack,data){
    stack.push(data)
    if(stack.length>32)stack.shift()
  }
  function record(){
    push(undo,frame())
    redo.length=0
  }
  function refresh(){
    state.total=sim.cells.length
    state.canUndo=!!undo.length;state.canRedo=!!redo.length
    ui.update(state)
  }
  function changed(){
    bench.clear()
    accumulator=0
    state.events=[];state.hover=null;state.burning=0
    samples.update(sim.cells,state.time)
  }
  function restore(data){
    const valid=s=>Object.hasOwn(winds,s?.wind)&&typeof s.rain==='boolean'&&Number.isFinite(s.time)&&s.time>=0
    const now=data?.now
    if(!valid(now))return false
    if(data.baseline&&(!valid(data.baseline)||!createSandbox().restore(data.baseline.tray)))return false
    if(!sim.restore(now.tray))return false
    baseline=data.baseline??null
    Object.assign(state,{time:now.time,wind:now.wind,rain:now.rain})
    changed()
    return true
  }
  function swapHistory(from,to){
    if(!from.length)return
    push(to,frame())
    restore(from.pop())
  }
  function start(index){
    populate(sim,index)
    Object.assign(state,{mode:'heat',radius:0,wind:'calm',rain:false,time:0})
    baseline=null
    changed()
  }
  function command(cmd,value){
    stroke=null
    switch(cmd){
      case 'mode':state.mode=value;break
      case 'select':state.selected=value;state.mode='place';break
      case 'radius':state.radius=value;break
      case 'speed':state.speed=value;if(value)lastSpeed=value;break
      case 'mute':
        state.muted=prefs.muted=!prefs.muted
        sound.mute(prefs.muted)
        try{localStorage.setItem('pyro.preferences',JSON.stringify(prefs))}catch{}
        ui.toast(prefs.muted?'Sound off':'Sound on')
        break
      case 'wind':case 'rain':record();state[cmd]=value;break
      case 'preset':record();start(value);resetView();ui.toast(presets[value].description);break
      case 'clear':
        record();sim.clear();baseline=null;state.time=0;state.mode='place';changed();break
      case 'undo':swapHistory(undo,redo);break
      case 'redo':swapHistory(redo,undo);break
      case 'view':resetView();break
      case 'reset':
        if(!baseline){ui.toast('Use the torch first to mark a starting point.');break}
        record()
        restore({now:baseline})
        ui.toast('Restored the tray to before heating.')
        break
      case 'save':
        try{
          localStorage.setItem(key,JSON.stringify(frame()))
          state.hasSave=true;ui.toast('Experiment saved on this device.')
        }catch{ui.toast('Could not write to browser storage.')}
        break
      case 'load':{
        const before=frame()
        try{
          if(!restore(JSON.parse(localStorage.getItem(key))))throw new Error()
          push(undo,before);redo.length=0
          state.speed=0;ui.toast('Loaded · paused')
        }catch{ui.toast('This experiment could not be loaded.')}
        break
      }
      case 'district':case 'foundry':{
        const url=new URL(location.href)
        if(cmd==='district')url.searchParams.set('mode','district')
        else url.searchParams.delete('mode')
        location.assign(url)
        return
      }
    }
    refresh()
  }
  function pick(){
    if(!pointer||pointers.size>1||stroke?.orbit||state.mode==='orbit')return null
    ray.setFromCamera(mouse.set(2*pointer.x/innerWidth-1,1-2*pointer.y/innerHeight),camera)
    const hit=samples.pick(ray)
    state.hover=hit?.cell||null
    if(hit){
      const {x,y,z}=hit.cell
      return {x,y:y+Number(state.mode==='place'),z}
    }
    if(state.mode!=='place'&&state.mode!=='water')return null
    if(ray.ray.direction.y>=0)return null
    ray.ray.at(-ray.ray.origin.y/ray.ray.direction.y,ground)
    const x=Math.round(ground.x)+10,z=Math.round(ground.z)+7
    return x>=0&&x<21&&z>=0&&z<15?{x,y:0,z}:null
  }
  function apply(at,heat=0){
    if(!stroke||!at||stroke.orbit||state.mode==='inspect')return
    const {mode,radius}=state
    const last=stroke.last||at
    const steps=Math.max(1,Math.abs(at.x-last.x),Math.abs(at.z-last.z))
    for(let n=1;n<=steps;n++){
      const cx=Math.round(last.x+(at.x-last.x)*n/steps),cz=Math.round(last.z+(at.z-last.z)*n/steps)
      for(let x=cx-radius;x<=cx+radius;x++)for(let z=cz-radius;z<=cz+radius;z++){
        if(x<0||x>=21||z<0||z>=15)continue
        const id=z*21+x
        if(stroke.seen.has(id)&&mode!=='heat')continue
        let y=at.y
        if(mode==='place'){
          y=0
          while(y<6&&sim.get(x,y,z))y++
          if(y===6)continue
        }else if(x!==at.x||z!==at.z){
          y=5
          while(y>0&&!sim.get(x,y,z))y--
        }
        if(mode!=='place'&&mode!=='water'&&!sim.get(x,y,z))continue
        if(!stroke.seen.size){
          record()
          if(mode==='heat')baseline??=snapshot()
        }
        stroke.seen.add(id)
        if(mode==='place')sim.place(x,y,z,state.selected)
        else if(mode==='erase')sim.remove(x,y,z)
        else if(mode==='water')sim.douse(x,y,z)
        else if(mode==='heat')sim.heat(x,y,z,heat)
      }
    }
    stroke.last=at
  }
  const point=e=>({x:e.clientX,y:e.clientY})
  const gap=()=>{
    const [a,b]=pointers.values()
    return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
  }
  arena.addEventListener('contextmenu',e=>e.preventDefault())
  window.addEventListener('pointerdown',()=>sound.unlock(),{passive:true})
  arena.addEventListener('pointerdown',e=>{
    arena.setPointerCapture(e.pointerId)
    pointer=point(e);pointers.set(e.pointerId,pointer)
    if(pointers.size>1){stroke=null;return}
    stroke={orbit:e.button===2||state.mode==='orbit',pan:e.button===1||e.shiftKey,seen:new Set(),
      readyAt:performance.now()+(e.pointerType==='touch'?85:0)}
    if(stroke.pan)stroke.orbit=true
    if(e.pointerType!=='touch')apply(pick(),.27)
  })
  arena.addEventListener('pointermove',e=>{
    const prev=pointers.get(e.pointerId)
    pointer=point(e)
    if(!prev)return
    const pinch=pointers.size>1?gap():0
    pointers.set(e.pointerId,pointer)
    if(pinch){
      const scale=camera.position.distanceTo(aim)*.305/innerHeight
      const dx=pointer.x-prev.x,dy=pointer.y-prev.y
      aim.x=clamp(aim.x-scale*(dx*Math.cos(yaw)+dy*Math.sin(yaw)),-10,10)
      aim.z=clamp(aim.z-scale*(dy*Math.cos(yaw)-dx*Math.sin(yaw)),-7,7)
      zoom=clamp(zoom*gap()/pinch,.67,4.4)
      frameCamera()
    }else if(stroke?.orbit){
      const dx=pointer.x-prev.x,dy=pointer.y-prev.y
      if(stroke.pan){
        const scale=camera.position.distanceTo(aim)*.61/innerHeight
        aim.x=clamp(aim.x-scale*(dx*Math.cos(yaw)+dy*Math.sin(yaw)),-10,10)
        aim.z=clamp(aim.z-scale*(dy*Math.cos(yaw)-dx*Math.sin(yaw)),-7,7)
      }else{
        yaw-=dx*.008;pitch=clamp(pitch+dy*.006,.21,1.555)
      }
      frameCamera()
    }else if(stroke&&state.mode!=='heat')apply(pick())
  })
  function release(e){
    if(!pointers.delete(e.pointerId))return
    if(e.type==='pointerup'&&stroke&&!stroke.seen.size)apply(pick(),.27)
    stroke=null
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])arena.addEventListener(name,release)
  arena.addEventListener('pointerleave',e=>{
    if(!pointers.size&&e.pointerType!=='touch'){pointer=null;state.hover=null}
  })
  arena.addEventListener('wheel',e=>{
    e.preventDefault()
    zoom=clamp(zoom*Math.exp(-e.deltaY*.0011),.67,4.4)
    frameCamera()
  },{passive:false})
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.altKey||e.metaKey||e.ctrlKey)return
    if(e.code==='Space'&&e.target.tagName!=='BUTTON'){
      e.preventDefault()
      command('speed',state.speed?0:lastSpeed)
    }else if(/^[1-5]$/.test(e.key))command('mode',modes[+e.key-1])
    else if(e.code==='KeyZ')command('undo')
    else if(e.code==='KeyY')command('redo')
    else if(e.code==='KeyM')command('mute')
  })
  window.addEventListener('blur',()=>{
    pointers.clear();stroke=null
    sound.update(0,0,false,0)
  })
  start(0);refresh()
  let last=performance.now(),nextUI=0
  async function animate(now){
    const dt=Math.min(.12,(now-last)/1000)
    last=now
    if(!document.hidden&&innerWidth&&innerHeight){
      const at=pick()
      if(!at)state.hover=null
      bench.highlight(at?.y<6?at:null,state.mode==='inspect'?0:state.radius,colors[state.mode]??MATERIALS[state.selected].color)
      const wind=winds[state.wind]
      const ready=stroke&&now>=stroke.readyAt
      const torch=ready&&!stroke.orbit&&state.mode==='heat'&&at
      if(ready&&(torch||!stroke.seen.size))apply(at,dt*1.5)
      accumulator+=dt*state.speed
      const step=1/40
      while(accumulator>=step){
        sim.step(step,wind,+state.rain)
        state.time+=step;accumulator-=step
      }
      if(sim.events.length)state.events=[...new Set([...sim.events.splice(0).reverse(),...state.events])].slice(0,4)
      const cells=sim.cells,inspect=state.mode==='inspect'
      if(sim.fractures.length){
        for(const cell of sim.fractures.splice(0))bench.shatter(cell)
        sound.burst('glass')
      }
      samples.update(cells,state.time,inspect)
      state.burning=bench.update(cells,state.time,dt*state.speed,wind,state.rain,torch,inspect)
      sound.update(dt,state.speed?Math.min(1,state.burning*.11):0,!!torch,0)
      if(now>=nextUI){refresh();nextUI=now+90}
      try{
        if(display.failed)throw display.failed
        display.render(scene,camera)
        $('loading').hidden=true
      }catch(error){
        await display.recover(error)
      }
    }
    requestAnimationFrame(loop)
  }
  function loop(now){
    animate(now).catch(error=>{
      console.error(error)
      $('loading').hidden=false
      $('loading').querySelector('span').textContent='Sandbox stopped. Reload to retry.'
    })
  }
  requestAnimationFrame(loop)
}
