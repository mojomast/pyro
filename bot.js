import {distance,reach} from './job-sim.js'
import {MATERIALS} from './workshop.js'

export const styles=['idle','torch','masher','cautious','expert']

// Independent, reproducible streams for steering and upgrade selection.
export function random(seed){
  let n=17
  for(const c of seed)n=(Math.imul(n,31)+c.charCodeAt(0))>>>0
  return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
}

export function pick(style,choices,rng){
  const priority={
    expert:['shears','siphon','salvage','boiler','aftershock','boot','catch','fuse','brand'],
    cautious:['salvage','catch','boot','siphon'],
    torch:['aftershock','fuse']
  }
  // Preferences guide most picks. Sometimes try a different build.
  if(rng()<.8)for(const id of priority[style]||[])if(choices.some(c=>c.id===id))return id
  return choices[Math.floor(rng()*choices.length)].id
}

// Input model: flat, straight-line travel to within tool reach of a part's
// bounds. No camera raycasts, pathfinding around furniture, pushback or hit
// freeze. 3.2 m/s walking; an expert mixes walking and sprinting (5.8 m/s).
// Movement, aiming, holding, charging and collecting all consume simulation
// time. Only the player's position is written; job.act enforces cooldowns.
const dt=.05
const available=p=>p&&!p.dead&&!p.rubble&&!p.loose
function controls(job,style){
  const {player,site,s,parts}=job
  const speed=style==='expert'?4.8:3.2
  const range=p=>distance(p,player)
  function nearest(candidates){
    return candidates.reduce((a,b)=>!a||range(b)<range(a)?b:a,null)
  }
  function walk(target,stop,pace=speed){
    while(!job.finished()&&stop()){
      const dx=target.x-player.x,dz=target.z-player.z,d=Math.hypot(dx,dz)
      if(d<.01)break
      const k=Math.min(1,dt*pace/d)
      player.x+=dx*k;player.z+=dz*k
      job.step(dt)
    }
  }
  function outside(retreat=false){
    const z=site.z+(player.z>site.z?1:-1)*10.9
    walk({x:site.x,z},()=>retreat||!s.outside,5.8)
  }
  function exit(){
    if(job.finished())return
    // The line is locked until we have loot or a qualified demolition.
    // A premature retreat forces one more trip to the nearest box.
    while(job.playing()&&!s.eligible){
      const p=nearest(parts.filter(p=>available(p)&&p.role==='safe'))
      if(!p)break
      if(p.cracked)loot(p)
      else if(p.heat>.6&&s.water)use('water',p)
      else use('hammer',p)
    }
    outside()
    if(!job.finished()&&!job.escape())throw Error(`No exit at ${s.site}, ${s.phase}`)
  }
  function use(verb,p,charge=1,hold=1.6){
    if(!available(p)||job.finished())return
    walk(p,()=>available(p)&&range(p)>reach[verb]-.2)
    if(!available(p)||range(p)>reach[verb]||job.finished())return
    job.step(style==='expert'?.15:.3) // turn and acquire
    if(verb==='hammer')job.step(.74*charge)
    const dx=p.x-player.x,dz=p.z-player.z,d=Math.hypot(dx,dz)||1
    // Aim at the centre of the visible face. The player can offset the
    // impact point to add torque; bots always try the straight shot.
    const scale=1/Math.max(Math.abs(dx)/(p.maxX-p.x),Math.abs(dz)/(p.maxZ-p.z),1)
    const strike={x:p.x-dx*scale,y:p.y,z:p.z-dz*scale}
    const duration=verb==='torch'||verb==='cutter'?hold:dt
    for(let t=0;t<duration&&available(p)&&!job.finished();t+=dt){
      if(!job.act(verb,p,dt,dx/d,dz/d,charge,strike))break
      job.step(dt)
      if(verb==='torch'&&(p.burning||p.vent||p.kind==='metal'&&p.role==='safe'&&p.heat>.7))break
      if(verb==='cutter'&&p.cut>=1)break
    }
  }
  function loot(p){
    walk(p,()=>available(p)&&p.cracked&&range(p)>1.8)
    if(!job.finished())job.step(.1)
  }
  const entrance=nearest(parts.filter(p=>p.role==='cell'&&p.extra))
  return {range,nearest,exit,outside,use,loot,entrance}
}

// Wet tanks can take a full swing without venting. Heat first in rain.
function launch({use,entrance},weather){
  if(weather==='Rain')use('torch',entrance)
  use('hammer',entrance)
}

// Separate demolition probe, no upgrades. Notch three posts, launch a tank,
// weaken intact posts short of breaking them and heat the frame. Retreat and
// let the fire, load transfer and impacts resolve without further tool use.
export function setup(job){
  const input=controls(job,'expert')
  const {use,nearest,outside,exit}=input
  const posts=job.parts.filter(p=>p.role==='support')
  for(let i=0;i<3;i++)use('cutter',nearest(posts.filter(p=>p.cut<1)))
  launch(input,job.s.weather)
  const pending=new Set(posts)
  while(pending.size&&job.s.phase==='live'){
    const p=nearest([...pending])
    pending.delete(p)
    if(!available(p))continue
    if(!p.cut&&p.consumed<.3)use('hammer',p)
    if(!p.burning&&p.heat<.9)use('torch',p)
  }
  const handsOff=job.s.elapsed
  outside(true) // get clear of burning posts while waiting
  while(job.s.phase==='live')job.step(.25)
  if(job.playing())exit()
  job.step(.1) // collapse is dispatched on the tick after resolution
  return handsOff
}

