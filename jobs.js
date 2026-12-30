import * as T from 'three/webgpu'
import {createDisplay} from './display.js'
import {createWalk} from './walk.js'
import {createEffects} from './effects.js'
import {held} from './arsenal.js'
import {Sound} from './sound.js'
import {buildLandscape} from './district-landscape.js'
import {buildBlocks} from './district-mesh.js'
import {workshopEnvironment} from './models.js'
import {sites as standardSites,collision} from './district-map.js'
import {createJob,tools,reach,distance,bountyValue,grabbable} from './job-sim.js'
import {castVelocity,gravity} from './impacts.js'
import {jobProps} from './job-props.js'
import {jobUI} from './job-ui.js'
import {plan,heavyPlan,heavySites,offers,seedName,upgrades} from './run.js'
import {tint} from './gear.js'
import {TOOLS,debrisKind} from './workshop.js'

const $=id=>document.getElementById(id)
const {min,max,sin,cos}=Math
const artIndex=[0,1,2,5,6]
export async function playJobs(){
  const heavy=new URL(location.href).searchParams.get('mode')==='heavy'
  const sites=heavy?heavySites:standardSites,schedule=heavy?heavyPlan:plan
  const recordKey=heavy?'pyro.heavy.v1':'pyro.runs.v1'
  document.title=heavy?'PYRO • Heavy Works':'PYRO • Ironworks'
  $('loading').querySelector('span').textContent=heavy?'Opening Rail viaduct…':'Opening Central market…'
  $('hud').hidden=true
  const arena=$('arena'),cursor=$('reticle'),contact=$('contact')
  document.body.append(cursor)
  cursor.style.pointerEvents='none'
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const touch=matchMedia('(pointer: coarse)').matches
  const settings={quality:touch?0:2,muted:false,shake:!reduced,music:true,mouseLook:true}
  try{Object.assign(settings,JSON.parse(localStorage.getItem('pyro.preferences')))}catch{}
  const sound=new Sound(),display=await createDisplay($('scene'))
  sound.mute(settings.muted)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(70,1,.055,280)
  scene.fog=new T.FogExp2(0x928894,.012)
  const sun=new T.DirectionalLight(0xffbd83,3.2)
  sun.castShadow=true
  sun.shadow.autoUpdate=false
  sun.shadow.needsUpdate=true
  Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:.5,far:120})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.setScalar(settings.quality?2048:1024)
  sun.shadow.bias=-.00023;sun.shadow.normalBias=.021
  const lights=Array.from({length:3},()=>new T.PointLight(0xff812e,0,12))
  const flash=new T.PointLight(0xff973c,0,16)
  const fill=new T.HemisphereLight(0xb7d8ff,0x95675a,1.48)
  scene.add(sun,sun.target,fill,flash,...lights)
  let environment
  async function reflections(){
    let map=null
    if(settings.quality&&display.backend==='WebGPU'){
      environment??=workshopEnvironment().catch(error=>{
        console.warn('Environment reflections unavailable:',error)
        return null
      })
      map=await environment
    }
    scene.environment=settings.quality&&display.backend==='WebGPU'?map:null
    scene.environmentIntensity=.18
    fill.intensity=scene.environment?1.06:1.48
  }
  const reflectionLoad=reflections()
  const pending=buildBlocks(scene,sites),landscape=buildLandscape(scene,sites)
  const blocks=await pending,props=jobProps(scene)
  await reflectionLoad
  const fx=createEffects(scene),draw=held($('held')),ui=jobUI(command,heavy)
  const tag=document.createElement('div')
  tag.id='job-pickup'
  tag.hidden=true
  document.body.append(tag)
  const layer=$('stream'),ctx=layer.getContext('2d')
  const aim=new T.Vector2(),ray=new T.Raycaster(),spot=new T.Vector3(),v=new T.Vector3()
  const action={charge:0,swing:0,kick:0,hurt:0}
  const floats=[],sparks=[]
  const randomSeed=()=>Math.floor(Math.random()*36**6).toString(36).padStart(6,'0').toUpperCase()
  let route=schedule(seedName(new URL(location.href).searchParams.get('seed'))||randomSeed())
  let stage=0,bank=0
  const build=[]
  let records={}
  try{records=JSON.parse(localStorage.getItem(recordKey))||{}}catch{}
  function tally(){
    s.totalBank=bank+s.bank
    const style=job.site.style
    s.splitBest=records[style]=max(s.bank,Number(records[style])||0)
    if(stage===route.length-1){
      if(s.totalBank>(records.best||0))records.bestSeed=s.seed
      s.record=records.best=max(s.totalBank,Number(records.best)||0)
    }
    try{localStorage.setItem(recordKey,JSON.stringify(records))}catch{}
  }
  let job,s,barriers,targets,dialog='',trigger=null,space=false,release=false,kick=false
  let shake=0,freeze=0,ending=0,slow=0,water=0,shadowAt=0,last=performance.now()
  let hitTimer=0,impactAt=0
  const sprayTarget=new T.Vector3(),listenerRight=new T.Vector3()
  const motion=()=>settings.shake&&!reduced
  const walk=createWalk({camera,element:arena,paused:()=>!!dialog||job?.finished(),motion,
    onUnlock:()=>command('pause'),
    onDenied:()=>ui.toast('Mouse free • right-drag or arrows to look • L to retry',4500),
    district:{move:(pos,x,z)=>barriers?.move(pos,x,z)},onChange:stop})
  function center(){
    aim.set(0,0)
    cursor.style.left=cursor.style.top='50%'
  }
  function stop(){
    trigger=null;space=release=kick=false
    job?.unhook()
    if(s)s.charge=0
    center()
    sound.update(0,0,false,0)
    sound.music({enabled:false})
  }
  function resize(){
    camera.aspect=innerWidth/max(1,innerHeight)
    camera.fov=min(100,70/min(1,Math.sqrt(camera.aspect)))
    camera.updateProjectionMatrix()
    display.resize([.58,.8,1][settings.quality])
    layer.width=innerWidth;layer.height=innerHeight
  }
  function panel(which){
    stop()
    dialog=which
    ui.panel(which,s)
    cursor.hidden=$('held').hidden=!!which
    tag.hidden=true
  }
  function play(){
    panel('')
    if(settings.mouseLook&&!touch)walk.enter()
  }
  function restart(intro=false){
    stop()
    if(job)for(const p of job.parts)if(!p.extra){
      const base=blocks.parts[p.index]
      blocks.pose(base);blocks.update({...base,heat:0,consumed:0})
    }
    const options=route[stage],index=sites.indexOf(options.site)
    job=createJob(blocks.parts.filter(p=>p.site===index),sites[index],{...options,build})
    s=job.s
    Object.assign(s,settings,{backend:display.backend,totalBank:bank,record:records.best||0,splitBest:records[job.site.style]||0,
      choices:offers(s.seed,s.job,build),build:build.map(id=>upgrades.find(u=>u.id===id)),next:route[stage+1]})
    const wet=s.weather==='Rain'
    scene.fog.density=wet?.024:.013
    scene.fog.color.setHex(wet?0x68788e:0x887b86)
    landscape.rain(wet)
    sun.target.position.set(job.site.x,1,job.site.z)
    sun.position.set(job.site.x-34,35,job.site.z+job.dir*26)
    sun.intensity=wet?1.4:2.85
    sun.color.setHex(wet?0xc9dcf6:0xffbd83)
    props.reset(job)
    for(const p of job.parts)if(!p.extra)blocks.pose(p)
    targets=[...job.parts.filter(p=>!p.extra).map(p=>blocks.pickables[p.index]),...props.pickables]
    barriers=collision([...job.parts,...blocks.parts.filter(p=>p.site!==index)],landscape.colliders)
    shake=freeze=ending=slow=water=shadowAt=flash.intensity=0
    hitTimer=impactAt=0
    for(const light of lights)light.intensity=0
    floats.length=sparks.length=0
    for(const key in action)action[key]=0
    fx.clear()
    panel('')
    spawn()
    sun.shadow.needsUpdate=true
    if(intro)panel('start')
    else{
      if(settings.mouseLook&&!touch)walk.enter()
      if(stage)ui.toast(`${s.hook} • ${s.weather}`)
    }
  }
  function spawn(){
    // Cursor play starts with a movable reticle. For mouse-look turn the
    // camera itself toward the same tank or pin, including mirrored lots.
    const target=job.parts.find(p=>heavy?p.role==='pin':p.extra&&p.role==='cell')
    if(settings.mouseLook&&!touch&&target){
      const x=target.x-job.start.x,z=target.z-job.start.z
      walk.spawn(job.start,Math.atan2(-x,-z),Math.atan2(target.y-1.7,Math.hypot(x,z)))
      return
    }
    walk.spawn(job.start,job.site.yaw,heavy?(stage ? .24 : .19):-.19)
    if((stage||heavy)&&target){
      v.set(target.x,target.y,target.z).project(camera)
      aim.set(v.x,v.y)
      cursor.style.left=(1+v.x)*50+'%'
      cursor.style.top=(1-v.y)*50+'%'
    }
  }
  function command(cmd,value){
    if(cmd==='play'&&dialog==='start'){
      play()
      spawn()
      return
    }
    if(cmd==='retry')return restart()
    if(cmd==='pick'&&dialog==='result'&&stage<route.length-1&&s.choices.some(u=>u.id===value)){
      build.push(value);bank+=s.bank;stage++
      return restart()
    }
    if(cmd==='seed'||cmd==='new'){
      route=schedule(cmd==='seed'?seedName(value)||s.seed:randomSeed())
      const url=new URL(location.href)
      url.searchParams.set('seed',route[0].seed)
      history.replaceState(null,'',url)
      build.length=0;stage=bank=0
      return restart()
    }
    if(cmd==='share'){
      const url=new URL(location.href)
      url.searchParams.set('seed',s.seed)
      history.replaceState(null,'',url)
      const done=()=>ui.toast('Run link copied')
      if(navigator.clipboard)navigator.clipboard.writeText(url.href).then(done,()=>window.prompt('Copy run link',url.href))
      else window.prompt('Copy run link',url.href)
      return
    }
    if(cmd==='resume'&&dialog==='pause')return play()
    if(cmd==='pause'&&!job.finished())return panel('pause')
    if(['mute','shake','quality','music','mouseLook'].includes(cmd)){
      if(cmd==='mouseLook')settings.mouseLook=!settings.mouseLook
      if(cmd==='mute')sound.mute(settings.muted=!settings.muted)
      if(cmd==='music')settings.music=!settings.music
      if(cmd==='quality'){settings.quality=(settings.quality+1)%3;resize();reflections()}
      if(cmd==='shake')settings.shake=!settings.shake
      Object.assign(s,settings)
      try{localStorage.setItem('pyro.preferences',JSON.stringify(settings))}catch{}
      return ui.update(s)
    }
    if(['foundry','sandbox','heavy','district','roam'].includes(cmd)){
      const url=new URL(location.href)
      url.searchParams.set('mode',cmd)
      return location.assign(url)
    }
    if(dialog||job.finished())return
    if(cmd==='tool'){job.unhook();space=release=false;s.charge=0;trigger=null;s.tool=value}
    if(cmd==='kick')kick=true
    if(cmd==='exit'&&!job.escape())ui.toast(heavy&&!s.eligible?'Land 2 impacts and drop 2 posts, or drop 5 posts':!job.playing()?'Light something first':
      !s.eligible?'Take gold or drop five supports after entering':'Cross the teal line outside')
  }
  function point(e){
    if(walk.aiming)return center()
    aim.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
    cursor.style.left=e.clientX+'px';cursor.style.top=e.clientY+'px'
  }
  arena.addEventListener('contextmenu',e=>e.preventDefault())
  let lastWheel=-Infinity
  arena.addEventListener('wheel',e=>{
    if(dialog||job.finished()||e.ctrlKey||!e.deltaY)return
    e.preventDefault()
    // One selection per notch, even on a high-resolution trackpad.
    if(e.timeStamp-lastWheel<110)return
    lastWheel=e.timeStamp
    command('tool',(s.tool+tools.length+Math.sign(e.deltaY))%tools.length)
  },{passive:false})
  arena.addEventListener('pointerdown',e=>{
    if(dialog||e.button!==0||trigger!==null||job.finished())return
    if(!walk.locked)arena.setPointerCapture(e.pointerId)
    trigger=e.pointerId;point(e)
  })
  arena.addEventListener('pointermove',e=>{if(!dialog&&(trigger===null||trigger===e.pointerId))point(e)})
  for(const type of ['pointerup','pointercancel','lostpointercapture'])arena.addEventListener(type,e=>{
    if(e.pointerId===trigger){trigger=null;release=type==='pointerup'}
  })
  window.addEventListener('pointerdown',()=>sound.unlock(),{passive:true})
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target.matches?.('input')&&e.code!=='Escape')return
    sound.unlock()
    if(dialog==='start')return
    if(e.code==='KeyR')return restart()
    if(e.code==='Escape'){e.preventDefault();return command(dialog==='pause'?'resume':'pause')}
    if(e.code==='KeyH'&&!job.finished()){
      if(!dialog)panel('pause')
      return ui.help()
    }
    if(dialog||job.finished())return
    if(e.code==='Space'){e.preventDefault();space=true}
    if(e.code==='KeyL')walk.enter()
    if(e.code==='KeyQ')command('kick')
    if(e.code==='KeyE')command('exit')
    if(/^[1-5]$/.test(e.key))command('tool',+e.key-1)
  })
  window.addEventListener('keyup',e=>{if(e.code==='Space'&&space){space=false;release=true}})
  window.addEventListener('resize',resize)
  window.addEventListener('blur',stop)
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&!dialog)command('pause')})
  function aimTool(dt){
    Object.assign(job.player,camera.position)
    if(walk.aiming)center()
    ray.setFromCamera(aim,camera);ray.far=19
    const hit=ray.intersectObjects(targets,false).find(h=>{
      const p=h.object.userData.part
      return p&&!p.dead&&p!==s.hooked&&(!p.rubble||s.tool===4)
    })
    const p=hit?.object.userData.part,verb=kick?'kick':tools[s.tool]
    const close=p&&distance(p,job.player)<=reach[verb],held=space||trigger!==null
    const {x,z}=ray.ray.direction,d=Math.hypot(x,z)||1
    let active=false
    if(hit)spot.copy(hit.point).addScaledVector(ray.ray.direction,-.09)
    if(verb==='hammer'&&held){
      if(!s.charge)sound.job({type:'charge'})
      s.charge=min(1,s.charge+dt/.74)
    }
    if(verb==='winch'){
      if(held){
        if(!s.hooked&&close)job.hook(p)
        job.reel(ray.ray.direction,dt)
        active=!!s.hooked
      }else job.unhook(release?ray.ray.direction:null)
    }else if(kick||release&&['hammer','water'].includes(verb)||held&&verb!=='hammer'){
      if(close)active=job.act(verb,p,dt,x/d,z/d,s.charge,hit.point)
      if(!close&&(held||release||kick))contact.textContent=p?'Step closer':''
      if(active&&(s.tool===0||s.tool===2)&&!kick){
        p.spot=spot.clone()
        fx.work(spot,{...TOOLS[s.tool],hot:true},p.kind,dt)
      }
      if(kick)action.kick=1
      else if(verb==='hammer')action.swing=1
    }
    if(!held)s.charge=0
    kick=release=false
    const predicted=job.preview?.(s.tool===2&&p?.key&&!p.loose?p:null)
    contact.hidden=!p
    cursor.classList.toggle('hot',!!close&&(verb!=='winch'||grabbable(p)||!!s.hooked))
    if(p){
      const label=p.vent?'Venting!':p.loose?p.name:p.role==='safe'?p.cracked?'Gold • walk closer':`Lockbox • ${p.value}`:
        p.role==='support'?p.cut===1?'Notched support':'Support':p.name
      const gap=distance(p,job.player)-reach[verb]
      const load=predicted?` • ${predicted} at risk`:p.stress&&!p.loose?` • ${Math.round(p.stress*100)}% load`:''
      const prefix=s.hooked?'':!close?`Advance ${Math.max(.1,gap).toFixed(1)} m • `:verb==='winch'&&grabbable(p)?'Pull • ':''
      contact.textContent=prefix+label+load+(p.burning?' • burning':p.heat>.58?' • hot':p.wet>.01?' • wet':'')
      // Keep the readout on-screen when aiming off-centre on a phone.
      const edge=min(154,innerWidth*.48)
      const x=(aim.x+1)*innerWidth*.5
      contact.style.left=`calc(50% + ${max(edge-x,min(0,innerWidth-edge-x))}px)`
      contact.style.setProperty('--heat',`${100*(s.tool===2?p.cut:s.tool===1?p.consumed:p.heat)}%`)
    }
    s.goal=hint(p,held)
    return active
  }
  function hint(p,held){
    const extract=touch?'Tap Extract':'Press E to extract'
    if(s.phase==='warning'){
      if(!s.eligible)return s.lost>=5?'Step inside, then back out to extract':heavy?'Drop five supports to escape':'Grab gold to unlock extraction'
      return s.outside?`${extract} now!`:'Follow the teal arrow outside!'
    }
    if(s.hooked)return s.charge<.95?'Keep holding • aim at a support':'Release to throw • aim a little high'
    if(p?.vent)return 'Tank venting • stand back!'
    if(p?.role==='cell'&&s.tool===0&&held&&distance(p,job.player)<=reach.torch)
      return 'Keep heating until the tank vents'
    if(s.eligible&&s.outside)return `${extract} • bank ${s.score.toLocaleString('en-US')} pts`
    if(s.eligible&&(!s.loot||s.life<38||s.loot===s.lootTotal||s.elapsed-s.lastPickup<7))
      return 'Exit unlocked • follow the teal arrow outside'
    if(s.tool===2){
      if(p?.cut===1)return touch?'Use the winch to pull the post':'5 • Pull the notched post with the winch'
      if(!s.prep)return 'Cuts spent • switch tools'
      return heavy?'Hold on a post • teal shows what could fall':'Hold on a striped support to notch it'
    }
    if(p?.role==='support'&&s.tool===4)return grabbable(p)?'Hold to pull the weakened post free':
      s.prep?touch?'Notch the post with the cutter first':'3 • Notch the post with the cutter first':'Weaken the post with the hammer'
    if(heavy){
      if(s.eligible)return 'Follow the exit arrow or drop five posts'
      if(s.phase==='case'&&s.tool===4)return 'Hold the winch on the striped pin to drop the weight'
      if(s.impacts<2)return 'Throw cargo at two different targets with the winch'
      if(!s.prep)return 'Hammer weakened posts or pull with the winch'
      return touch?'Drop two posts • cut, then pull':'Drop two posts • 3 notch, then 5 pull'
    }
    if(s.tool===4&&!s.eligible)return 'Hold cargo to reel it in • release to throw'
    if(s.loot&&!held&&!p?.cracked){
      if(s.jackpot)return 'Jackpot! Drop the frame or get outside'
      if(s.elapsed>=120)return 'Hit a gold mark for the jackpot!'
      const next=Math.ceil(30-s.elapsed%30)
      return `Hit gold marks • +${bountyValue(s)} × Heat • raise in ${next}s`
    }
    if(s.tool===3)return s.water?'Cool a path • steam hot metal':'Out of water • switch tools'
    if(s.phase==='case'){
      if(s.tool===1){
        if(p?.role==='cell'&&p.wet>.01&&!held)return 'Wet tank • use the torch to ignite it'
        return s.charge>.75?'Release to launch!':'Charge a swing • launch a red tank'
      }
      if(touch)return 'Hold on the red tank to ignite • left stick to move'
      return settings.mouseLook||walk.locked?'Hold left click on the red tank • WASD to move':'Hold on the red tank • right-drag to look'
    }
    if(s.outside)return touch?'Move inside • gold unlocks extraction':'W to enter • gold unlocks extraction'
    if(p?.cracked)return 'Walk up to collect the gold'
    if(s.tool===1)return held?s.charge>.9?'Release now!':'Charging…':p?.role==='safe'&&p.consumed>.4?'Charge and release again to open the box':'Hold to charge • release to smash a lockbox'
    if(p?.role==='safe'&&p.heat>.58&&s.water)return touch?'Spray the hot lock':'4 • Spray the hot lock'
    if(s.life<38&&s.water)return 'Spray a path • get outside'
    if(s.loot)return 'Follow the teal arrow out or take more'
    return touch?'Use the hammer on gold lockboxes':'2 • Smash a gold box, then get out'
  }
  function events(){
    let bursts=0,loudest=null
    for(const e of job.events){
      const {type,p}=e
      if(type==='impact'){
        if(!loudest||e.point.energy>loudest.point.energy)loudest=e
        continue
      }
      if(p)v.set(p.x,p.y,p.z)
      sound.job(e)
      switch(type){
        case 'slam':
          hitTimer=.22
          ui.toast(`Impact • ${Math.round(e.energy)} J${heavy&&s.impacts<=2?` • ${s.impacts}/2`:''}`,900)
          break
        case 'shear':
          if(bursts++<4)fx.burst(v,p.kind,tint[p.kind],.45,false)
          sun.shadow.needsUpdate=true
          break
        case 'short':
          fx.impact({...v,nx:0,ny:1,nz:0},'metal',1,true)
          flash.color.setHex(0x8bdcff);flash.position.copy(v);flash.intensity=160
          break
        case 'chain':
          if(p&&floats.length<14)floats.push({pos:v.clone(),amount:e.amount,life:1})
          break
        case 'hit':case 'kick':
          freeze=.035+.055*e.power;shake=.12+e.power*.15
          hitTimer=.19
          fx.impact({x:spot.x,y:spot.y,z:spot.z,nx:-ray.ray.direction.x,ny:-ray.ray.direction.y,
            nz:-ray.ray.direction.z},p.kind,.28+.72*e.power,p.burning)
          break
        case 'break':
          if(bursts++<4){fx.burst(v,p.kind,tint[p.kind],.72,e.hot);sound.burst(debrisKind(p.kind))}
          sun.shadow.needsUpdate=true
          break
        case 'vent':ui.toast('Tank venting • back up!',850);break
        case 'open':if(!p.dead)ui.toast('Lock open • walk up to the gold',1500);break
        case 'blast':
          fx.burst(v,'metal',0xff7818,2.2,true)
          fx.pressure(v,e.radius,false,settings.quality)
          props.scorch(v,e.radius)
          flash.color.setHex(0xff973c);flash.position.copy(v);flash.intensity=220
          shake=.39;freeze=.052
          break
        case 'steam':fx.pressure(v,e.radius,true,settings.quality);fx.vapor(v,.6,4,true);break
        case 'sand':fx.vapor(v,.6,4);break
        case 'splash':water=.24;sprayTarget.copy(spot);fx.vapor(spot,.19,3,true);break
        case 'ember':sparks.push({from:v.clone(),to:e.to,t:0});break
        case 'cut':hitTimer=.16;ui.toast('Support notched • '+s.prep+' cuts left');break
        case 'hurt':action.hurt=1;shake=.14;break
        case 'push':{
          const dx=job.player.x-p.x,dz=job.player.z-p.z,k=e.power*19/max(.2,Math.hypot(dx,dz))
          walk.push(dx*k,dz*k);break
        }
        case 'loot':
          s.lastPickup=s.elapsed
          ui.toast(`Gold secured • ${s.loot} / ${s.lootTotal}${s.eligible?' • Exit unlocked':''}`)
          break
        case 'bounty':ui.toast(`${s.jackpot?'Jackpot':'Marked hit'} • +${e.bonus} × Heat`);sound.job({type:'cash'});break
        case 'warning':ui.toast('Last chance • get out!');break
        case 'shock':ui.toast('Another post down • time lost!');shake=.22;break
        case 'lastCall':
          ui.toast(s.loot<s.lootTotal?'5 seconds • double loot!':'5 seconds • extract!')
          sound.job({type:'warning'})
          break
        case 'escape':case 'caught':
          tally()
          stop();cursor.hidden=$('held').hidden=true
          break
        case 'collapse':
          slow=motion() ? .72 : 0;shake=.38
          s.dustAt=s.time+.52
          break
      }
    }
    // A collapsing bay may register dozens of contacts at once. Let its
    // strongest hit read clearly and keep audio/particle budgets bounded.
    if(loudest&&s.time>=impactAt){
      const {point,source,p}=loudest
      const kind=['metal','glass'].includes(p.kind)?p.kind:source.kind
      const power=min(1,Math.sqrt(point.energy/210))
      listenerRight.setFromMatrixColumn(camera.matrixWorld,0)
      v.copy(point).sub(camera.position)
      const gain=1/(1+.004*v.lengthSq()),pan=.83*v.normalize().dot(listenerRight)
      sound.job({type:'impact',kind,power,pan,gain})
      fx.impact(point,kind,power,source.burning||p.burning)
      if(power>.76)shake=max(shake,.16*power*gain)
      impactAt=s.time+(settings.quality ? .042 : .093)
    }
    job.events.length=0
  }
  function rigging(w,h){
    const screen=p=>{
      v.copy(p).project(camera)
      return v.z>0&&v.z<1
    }
    ctx.save()
    ctx.lineWidth=2
    if(s.hooked){
      const b=s.hooked.body
      if(screen(b.interpolatedPosition)){
        const x=w*(1+v.x)/2,y=h*(1-v.y)/2
        ctx.lineCap='round'
        ctx.beginPath()
        ctx.moveTo(w*.79,h*.58)
        ctx.quadraticCurveTo((x+w*.79)/2,(y+h*.58)/2+36*(1-s.charge),x,y)
        ctx.strokeStyle='#07161c';ctx.lineWidth=6;ctx.stroke()
        ctx.strokeStyle='#a9b2ad';ctx.lineWidth=3;ctx.stroke()
        ctx.setLineDash([6,10]);ctx.lineDashOffset=-s.time*120
        ctx.strokeStyle='#18ffdd';ctx.stroke()
        ctx.setLineDash([])
        ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.stroke()
      }
      // Free flight only. Stop the sight at the first fixed obstacle;
      // a tumbling or ricocheting piece can still take a different path.
      const speed=castVelocity(b,ray.ray.direction,s.charge)
      const radius=min(.5,b.shapes[0].halfExtents.y)
      for(let i=1;i<=22;i++){
        const t=i*.052
        v.copy(b.position).addScaledVector(speed,t)
        v.y-=gravity*t*(t+1/60)*.5
        const hit=v.y<=radius||job.parts.some(p=>!p.loose&&!p.dead&&p.body&&distance(p,v)<radius)
        if(!screen(v))break
        ctx.fillStyle=hit?'#ffb749':'#acfff4'
        ctx.strokeStyle='#042526b0';ctx.lineWidth=2
        ctx.beginPath();ctx.arc(w*(1+v.x)/2,h*(1-v.y)/2,hit?5:2.4,0,Math.PI*2)
        ctx.stroke();ctx.fill()
        if(hit)break
      }
    }else if(heavy){
      for(const p of job.parts){
        if(p.dead||p.loose||p.role!=='pin'&&!(p.stress>1))continue
        if(!screen(p)||Math.abs(v.x)>.93||Math.abs(v.y)>.8)continue
        const x=w*(1+v.x)/2,y=h*(1-v.y)/2
        const hot=p.stress>1
        ctx.strokeStyle=hot?'#ff6139':'#5affdf'
        ctx.shadowBlur=5;ctx.shadowColor='#000'
        ctx.beginPath();ctx.arc(x,y,15,0,Math.PI*2);ctx.stroke()
        ctx.fillStyle=ctx.strokeStyle
        ctx.textAlign='center';ctx.font='bold 15px "Barlow Condensed",sans-serif'
        ctx.fillText(hot?'OVERLOAD':'PIN',x,y-22)
      }
    }
    ctx.restore()
  }
  function overlay(dt){
    const w=layer.width,h=layer.height
    ctx.clearRect(0,0,w,h)
    tag.hidden=true
    if(job.finished())return
    if(s.weather==='Rain'&&(s.outside||s.lost>=5)){
      ctx.strokeStyle='#b6deff57';ctx.lineWidth=1;ctx.beginPath()
      for(let i=0;i<155;i++){
        const x=((i*187.3+s.time*job.wind.x*210)%w+w)%w,y=(i*211+s.time*(690+17*(i%19)))%h
        ctx.moveTo(x,y);ctx.lineTo(x+job.wind.x*3,y+13)
      }
      ctx.stroke()
    }
    if(action.hurt||s.life<35){
      const grad=ctx.createRadialGradient(w/2,h/2,h*.2,w/2,h/2,w*.62)
      grad.addColorStop(0,'transparent');grad.addColorStop(1,`rgba(240,45,0,${max(.38,action.hurt)})`)
      ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
    }
    if(water>0){
      v.copy(sprayTarget).project(camera)
      if(v.z<1&&v.z>0){
        const x=w*(1+v.x)/2,y=h*(1-v.y)/2
        ctx.save()
        ctx.lineCap='round'
        ctx.setLineDash([11,5,4,3,24,7])
        for(let i=0;i<11;i++){
          const spread=sin(i*12.3+s.time*51)*13
          ctx.lineWidth=i%3+1
          ctx.lineDashOffset=water*2700+i*47
          ctx.strokeStyle=`rgba(${i%2?138:211},229,255,${water*2.5})`
          ctx.beginPath();ctx.moveTo(w*.79,h*.58)
          ctx.quadraticCurveTo((w*.79+x)/2+spread,(h*.58+y)/2-34+spread,x+spread,y+cos(i*19)*12)
          ctx.stroke()
        }
        ctx.restore()
      }
      water-=dt
    }
    if(s.hooked||heavy)rigging(w,h)
    if(s.charge||hitTimer>0){
      ctx.save()
      ctx.translate(w*(1+aim.x)/2,h*(1-aim.y)/2)
      ctx.lineWidth=3
      if(s.charge){
        ctx.strokeStyle=s.charge>.76?'#ffdf73':'#ff792e'
        ctx.beginPath();ctx.arc(0,0,17,-Math.PI/2,Math.PI*(2*s.charge-.5));ctx.stroke()
      }else{
        ctx.globalAlpha=min(1,hitTimer*10);ctx.strokeStyle='#ffda88'
        for(let i=0;i<4;i++){
          ctx.beginPath();ctx.moveTo(11,11);ctx.lineTo(18,18);ctx.stroke()
          ctx.rotate(Math.PI/2)
        }
      }
      ctx.restore()
    }
    ctx.textAlign='center';ctx.font='bold 21px "Barlow Condensed",sans-serif'
    // Anchor the label to the box rather than the reticle. The safe can
    // still contain gold after a successful hit from across the aisle.
    let best=Infinity,nearest=null,nearDistance=Infinity
    if(job.playing()&&!dialog&&!s.hooked)for(const box of job.parts){
      if(box.dead||box.role!=='safe')continue
      const d=distance(box,job.player),priority=d+(box.cracked?0:1.5)
      if(priority<nearDistance){nearest=box;nearDistance=priority}
      v.set(box.x,box.y,box.z).project(camera)
      if(v.z>=1||v.z<=0||Math.abs(v.x)>.87||Math.abs(v.y)>.78)continue
      if(priority>=best||d>8)continue
      best=priority
      tag.hidden=false
      tag.style.left=(1+v.x)*50+'%';tag.style.top=(1-v.y)*50+'%'
      tag.dataset.open=String(box.cracked)
      tag.dataset.near=String(d<=reach.hammer)
      tag.textContent=box.cracked?`Collect • ${d.toFixed(1)} m`:box.heat>.58&&s.water?'Hot lock • spray':`Gold • ${d.toFixed(1)} m`
    }
    const mark=job.parts[s.mark]
    const guideGold=!heavy&&!s.eligible&&nearest&&tag.hidden
    if(!s.outside&&job.playing()&&(s.eligible||guideGold)){
      const dz=job.player.z>job.site.z?1:-1
      const color=guideGold?'#ffcf53':'#52ffdd'
      const dx=(guideGold?nearest.x:job.site.x)-job.player.x
      const z=(guideGold?nearest.z:job.site.z+dz*8)-job.player.z
      camera.getWorldDirection(v)
      const a=Math.atan2(v.x*z-v.z*dx,v.x*dx+v.z*z)
      const x=w/2+sin(a)*min(w*(touch?.24:.37),310),y=h/2-cos(a)*h*.23
      ctx.save();ctx.translate(x,y);ctx.rotate(a)
      ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,-16);ctx.lineTo(13,9);ctx.lineTo(0,3);ctx.lineTo(-13,9);ctx.fill()
      ctx.restore()
      ctx.fillStyle=color;ctx.font='bold 16px "Barlow Condensed",sans-serif';ctx.fillText(guideGold?'GOLD':'EXIT',x,y+31)
    }
    if(mark&&!mark.dead&&!mark.rubble&&s.phase==='live'){
      v.set(mark.x,Math.min(2.2,mark.y+.95),mark.z).project(camera)
      const x=w*(1+v.x)/2,y=h*(1-v.y)/2
      if(v.z>0&&v.z<1&&x>38&&x<w-38&&y>120&&y<h-125){
        ctx.fillStyle='#0a0907d9';ctx.fillRect(x-36,y-30,72,23)
        ctx.fillStyle='#ffd45c';ctx.font='bold 15px "Barlow Condensed",sans-serif'
        ctx.fillText(`+${bountyValue(s)}  ${Math.ceil(s.expires-s.elapsed)}s`,x,y-13)
        ctx.beginPath();ctx.moveTo(x-7,y-5);ctx.lineTo(x+7,y-5);ctx.lineTo(x,y+2);ctx.fill()
      }else{
        const right=(x>w/2)===(v.z<1)
        ctx.fillStyle='#ffcf53';ctx.font='bold 17px "Barlow Condensed",sans-serif'
        ctx.fillText(right?'Bonus ›':'‹ Bonus',right?w-45:45,h*.46)
      }
    }
    for(let i=floats.length-1;i>=0;i--){
      const f=floats[i]
      f.life-=dt
      if(f.life<=0){floats.splice(i,1);continue}
      v.copy(f.pos);v.y+=1.6-f.life;v.project(camera)
      if(v.z>1||v.z<0)continue
      const x=w*(1+v.x)/2,y=h*(1-v.y)/2
      ctx.globalAlpha=min(1,f.life*3);ctx.strokeStyle='#1d100b';ctx.lineWidth=3
      ctx.fillStyle=f.amount>500?'#ffcf4a':'#fff'
      ctx.strokeText('+'+f.amount,x,y);ctx.fillText('+'+f.amount,x,y)
    }
    ctx.globalAlpha=1
  }
  function update(real){
    const dt=freeze>0?0:real*(slow>0?.29:1)
    freeze-=real;slow-=real
    hitTimer-=real
    for(const key of ['swing','kick','hurt'])action[key]=max(0,action[key]-dt*2.6)
    walk.update(dt)
    const active=!job.finished()&&dt>0&&aimTool(dt)
    job.step(dt)
    job.physics.interpolate()
    events()
    if(job.finished()){
      ending+=real
      if(s.dustAt&&s.time>=s.dustAt){
        s.dustAt=0
        fx.dustWave(v.set(job.site.x,0,job.site.z),settings.quality?94:46)
        shake=.3
      }
      s.goal=s.reason
      const drift=motion()&&s.collapsed?1-Math.exp(-ending*.9):0
      const distance=(heavy?16:13.5)+max(0,1-camera.aspect)*9+drift*1.55
      camera.position.set(job.site.x+job.dir*(.6+drift*1.68),3.7+drift*1.5,job.site.z+job.dir*distance)
      camera.lookAt(job.site.x,(heavy?4.3:2.62)-drift*.85,job.site.z)
      if(ending>(s.collapsed?2.75:1.05))panel('result')
    }
    props.update(job)
    const live=[]
    let moving=false
    for(const p of job.parts){
      const awake=p.loose&&p.body.sleepState!==2
      if(awake)moving=true
      if(!p.extra){
        if(!p.hidden&&(awake||p.wasAwake||p.dead))blocks.pose(p)
        p.wasAwake=awake
        blocks.update(p)
      }
      if(p.dead)continue
      if(p.vent)fx.vapor(v.set(p.x,p.y+.8,p.z),dt,4,true)
      if(!p.burning&&p.heat>.71&&!p.vent)fx.vapor(v.set(p.x,p.y,p.z),dt,.42)
      if(!p.burning)continue
      p.center??=new T.Vector3()
      p.center.set(p.x,p.y,p.z)
      p.distance=p.center.distanceToSquared(camera.position)
      live.push(p)
    }
    if(moving&&s.time>shadowAt){sun.shadow.needsUpdate=true;shadowAt=s.time+(settings.quality ? .084 : .27)}
    live.sort((a,b)=>a.distance-b.distance)
    // Give the closest sources first claim on the fluid atlas, then run
    // smaller tongues along broad sills instead of one flame at the centre.
    const limit=settings.quality?22:10
    let spare=limit-live.length
    for(let i=0;i<min(limit,live.length);i++){
      const p=live[i],wide=p.size&&max(p.size.x,p.size.z)
      const size=min(2.62,1+(p.size?.length()??1)*.36)*(.93+.14*sin(p.id*17.1)+.07*sin(s.time*4+p.id))
      const root=!p.loose&&p.spot||p.center
      fx.fire(root,size,tint[p.kind],p.kind)
      if(!(wide>1.4)||p.loose||p.spot)continue
      for(const side of [-1,1]){
        if(spare<=0)break
        v.copy(root)
        v[p.size.x>=p.size.z?'x':'z']+=side*wide*.58
        v.y-=min(.24,p.size.y*.45)
        fx.fire(v,size*(.49+.19*sin(p.id+side*2)),tint[p.kind],p.kind)
        spare--
      }
    }
    for(let i=sparks.length-1;i>=0;i--){
      const a=sparks[i]
      a.t+=dt
      if(a.t>1){sparks.splice(i,1);continue}
      v.lerpVectors(a.from,a.to,a.t);v.y+=9*a.t*(1-a.t)
      fx.fire(v,.65,0xff8812,'paper')
    }
    lights.forEach((l,i)=>{
      const p=live[i]
      const intensity=p?31+sin(s.time*17+i)*6+cos(s.time*31+p.id)*4:0
      l.intensity+=(intensity-l.intensity)*(1-Math.exp(-dt*15))
      if(p){
        l.position.copy(!p.loose&&p.spot||p.center)
        l.position.y+=.5
        l.position.lerp(camera.position,min(.14,.48/Math.sqrt(p.distance+.01)))
      }
    })
    flash.intensity*=Math.exp(-dt*9)
    if(motion()&&shake>.001){
      camera.position.y+=shake*sin(s.time*116)*.44
      camera.rotateX(shake*.11*cos(s.time*68))
    }
    shake*=Math.exp(-dt*8)
    camera.updateMatrixWorld()
    fx.update(dt,s.time,job.wind);landscape.update(s.time)
    overlay(dt)
    action.charge=s.charge
    if(!job.finished())draw(s.time,artIndex[s.tool],active,true,action)
    sound.update(dt,min(1,live.reduce((n,p)=>n+1/(4+p.distance*.08),0)),active&&s.tool!==1&&s.tool!==3,s.tool===4?5:s.tool)
    sound.music({heat:s.heat,phase:s.phase,life:s.life,chain:s.chain,enabled:settings.music&&!dialog})
    ui.update(s)
  }
  resize();walk.enter(false);restart(true)
  async function frame(now){
    const dt=min(.12,max(.001,(now-last)*.001))
    last=now
    if(!document.hidden&&innerWidth&&innerHeight){
      if(!dialog)update(dt)
      else walk.update(0)
      if(!dialog||display.checking||!$('loading').hidden)try{
        if(display.failed)throw display.failed
        display.render(scene,camera,settings.quality===2)
        $('loading').hidden=true
      }catch(error){
        stop()
        await display.recover(error)
        await reflections()
        s.backend=display.backend
        sun.shadow.needsUpdate=true
      }
    }
    requestAnimationFrame(frame)
  }
  await frame(last)
}
