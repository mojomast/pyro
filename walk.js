import './walk.css'

const eye=-.39+1.7, outer=10.7
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))

function stick(label){
  const pad=document.createElement('div'),knob=document.createElement('i')
  pad.className='walk-stick'
  pad.textContent=label
  pad.append(knob)
  const input={x:0,y:0,reset}
  let pointer=null
  function reset(){
    pointer=null
    input.x=input.y=0
    knob.style.transform=''
  }
  function move(e){
    if(e.pointerId!==pointer)return
    const {left,top,width}=pad.getBoundingClientRect(),r=width/2
    const x=e.clientX-left-r,y=e.clientY-top-r
    const scale=Math.max(r*.72,Math.hypot(x,y))
    input.x=x/scale;input.y=y/scale
    knob.style.transform=`translate(${input.x*r*.6}px,${input.y*r*.6}px)`
  }
  pad.addEventListener('pointerdown',e=>{
    if(pointer!==null)return
    pointer=e.pointerId
    pad.setPointerCapture(pointer)
    move(e)
  })
  pad.addEventListener('pointermove',move)
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    pad.addEventListener(type,e=>{if(e.pointerId===pointer)reset()})
  }
  pad.hidden=true
  document.body.append(pad)
  return {pad,input}
}

export function createWalk({camera,element,paused,motion,onChange,onUnlock,onDenied,district,clearance}){
  const home=camera.position.clone(),rotation=camera.quaternion.clone()
  const pos=home.clone(),view=camera.rotation.clone()
  const move=stick('Move'),look=stick('Look'),keys=new Set()
  const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  const locked=()=>document.pointerLockElement===element
  let active=false,drag=false,wasLocked=false,unlockTime=-Infinity
  let vx=0,vz=0,step=0

  function clear(){
    keys.clear()
    vx=vz=0
    drag=false
    move.input.reset();look.input.reset()
  }
  function sync(){
    const lock=active&&locked()
    const released=wasLocked&&!lock
    if(released){
      unlockTime=performance.now()
      clear()
    }
    wasLocked=lock
    move.pad.hidden=look.pad.hidden=!active||lock||paused()
    onChange(active,lock)
    // Browsers may consume Escape entirely. Ignore deliberate releases for
    // menus, the end of a job and switching back to the turntable.
    if(released&&active&&!paused())onUnlock?.()
  }
  function enter(capture=true){
    if(paused()||locked())return
    if(!active){
      active=true
      step=0
      pos.copy(home).y=district?1.7:eye
      if(district)view.set(.07,0,0,'YXZ')
      else view.set(Math.atan2(1.06-eye,Math.hypot(pos.x,pos.z)),Math.atan2(pos.x,pos.z),0,'YXZ')
      update(0)
      sync()
    }
    // Request synchronously in the entry gesture. Older browsers return void.
    if(capture&&!matchMedia('(pointer: coarse)').matches){
      if(!element.requestPointerLock)return onDenied?.()
      try{element.requestPointerLock()?.catch(()=>{})}catch{onDenied?.()}
    }
  }
  function exit(){
    if(!active)return
    active=false
    clear()
    if(locked())document.exitPointerLock()
    camera.position.copy(home)
    camera.quaternion.copy(rotation)
    camera.updateMatrixWorld()
    sync()
  }
  document.addEventListener('pointerlockchange',()=>{
    if(locked()&&(!active||paused()))document.exitPointerLock()
    else if(active)sync()
  })
  document.addEventListener('pointerlockerror',()=>{
    if(active&&!paused())onDenied?.()
  })
  window.addEventListener('blur',clear)
  window.addEventListener('keydown',e=>{
    // Escape may arrive on either side of the browser's unlock notification.
    if(e.code==='Escape'&&(locked()||performance.now()-unlockTime<250)){
      e.preventDefault()
      e.stopImmediatePropagation()
      if(locked()){
        // A very fast Escape can precede both queued pointerlockchange events.
        wasLocked=true
        document.exitPointerLock()
      }
      return
    }
    if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||paused())return
    if(e.target.isContentEditable||e.target.matches?.('input,textarea,select'))return
    // Remember W and Shift even if the app's entry listener runs second.
    if(!active&&!['KeyW','ShiftLeft','ShiftRight'].includes(e.code))return
    if(/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code)){
      keys.add(e.code)
      if(e.code.startsWith('Arrow'))e.preventDefault()
    }
  },true)
  window.addEventListener('keyup',e=>keys.delete(e.code))
  element.addEventListener('mousedown',e=>{
    if(active&&!paused()&&!locked()&&e.button===2)drag=true
  })
  window.addEventListener('mouseup',e=>{if(e.button===2)drag=false})
  document.addEventListener('mousemove',e=>{
    if(!active||paused()||(!locked()&&!drag))return
    turn(e.movementX*.002,e.movementY*.002)
  })
  function turn(dx,dy){
    view.y-=dx
    view.x=clamp(view.x-dy,-1.5,1.5)
  }
  function update(dt,loadFactor=1){
    if(!active)return
    if(paused()){
      if(locked())document.exitPointerLock()
      if(!move.pad.hidden||keys.size||drag||vx||vz)clear()
      move.pad.hidden=look.pad.hidden=true
      return
    }
    if(move.pad.hidden!==locked())move.pad.hidden=look.pad.hidden=locked()
    dt=clamp(dt,0,.1)
    turn((axis('ArrowRight','ArrowLeft')+look.input.x)*dt*2.2,
      (axis('ArrowDown','ArrowUp')+look.input.y)*dt*1.6)
    const right=axis('KeyD','KeyA')+move.input.x,back=axis('KeyS','KeyW')+move.input.y
    const speed=loadFactor*(keys.has('ShiftLeft')||keys.has('ShiftRight')?5.8:3.2)/Math.max(1,Math.hypot(right,back))
    const c=Math.cos(view.y),s=Math.sin(view.y),blend=1-Math.exp(-14*dt)
    vx+=((right*c+back*s)*speed-vx)*blend
    vz+=((back*c-right*s)*speed-vz)*blend
    if(district)district.move(pos,vx*dt,vz*dt)
    else{
      pos.x+=vx*dt;pos.z+=vz*dt
      // Remove only the radial velocity so strafing slides along either wall.
      const r=Math.hypot(pos.x,pos.z),inner=clearance()
      if(r<inner||r>outer){
        const nx=pos.x/r,nz=pos.z/r,radius=clamp(r,inner,outer)
        const radial=vx*nx+vz*nz
        pos.x=radius*nx;pos.z=radius*nz
        vx-=radial*nx;vz-=radial*nz
      }
    }
    const pace=Math.hypot(vx,vz)
    step+=pace*dt*3.6
    const floorHeight=district?1.7:eye+.39*clamp((3.76-Math.hypot(pos.x,pos.z))/.48,0,1)
    pos.y=floorHeight+(motion()?Math.sin(step)*pace*.004:0)
    camera.position.copy(pos)
    camera.quaternion.setFromEuler(view)
    camera.updateMatrixWorld()
  }
  return {
    enter,exit,update,
    spawn(at,yaw,pitch=-.17){
      clear()
      pos.copy(at)
      view.set(pitch,yaw,0,'YXZ')
      update(0)
    },
    push(x,z){vx+=x;vz+=z},
    get active(){return active},
    get locked(){return active&&locked()},
    get aiming(){
      return active&&!paused()&&(locked()||drag||!!(look.input.x||look.input.y||
        axis('ArrowRight','ArrowLeft')||axis('ArrowUp','ArrowDown')))
    }
  }
}