// A separate pacing experiment: take one box quietly, then follow the
// rotating marks. Pass up tanks and dangerous supports until the final tier.
export function hunt(job){
  const {s,parts}=job
  const {use,loot,nearest,exit}=controls(job,'hunt')
  const box=nearest(parts.filter(p=>p.role==='safe'))
  use('torch',box)
  use('water',box)
  loot(box)
  while(s.phase==='live'&&s.life>45){
    const p=parts[s.mark]
    if(!available(p)||p.cracked||s.elapsed<120&&
      (p.role==='cell'||p.role==='support'&&(s.lost>=3||p.cut===1))){
      job.step(.2)
      continue
    }
    if(p.role==='support'&&s.prep&&p.cut<1)use('cutter',p)
    else use('hammer',p)
    if(p.role==='safe'&&p.cracked)loot(p)
  }
  exit()
}

export function play(job,style,rng,build){
  const {s,parts}=job
  if(style==='idle'){
    job.step(s.seconds)
    return
  }
  const input=controls(job,style)
  const {range,nearest,exit,use,loot,entrance}=input
  if(style==='torch'){
    // Hold the reticle on the entrance tank for three seconds. Never walk
    // after it, re-aim at fresh fuel or request extraction.
    for(let i=0;i<60&&!job.finished();i++){
      if(available(entrance))job.act('torch',entrance,dt,0,-job.dir)
      job.step(dt)
    }
    if(!job.playing()&&!job.finished())throw Error('Entrance burn did not start job')
    while(!job.finished())job.step(.25)
    return
  }
  const expert=style==='expert'
  const posts=()=>parts.filter(p=>available(p)&&p.role==='support')
  const boxes=()=>parts.filter(p=>available(p)&&p.role==='safe')
  if(expert){
    // Notch one corner opposite the aisle before firing. Save the other
    // cuts for marked supports and to control when the warning starts.
    use('cutter',nearest(posts()))
    launch(input,s.weather)
  }else if(style==='cautious'){
    // Go round the explosives. Heat just the nearest box and quench its
    // latch, minimizing the time spent in the room after the clock starts.
    const box=nearest(boxes())
    use('torch',box)
    use('water',box)
  }else use('torch',entrance)
  if(!job.playing())throw Error(`Failed opening: ${s.site}, ${style}`)

  function claim(p){
    if(!p.cracked){
      if(expert&&s.water&&(p.heat>.62||!p.wet&&(s.mark===p.id||s.life<50||p.value>2100))){
        if(p.heat<.7)use('torch',p)
        if(p.heat>.6&&!p.cracked)use('water',p)
      }else if(p.consumed>.85||build.includes('boot')&&p.consumed>.1)use('kick',p)
      else use('hammer',p)
    }
    if(p.cracked)loot(p)
  }
  function demolish(p){
    if(p.role==='support'&&s.prep&&p.cut<1)use('cutter',p)
    else if(p.role==='cell'&&build.includes('fuse'))use('kick',p)
    else if(build.includes('boot')&&p.role==='support'&&p.consumed>.7)use('kick',p)
    else use('hammer',p)
  }
  while(job.playing()){
    const before=s.time
    const safes=boxes(),mark=parts[s.mark]
    if(style==='masher'){
      if(s.life<25||s.phase==='warning')break
      const pool=parts.filter(p=>available(p)&&p.minY<2&&p.role!=='detail'&&range(p)<8)
      if(!pool.length)break
      const p=pool[Math.floor(rng()*pool.length)]
      // Mash short, randomly charged inputs. Collect only by walking near
      // a cracked box; no knowledge of which targets pay, or how to open them.
      use(['torch','hammer','cutter','water','kick'][Math.floor(rng()*5)],p,rng(),.1+rng()*.8)
    }else if(style==='cautious'){
      if(s.loot||!safes.length||s.life<55||s.phase==='warning')break
      claim(nearest(safes))
    }else{
      const warning=s.phase==='warning'
      // Commit to the current action, then reassess. A late swing or a long
      // approach can consume the margin for getting back to an exit.
      if(s.life<29||warning&&s.seconds<1.8)break
      if(!warning&&available(mark)&&!mark.cracked&&!mark.vent&&s.expires-s.elapsed>range(mark)/4.8+.6){
        if(mark.role==='safe')claim(mark)
        else demolish(mark)
      }else if(s.heat<6&&!warning&&safes.length){
        // Build Heat on vulnerable targets before cashing the deep boxes.
        const target=nearest(parts.filter(p=>available(p)&&p.minY<2&&!p.vent&&
          (p.role==='cell'||p.role==='objective'||p.role==='window'||
            p.role==='fuel'&&!MATERIALS[p.kind].hard&&!p.burning&&!p.wet)))
        if(target)use(target.role==='fuel'?'torch':'hammer',target)
        else demolish(nearest(posts()))
      }else if(safes.length){
        claim(safes.sort((a,b)=>b.value-a.value+75*(range(a)-range(b)))[0])
      }else if(!warning)demolish(nearest(posts().filter(p=>p.cut>=1))||nearest(posts()))
      else{
        const nearby=nearest(posts())
        if(nearby&&range(nearby)<4)demolish(nearby)
        else job.step(.2)
      }
    }
    if(s.time===before)job.step(.3) // rejected input / reacquire
  }
  exit()
}
