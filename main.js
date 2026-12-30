import './style.css'
import * as T from 'three/webgpu'
import {Game} from './game.js'
import {feedback,label,debrisKind} from './workshop.js'
import {fieldKit,tint} from './gear.js'
import {createEffects} from './effects.js'
import {buildTarget} from './targets.js'
import {Sound} from './sound.js'
import {setupStage} from './stage.js'
import {held,stream} from './arsenal.js'
import {setupUI} from './ui.js'
import {createWalk} from './walk.js'

const $=id=>document.getElementById(id)
async function main(){
  const canvas=$('arena'),game=new Game(),sound=new Sound()
  const stage=await setupStage($('scene'))
  const {scene,camera,chunks,model,flame,display}=stage
  const kit=fieldKit(scene,camera,game)
  const particles=new T.Group()
  scene.add(particles)
  const fx=createEffects(particles), drawHeld=held($('held')),jet=stream($('stream'),$('held'))
  const options={quality:2,muted:false,mouseLook:true,shake:!matchMedia('(prefers-reduced-motion: reduce)').matches}
  const prefKey='pyro.preferences'
  try{Object.assign(options,JSON.parse(localStorage.getItem(prefKey)))}catch{}
  const resize=()=>{
    stage.resize([.6,.8,1][options.quality],walk.active)
    jet.resize()
  }
  function save(){
    try{localStorage.setItem(prefKey,JSON.stringify(options))}catch{}
    resize()
  }
  const ray=new T.Raycaster(),aim=new T.Vector2(),cursor=$('reticle')
  const contact=$('contact')
  const home=camera.position.clone(),keys=new Set()
  let firing=false,drag=null,angle=0,clock=0,finish=0,shake=0,ui
  let inspecting=false,loading=false
  const walk=createWalk({
    camera,element:canvas,paused:()=>loading||ui.paused,motion:()=>options.shake,
    onUnlock:()=>ui.open('settings'),onDenied:()=>ui.toast('Right-drag to look · L to retry mouse capture'),
    clearance:()=>model.scale.x*(game.state.contract===7?2.6:2.37),
    onChange(active,locked){
      stop()
      stage.lens(active)
      $('hud').classList.toggle('walking',active)
      $('walk').setAttribute('aria-pressed',active)
      $('walk').querySelector('span').textContent=active?'Stand':'Walk'
      $('move-hint').textContent=active?locked?'WASD · Shift to sprint · Esc to pause':'WASD · Right-drag to look · L to lock':'Drag to rotate'
      $('touch-hint').textContent=active?'Move / Look':'Swipe to rotate'
    }
  })
  resize()
  function center(){
    aim.set(0,0);cursor.style.left='50%';cursor.style.top='50%'
  }
  function stop(){
    firing=false;drag=null;keys.clear()
    cursor.hidden=false
    contact.hidden=true
    center()
    sound.update(0,0,false,game.state.tool)
  }
  function inspect(value){
    stop()
    inspecting=value
    particles.visible=flame.visible=!value
    $('inspect').setAttribute('aria-pressed',value)
    $('inspect').querySelector('span').textContent=value?'Resume':'Cutaway'
    $('fire-hint').textContent=value?'Inspect · Paused':'Hold to work'
    $('held').hidden=$('stream').hidden=value
    for(const [i,part] of chunks.entries()){
      part.object.visible=(!value||part.inside)&&!game.parts[i]?.dead
    }
  }
  function toggleCutaway(){
    if(loading||ui.paused||game.done)return
    if(!inspecting&&!chunks.some((p,i)=>p.inside&&!game.parts[i].dead))return ui.toast('No interior parts remain.')
    inspect(!inspecting)
  }
  function toggleWalk(){
    if(walk.active)walk.exit()
    else walk.enter(options.mouseLook)
  }
  async function start(index,tier=0){
    if(!game.selectContract(index))return
    loading=true
    $('loading').hidden=false
    if(inspecting)inspect(false)
    walk.exit()
    stop();angle=shake=finish=0
    camera.position.copy(home)
    fx.clear()
    try{await stage.load(index,buildTarget)}
    catch(error){
      console.error(error)
      $('loading').querySelector('span').textContent='Could not load the target. Reload to retry.'
      return
    }
    game.start(index,chunks.map(p=>p.type),chunks.map(p=>p.center),tier,chunks.map(p=>p.inside))
    model.scale.setScalar(1+.025*tier+(index===7?.15:0))
    scene.fog.color.set(tier?0x47212a:0x111c28)
    ui.refresh();sound.cue('start')
    model.updateMatrixWorld()
    loading=false
  }
  function activate(){
    if(inspecting||loading)return
    kit.toggle(ui)
  }
  ui=setupUI(game,sound,options,{start,stop,save,activate,resume:()=>{if(walk.active)walk.enter(options.mouseLook)},get backend(){return display.backend}})
  await start(game.state.contract)
  $('walk').addEventListener('click',toggleWalk)
  $('inspect').addEventListener('click',toggleCutaway)
  function point(e){
    if(walk.aiming)return center()
    const x=e.clientX,y=e.clientY
    aim.set(x/innerWidth*2-1,1-y/innerHeight*2)
    cursor.style.left=x+'px';cursor.style.top=y+'px'
  }
  window.addEventListener('resize',resize)
  window.addEventListener('pointerdown',()=>sound.unlock(),{passive:true})
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  canvas.addEventListener('pointerdown',e=>{
    if(loading||ui.paused||drag||game.done||(walk.active&&e.button===2))return
    if(!walk.locked)canvas.setPointerCapture(e.pointerId)
    drag={x:e.clientX,start:e.clientX,id:e.pointerId,rotate:e.button===2,touch:e.pointerType==='touch',time:performance.now()}
    point(e);firing=!drag.rotate&&!drag.touch
  })
  canvas.addEventListener('pointermove',e=>{
    if(ui.paused)return
    if(drag&&drag.id!==e.pointerId)return
    if(!walk.active&&drag?.touch&&(!firing||inspecting)&&Math.abs(e.clientX-drag.start)>8)drag.rotate=true
    if(drag?.rotate){
      angle+=(e.clientX-drag.x)*.012;drag.x=e.clientX
    }else point(e)
  })
  function release(e){
    if(drag?.id===e.pointerId){
      if(drag.touch)stop()
      drag=null;firing=false
    }
  }
  canvas.addEventListener('pointerup',release)
  canvas.addEventListener('lostpointercapture',release)
  canvas.addEventListener('pointercancel',release)
  window.addEventListener('keydown',e=>{
    if(e.repeat||loading||e.ctrlKey||e.metaKey||e.altKey)return
    sound.unlock()
    if(e.code==='Escape'){ui.escape();return}
    if(ui.paused)return
    if(e.code==='KeyV')return toggleWalk()
    if(e.code==='KeyW'&&!walk.active)return walk.enter(options.mouseLook)
    if(e.code==='KeyL'&&walk.active)return walk.enter()
    if(e.code==='KeyC')return toggleCutaway()
    if(e.code==='KeyM')return $('district').click()
    if(e.code==='Space')e.preventDefault()
    keys.add(e.code)
    if(/^[1-5]$/.test(e.key))ui.choose(+e.key-1)
    if(e.code==='KeyR')ui.open('restart')
    if(e.code==='KeyF')activate()
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  window.addEventListener('blur',stop)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&!ui.paused&&game.elapsed>0&&!game.done)ui.open('settings')
  })
  const spot=new T.Vector3(),sum=new T.Vector3(),color=new T.Color(),hot=new T.Color()
  function pick(){
    ray.setFromCamera(aim,camera)
    return ray.intersectObject(model,true).find(hit=>{
      const {object}=chunks[hit.object.userData.chunk]
      if(!object.visible||!hit.object.visible)return false
      const {damage,ignition}=object.userData
      if(!damage||hit.object!==object)return true
      // Let a tool pass through the opening left by the eroding wood shader.
      const {x,y}=hit.uv
      const wave=Math.sin(x*28+Math.sin(y*13))*.048
      return damage.value*1.68-Math.abs(x-ignition.value)*1.15+wave<.82
    })
  }
  function simulate(dt){
    kit.update()
    if(walk.aiming)center()
    if(!walk.active){
      if(keys.has('KeyA'))angle-=dt*2.3
      if(keys.has('KeyD'))angle+=dt*2.3
    }
    model.rotation.y=T.MathUtils.damp(model.rotation.y,angle,16,dt)
    model.updateMatrixWorld()
    if(inspecting){
      const hit=pick()
      contact.hidden=!hit
      if(hit){
        const {object,type}=chunks[hit.object.userData.chunk]
        contact.textContent=`${(object.userData.name||object.name).replaceAll('_',' ').replace(/\.\d+$/,'')} · ${label(type)}`
        contact.style.setProperty('--heat','100%')
      }
      return
    }
    if(drag?.touch&&!drag.rotate&&performance.now()-drag.time>115)firing=true
    const working=firing||keys.has('Space'),profile=game.tool
    const hit=!game.done&&(working||game.gear===1||game.gear===2)?pick():null
    const far=hit&&walk.active&&hit.distance>profile.reach
    const index=working&&hit&&!far?hit.object.userData.chunk:-1
    game.update(dt,index)
    const using=index!==-1&&!game._refilling
    contact.hidden=!hit
    if(hit){
      const part=game.parts[hit.object.userData.chunk]
      const distance=game.gear===1?`${hit.distance.toFixed(1)} m · `:''
      contact.textContent=distance+(far&&working?'Move closer or press V for stand':game._refilling?'Resting':feedback(part,part.material,profile,using,game.gear===2))
      contact.style.setProperty('--heat',`${100*(profile.hot&&!part.burning?part.heat:part.consumed)}%`)
    }
    const tool=game.state.tool
    let count=0,burst=0
    sum.set(0,0,0);color.set(0)
    if(using){
      spot.copy(hit.point).addScaledVector(ray.ray.direction,-.06)
      fx.work(spot,profile,chunks[index].type,dt)
      const piece=chunks[index]
      if(!piece.contact){
        piece.contact=model.worldToLocal(spot.clone())
        if(piece.thermal&&game.parts[index].consumed<.15)
          piece.object.worldToLocal(piece.thermal.origin.value.copy(hit.point))
        if(piece.object.userData.ignition&&piece.object===hit.object&&game.parts[index].consumed<.15)
          piece.object.userData.ignition.value=hit.uv.x
      }
      if(profile.hot){sum.copy(spot);color.set(profile.color);count++}
    }
    const emit=[]
    for(let i=0;i<chunks.length;i++){
      const part=chunks[i],p=game.parts[i],{type,object,origin}=part
      if(!object.visible)continue
      if(p.dead){
        object.visible=false
        const power=p.properties.brittle?.92:.52
        fx.burst(object.getWorldPosition(spot),type,tint[type],power,p.flameOut)
        burst+=power;sound.burst(debrisKind(type))
        continue
      }
      if(object.userData.damage){
        object.userData.damage.value=p.consumed*.94+p.heat*.19
        object.userData.temperature.value=p.heat*(game.gear===2?2:1)
        if(p.consumed>.49){
          for(const mount of object.children)if(mount.visible){
            mount.visible=false
            fx.burst(mount.getWorldPosition(spot),'metal',tint.metal,.32)
          }
        }
      }
      if(part.thermal){
        part.thermal.heat.value=p.consumed*.94+p.heat*(game.gear===2?.95:.32)
        part.thermal.temperature.value=p.heat*(game.gear===2?2.2:1)
      }
      if(!p.burning)continue
      hot.set(tint[type])
      const drop=Math.max(0,p.consumed-.62)**2*6
      object.position.y=Math.max(.09,origin.y-drop*(origin.y+.08))
      object.rotation.z=part.rotation.z+drop*(i%2?1:-1)*.62
      object.scale.setScalar(1-drop*.35)
      spot.copy(part.contact||origin)
      spot.y+=object.position.y-origin.y
      if(!part.contact){
        spot.x*=1.13;spot.z*=1.13;spot.y+=.075
      }
      spot.applyMatrix4(model.matrixWorld)
      sum.add(spot);color.add(hot);count++
      part.pos??=new T.Vector3()
      part.pos.copy(spot)
      part.height=(.55+.67*Math.sin(p.consumed*2.9))*(1+.22*Math.sin(31*i))
      emit.push(part)
    }
    if(emit.length>24)emit.sort((a,b)=>a.pos.distanceToSquared(camera.position)-b.pos.distanceToSquared(camera.position))
    for(let i=0;i<Math.min(24,emit.length);i++){
      const part=emit[i]
      fx.fire(part.pos,part.height,tint[part.type],part.type)
    }
    if(count){
      flame.position.copy(sum).divideScalar(count).addScaledVector(camera.position,.087)
      flame.color.copy(color).multiplyScalar(1/count)
    }
    const intensity=Math.min(1,count*.07)
    flame.intensity=count?Math.min(45,2.6+count*2.3)*(1+.16*Math.cos(clock*19)+.08*Math.sin(clock*39)):0
    shake=Math.min(.075,shake*.65+burst*.021)
    if(!walk.active)camera.position.copy(home)
    if(options.shake&&shake>.0001){
      camera.position.x+=(Math.random()-.5)*shake
      camera.position.y+=(Math.random()-.5)*shake
    }
    fx.update(dt,clock)
    drawHeld(clock,tool,using,game.state.owned[1])
    jet.draw(tool,using,aim,clock)
    sound.update(dt,intensity,using,tool)
    if(game.elapsed>0)ui.update()
    if(game.done){
      if(!finish){ui.refresh();sound.cue('success')}
      finish+=dt
      if(finish>=1.1)ui.open('complete')
    }
  }
  let last=performance.now()
  async function recover(error){
    stop()
    $('loading').hidden=false
    $('loading').querySelector('span').textContent='Restoring the arena with WebGL 2…'
    await display.recover(error)
    last=performance.now()
    requestAnimationFrame(loop)
  }
  function loop(now){
    const dt=Math.max(.001,Math.min(.18,(now-last)*.001))
    last=now
    if(!loading&&!document.hidden&&innerWidth&&innerHeight){
      if(display.failed)return recover(display.failed).catch(showError)
      const playing=!ui.paused
      walk.update(dt,game.gear===3?.8:1)
      if(playing){
        if(!inspecting)clock+=dt
        simulate(dt)
      }
      if(playing||display.checking){
        try{stage.render(clock,game.progress)}
        catch(error){return recover(error).catch(showError)}
        $('loading').hidden=true
      }
    }
    requestAnimationFrame(loop)
  }
  loop(last)
}
function showError(error){
  console.error(error)
  $('loading').hidden=false
  $('loading').querySelector('span').textContent='The 3D arena could not render. Enable hardware acceleration and reload.'
}
const mode=new URLSearchParams(location.search).get('mode')
if(mode==='sandbox'){
  import('./sandbox.js').then(module=>module.playSandbox()).catch(showError)
}else if(mode==='roam'){
  import('./district.js').then(module=>module.playDistrict()).catch(showError)
}else if(mode==='foundry')main().catch(showError)
else import('./jobs.js').then(module=>module.playJobs()).catch(showError)
