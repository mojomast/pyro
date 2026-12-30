import {MATERIALS} from './workshop.js'
import {impacts,nearRubble} from './impacts.js'
import {structure} from './structure.js'

const {abs,min,max,hypot}=Math
const clamp=(n,a=0,b=1)=>min(b,max(a,n))
const gap=(a,b)=>hypot(max(0,a.minX-b.maxX,b.minX-a.maxX),max(0,a.minY-b.maxY,b.minY-a.maxY),max(0,a.minZ-b.maxZ,b.minZ-a.maxZ))
export const distance=(p,a)=>hypot(max(0,p.minX-a.x,a.x-p.maxX),max(0,p.minY-a.y,a.y-p.maxY),max(0,p.minZ-a.z,a.z-p.maxZ))
export const tools=['torch','hammer','cutter','water','winch']
export const reach={torch:5.4,hammer:3.75,cutter:4.65,water:7,kick:3.3,winch:13}
export const grabbable=p=>!!(p?.body&&!p.dead&&p.role!=='safe'&&
  (p.loose||p.role==='pin'||p.role==='support'&&(p.cut>=1||p.key&&(p.consumed>=.55||p.stress>1))||
   ['cell','fuel','sand'].includes(p.role)||p.role==='prop'&&!p.rests))
// A quick raid is safer. Keeping the frame up leaves more targets for
// later, higher-paying marks. Only active play after a pickup earns the raise.
export function bountyValue(s){
  const tier=s.loot?min(4,Math.floor(s.elapsed/30)):0
  return s.baseBounty+1000*tier
}
export function marketLayout(){
  return [
    ['cell',0,7.45],['fuel',-1.2,6.55],['fuel',1.35,6.5],
    ['safe',-1.25,3.3],['fuel',1.3,2.7],['safe',1.16,.1],
    ['sand',-1.35,1.15],['fuel',-1.15,-2.2],['cell',1.22,-3.6],
    ['safe',-1.25,-4.75],['safe',3.86,-3.36],['safe',-4.46,-2.48],
  ]
}

export function createJob(source,site,options={}){
  const dir=site.yaw?-1:1
  const mods=new Set(options.build),stage=options.job||1
  const rain=options.weather==='Rain',style=site.style,twist=options.twist
  const player={x:site.x,y:1.55,z:site.z+dir*(options.heavy?14:10.9)}
  const start={...player},events=[],parts=source.map(p=>({...p}))
  for(const [role,u,v] of options.layout||marketLayout()){
    const x=site.x+dir*u,z=site.z+dir*v,h=role==='cell' ? .94 : role==='safe' ? .58 : .46
    const kind=role==='fuel'?'cardboard':role==='sand'?'stone':'metal'
    parts.push({extra:true,role,kind,name:({cell:'Pressure tank',safe:'Lockbox',fuel:'Packing crate',sand:'Sandbag'})[role],
      x,y:h,z,minX:x-.42,maxX:x+.42,minY:0,maxY:h*2,minZ:z-.42,maxZ:z+.42,
      zone:Number(u>0)+2*Number(v<0)})
  }
  const safes=parts.filter(p=>p.role==='safe')
  const wind=options.wind||{x:1,z:0}
  const s={site:site.name,phase:'case',score:0,bank:0,heat:1,chain:0,best:0,
    life:100,lost:0,loot:0,lootTotal:safes.length,tool:options.heavy?4:0,charge:0,prep:3,
    heavy:!!options.heavy,impacts:0,hooked:null,
    goal:'',outside:true,eligible:false,reason:'',time:0,elapsed:0,streak:0,
    collapsed:false,fire:0,byTool:{},peak:1,prepUsed:0,
    wind:options.windName||'East',seed:options.seed||'MARKET',job:stage,total:options.total||1,
    weather:options.weather||'Dry',twist:options.twistName,hook:options.hook,water:twist===2?3:6,
    seconds:150-5*(stage-1),baseBounty:twist===3?900:450,bounties:0,jackpot:false}
  const links=parts.map(()=>[]),supports=[],lost=[0,0,0,0]
  for(const [i,p] of parts.entries()){
    Object.assign(p,{id:i,heat:0,consumed:0,wet:0,dead:false,loose:false,burning:false,cut:0,
      vent:0,origin:'',scored:false,cracked:false})
    if(p.role==='support')supports.push(p)
    if(p.role==='cell')p.name='Pressure tank'
    if(p.role==='safe')p.value=640+Math.round(165*(6-dir*(p.z-site.z)))
    for(let j=0;j<i;j++){
      const d=gap(p,parts[j])
      if(d>=3.25)continue
      const weight=(1-d/3.25)**2
      links[i].push([parts[j],weight]);links[j].push([p,weight])
    }
  }
  const physics=impacts(parts,onContact)
  const frame=structure(parts,physics,detach,crack)
  let nextSwing=0,nextWater=0,lastHit=-10,nextPulse=5,leanX=0,leanZ=0
  const emit=(type,p,extra)=>events.push({type,p,kind:p?.kind,time:s.time,...extra})
  const playing=()=>s.phase==='live'||s.phase==='warning'
  const finished=()=>s.phase==='escaped'||s.phase==='caught'
  const outside=()=>abs(player.x-site.x)>8.2||abs(player.z-site.z)>7.25
  const eligible=()=>s.heavy?s.impacts>=2&&s.lost>=2||s.lost>=5:!!(s.loot||s.lost>=5&&(s.entered||s.prepUsed))
  function begin(p){
    if(s.phase!=='case')return
    s.phase='live'
    emit('ignite',p)
  }
  function award(p,base,verb){
    if(!playing())return
    s.chain++
    s.best=max(s.best,s.chain)
    s.heat=min(8,s.heat+(verb===s.lastVerb ? .075 : .38))
    s.lastVerb=verb
    s.peak=max(s.peak,s.heat)
    s.streak=5
    const bounty=p&&s.mark===p.id&&verb!=='spread'&&verb!=='collapse' ? bountyValue(s) : 0
    if(bounty){
      s.mark=null;s.bounties++
      if(s.loot&&s.elapsed>=120)s.jackpot=true
      emit('bounty',p,{bonus:bounty})
      if(mods.has('siphon')){s.life=min(100,s.life+24);s.water=min(6,s.water+2)}
    }
    // Salvage is the payday. A cascade at the door builds Heat but
    // unmanned destruction alone cannot match a trip through the building.
    const credit=s.heavy||s.loot||p?.role==='safe'||verb==='cutter'||verb==='water'?1:.35
    const amount=Math.round((base*credit+bounty)*s.heat)
    s.score+=amount
    s.byTool[verb]=(s.byTool[verb]||0)+amount
    emit('chain',p,{amount,chain:s.chain,verb})
  }
  function finish(escaped,reason){
    if(finished())return
    unhook()
    s.phase=escaped?'escaped':'caught';s.reason=reason
    s.bank=Math.round(s.score*(escaped?1:.12))
    emit(escaped?'escape':'caught',null)
  }
  function escape(){
    if(playing()&&outside()&&eligible()){
      if(s.lost>=5)award(null,320+300*s.loot,'collapse')
      finish(true,s.lost>=5?'Beat the collapse':'Out alive')
      return true
    }
    return false
  }
  function hurt(amount,reason,p){
    if(!playing()||amount<=0)return
    s.life=max(0,s.life-amount*(1+.18*(stage-1)))
    if(s.time-lastHit>.45){emit('hurt',p,{reason});lastHit=s.time}
    if(!s.life)finish(false,reason)
  }
  function warn(){
    if(s.phase!=='live')return
    s.phase='warning';s.seconds=min(s.seconds,11-stage)
    emit('warning',null)
  }
  function launch(p,dx,dz,speed,up,verb,strike){
    if(p.dead)return
    p.origin=verb
    physics.launch(p,dx*speed,up,dz*speed,strike)
    emit('launch',p)
  }
  function detach(p,verb='gravity'){
    if(p.dead||p.loose)return
    launch(p,0,0,0,0,verb)
    p.rubble=true
    emit('shear',p)
    award(p,80+(p.mass||1)*9,verb)
    if(p.role==='support')losePier(p)
  }
  function hook(p){
    if(finished()||s.hooked||!grabbable(p)||distance(p,player)>reach.winch)return false
    begin(p)
    if(!p.loose){
      if(p.role==='support'||p.role==='pin')detach(p,'winch')
      else launch(p,0,0,0,0,'winch')
    }
    p.origin='winch'
    s.hooked=p
    s.charge=0
    emit('hook',p)
    return true
  }
  function reel(direction,dt){
    const p=s.hooked
    if(!p)return
    if(p.dead||distance(p,player)>reach.winch+2)return unhook()
    s.charge=min(1,s.charge+dt/.85)
    // Pull a jammed column out from under its load before swinging it.
    const d=p.role==='support'?2.2:2.85+min(1.8,(p.body.mass-1)*.13)
    physics.pull(p,{x:player.x+d*direction.x,y:max(1.15,player.y+d*direction.y+.4),z:player.z+d*direction.z})
  }
  function unhook(direction){
    const p=s.hooked
    if(!p)return
    if(!p.dead&&direction&&!finished()){
      physics.cast(p,direction,s.charge)
      emit('cast',p,{power:s.charge})
    }
    physics.pull(null)
    s.charge=0
    s.hooked=null
  }
  const falling=[]
  function release(p,x,z,final){
    if(p.dead||p.loose)return
    if(!p.body){destroy(p,'collapse');return}
    launch(p,x,z,2,-.7,'collapse')
    p.rubble=true
    if(final&&p.role==='roof'){
      // Pitch into the unsupported end; adjacent rafters peel apart.
      p.body.angularVelocity.set(z*.53,(p.id%3-1)*.16,-x*.53)
    }
  }
  function drop(zone){
    const final=zone==null
    // Send the failure across the frame from the cut side, falling back
    // to the last pier if the player didn't bias the fall.
    const dx=leanX||(!leanZ&&s.lastPier?Math.sign(s.lastPier.x-site.x):0)
    const dz=leanZ||(!leanX&&s.lastPier?Math.sign(s.lastPier.z-site.z):0)
    const length=hypot(dx,dz)||1
    for(const p of parts){
      if(p.dead||p.loose||p.extra||p.role==='cell'||(zone!=null&&p.zone!==zone))continue
      if(zone!=null&&p.minY<2)continue
      const x=p.x-site.x,z=p.z-site.z
      if(!final){
        release(p,Math.sign(x)*.55+x*.18,Math.sign(z)*.55+z*.18,false)
        continue
      }
      const delay=clamp((8-(x*dx+z*dz)/length)/16)*.36
      const lag=p.role==='roof' ? .13 : p.minY>2 ? .055 : 0
      const drift=p.role==='roof' ? 1.36 : .84
      falling.push({p,at:s.time+delay+lag,x:dx/length*drift+x*.14,z:dz/length*drift+z*.14})
    }
    if(final){
      falling.sort((a,b)=>b.at-a.at)
      const start=falling.at(-1)?.at??s.time
      for(const piece of falling)piece.at-=start-s.time
    }
    emit(final?'collapse':'groan',null,{zone})
  }
  function destroy(p,verb){
    if(p.dead)return
    if(p.key&&!p.loose&&['beam','roof','weight','wall'].includes(p.role)&&p.kind!=='glass'){
      detach(p,verb)
      return
    }
    if(p.role==='safe'){
      if(!p.cracked){
        p.cracked=true;p.origin=verb
        emit('open',p)
        award(p,90,verb)
      }
      return
    }
    p.dead=true
    if(s.hooked===p)unhook()
    physics.remove(p)
    emit('break',p,{hot:p.burning,verb})
    p.burning=false
    award(p,p.role==='support'?105:p.role==='objective'?125:14,verb)
    if(style==='refinery'&&p.key==='sight')pulse(p,true,verb)
    if(style==='bridge'&&p.key==='fuse'){
      emit('short',p)
      for(const bearing of p.parents)if(!bearing.dead)burn(bearing,1.3,verb)
    }
    if(style==='garage'&&p.role==='objective'&&p.heat>.5)pulse(p,false,verb)
    if(style==='office'&&p.kind==='glass'&&playing()){
      const rack=parts.find(q=>q.role==='objective'&&!q.dead)
      if(rack){rack.heat=1;pulse(rack,true,verb);destroy(rack,verb)}
    }
    if(style==='storage'&&p.role==='objective'&&p.heat>.7){
      for(const post of supports)if(post.zone===p.zone)crack(post,.32,verb)
    }
    if(p.role==='support')losePier(p)
  }
  function losePier(p){
    s.lost++
    s.lastPier={x:p.x,z:p.z}
    if(s.lost>5&&s.phase==='warning'){
      s.seconds=max(min(s.seconds,1.5),s.seconds-1.5)
      emit('shock',p)
    }
    if(twist===1&&s.phase==='live')s.seconds+=5
    if(mods.has('aftershock'))s.protection=s.time+12
    if(!frame&&++lost[p.zone]===2&&s.lost<5)drop(p.zone)
    else emit('groan',p)
    if(s.lost>=5)warn()
  }
  function burn(p,strength,verb){
    if(p.dead||p.charred||p.burning||p.role==='sand'||p.vent)return
    p.heat=clamp(p.heat+strength*(1-p.wet*.93))
    if(p.heat<.995)return
    if(p.role==='cell'){
      begin(p);p.vent=1.65;p.origin=verb
      emit('vent',p)
    }else if(!MATERIALS[p.kind].hard&&p.wet<.3){
      begin(p)
      p.burning=true;p.origin=verb;p.heat=1
      if(!p.scored){p.scored=true;award(p,9,verb)}
      emit('spread',p)
    }
  }
  function crack(p,damage,verb){
    if(!p||p.dead||p.cracked||p.rubble)return
    if(p.role==='cell'){burn(p,damage,verb);return}
    p.consumed=min(1,p.consumed+damage)
    if(p.consumed>=1)destroy(p,verb)
  }
  function pulse(p,steam,verb){
    const radius=steam?3.5:mods.has('fuse')?6.8:5.7
    emit(steam?'steam':'blast',p,{radius})
    for(const q of parts){
      if(q===p||q.dead||q.rubble)continue
      const d=distance(q,p),power=1-d/radius
      if(power<=0)continue
      const dx=q.x-p.x,dz=q.z-p.z,len=hypot(dx,dz)||1
      if(['prop','fuel','sand','cell'].includes(q.role)&&!q.loose)
        launch(q,dx/len,dz/len,11*power,4*power,verb)
      if(!steam)burn(q,1.9*power,verb)
      let damage=q.role==='safe' ? .18 : 1.25
      if(q.role==='support'){
        damage=style==='service' ? 1.1 : style==='garage' ? .72 : .43
        if(q.cut>=1)damage=1.8
        if(steam&&mods.has('boiler'))damage=4
      }
      crack(q,power*damage*(steam ? .82 : 1),q.cut>=1?'cutter':verb)
    }
    const d=hypot(player.x-p.x,player.z-p.z)
    if(d<radius){
      const power=1-d/radius
      emit('push',p,{power:power*(steam?mods.has('boiler')?4:1.8:1)})
      if(!steam)hurt(38*power,'Too close to a tank',p)
    }
  }
  function onContact(p,q,speed,point){
    if(p.dead||q?.dead)return
    const verb=p.origin||'kick'
    if(frame||verb==='winch'){
      // A glancing floor hit mustn't mask a second collision with a pier.
      p.cooldowns??=new Map()
      if(p.cooldowns.get(q)>s.time)return
      p.cooldowns.set(q,s.time+.17)
    }else{
      if(p.cool>s.time)return
      p.cool=s.time+.17
    }
    const force=min(1.5,speed/10)
    emit('impact',q||p,{point,power:force,source:p,floor:!q})
    if(finished())return
    if(p.role==='sand'){
      for(const part of parts)if(distance(part,p)<2.6){part.wet=1;part.heat=0;part.burning=false}
      emit('sand',p);destroy(p,verb);return
    }
    if(!q)return
    // Energy along the contact normal already accounts for both masses.
    // Count each target once, even if a bouncing wheel hits it repeatedly.
    if((frame||verb==='winch')&&!q.loose&&!q.cracked){
      const energy=point.energy
      const material=q.kind==='glass'?18:q.kind==='wood'?72:145
      const resistance=q.role==='support'?248:q.role==='pin'?32:material
      const damage=min(1.5,energy/resistance)*(1+q.heat*.45+q.cut*.8)
      if(energy>=38&&!q.impactPaid&&(q.key||q.role==='support'||q.role==='safe'||q.role==='wall')){
        q.impactPaid=true
        s.impacts++
        const bonus=min(1200,260+Math.round(energy*1.8))
        award(q,bonus,verb)
        emit('slam',q,{energy,point})
      }
      if(q.role==='cell'&&energy>80)burn(q,1,verb)
      if(p.role==='cell'&&energy>80)burn(p,1,verb)
      if(p.burning||p.vent)burn(q,1.1,verb)
      if(p.vent)p.vent=min(.12,p.vent)
      if(q.role==='support'&&damage+q.consumed>=1)detach(q,verb)
      else crack(q,damage,q.cut>=1?'cutter':verb)
      // The target was fixed when the solver handled this contact. Give
      // the newly freed piece a fraction of the incoming normal momentum.
      if(q.loose&&!q.dead){
        const transfer=min(10,.82*speed*p.body.mass/(p.body.mass+q.body.mass))
        physics.launch(q,-point.nx*transfer,-point.ny*transfer,-point.nz*transfer,point)
      }
      return
    }
    if(p.burning||p.vent||verb==='hammer'&&mods.has('brand'))burn(q,1.1,verb)
    if(p.role==='cell'&&p.vent) p.vent=min(.12,p.vent)
    if(q.role==='prop'&&!q.loose&&speed>6)
      launch(q,p.body.velocity.x*.08,p.body.velocity.z*.08,speed,2,verb)
    const transfer=q.role==='support'&&q.cut<1 ? .29 : q.role==='safe' ? .52 : 1
    crack(q,force*transfer,q.cut>=1?'cutter':verb)
  }
  function act(verb,p,dt=0,dirX=0,dirZ=-dir,charge=0,strike){
    if(finished()||!p||p.dead||p.rubble||distance(p,player)>reach[verb])return false
    if(verb==='torch'){
      begin(p)
      burn(p,dt*(p.role==='cell'?3:1.85),'torch')
      if(p.burning){
        for(const [q,w] of links[p.id]){
          const dx=q.x-p.x,dz=q.z-p.z
          if((dx*dirX+dz*dirZ)>.3*hypot(dx,dz))burn(q,dt*w*.62,'torch')
        }
      }
    }else if(verb==='cutter'){
      if(p.role==='pin'){
        begin(p)
        crack(p,dt*2.6,'cutter')
        return true
      }
      if(p.cut>=1||p.role!=='support'||!s.prep)return false
      p.cut=min(1,p.cut+dt/.8)
      if(p.cut===1){
        s.prep--;s.prepUsed++
        leanX+=Math.sign(p.x-site.x);leanZ+=Math.sign(p.z-site.z)
        p.consumed=max(.62,p.consumed)
        if(mods.has('shears'))for(const other of supports)if(other.zone===p.zone&&!other.dead){
          other.cut=1;other.consumed=max(.62,other.consumed)
        }
        emit('cut',p)
        if(!p.scoredCut){p.scoredCut=true;award(p,155,'cutter')}
      }
    }else if(verb==='water'){
      if(s.time<nextWater||s.water<1)return false
      nextWater=s.time+.45;s.water--
      emit('splash',p)
      const hot=p.heat>.58
      for(const q of parts)if(!q.dead&&gap(q,p)<1.25){
        if(q.kind==='glass'&&q.heat>.47)crack(q,1,'water')
        q.heat=0;q.burning=false;q.vent=0;q.wet=1
      }
      if(hot&&p.kind==='metal'){
        award(p,130,'water');pulse(p,true,'water')
        if(p.role==='safe')crack(p,1,'water')
      }
    }else if(verb==='kick'||verb==='hammer'){
      if(frame)begin(p)
      if(s.time<nextSwing)return false
      const kick=verb==='kick',power=kick ? .41 : clamp(charge)
      nextSwing=s.time+(kick ? .44 : .38)
      emit(kick?'kick':'hit',p,{power})
      if(['cell','fuel','prop','sand'].includes(p.role)){
        launch(p,dirX,dirZ,6+12*power,1.4+power*3,verb,strike)
        if(p.role==='cell'&&(power>.76||kick&&mods.has('fuse'))||!kick&&mods.has('brand'))burn(p,1,verb)
      }else{
        if(p.role==='safe'&&s.phase==='case')return false
        const strength=p.role==='support' ? .26 : p.role==='safe' ? .47 : p.kind==='glass'?2:.94
        const value=(kick ? .32 : .16+power*1.15)*strength
        if(s.phase==='case'&&p.role==='support')return false
        crack(p,kick&&mods.has('boot')&&p.consumed>.1?1:value,p.cut>=1?'cutter':verb)
      }
    }else return false
    return true
  }
  // Moving cash offers give a reason to double back even when the fire
  // is self-sustaining. Unclaimed marks expire without costing the player.
  const offers=parts.filter(p=>['safe','support','objective','cell'].includes(p.role))
  let offer=0
  function mark(){
    const live=offers.filter(p=>!p.dead&&!p.rubble&&!p.cracked&&!p.loose)
    const loot=live.filter(p=>p.role==='safe')
    const pool=loot.length&&offer%2===0?loot:live.length?live:parts.filter(p=>!p.dead&&!p.loose&&p.minY<2)
    const p=pool[(offer*7+Math.floor(offer/2))%pool.length]
    offer++
    s.mark=p?.id
    s.expires=s.elapsed+5
    if(p)emit('offer',p)
  }
  const scratch=new Float32Array(parts.length)
  function tick(dt){
    s.time+=dt
    physics.step(dt)
    if(finished()){
      if(!s.collapsed&&s.lost>=5){s.collapsed=true;drop()}
      while(falling.length&&falling.at(-1).at<=s.time){
        const {p,x,z}=falling.pop()
        release(p,x,z,true)
      }
      return
    }
    if(frame&&playing())frame.step(dt)
    s.outside=outside()
    if(!s.outside)s.entered=true
    s.eligible=eligible()
    let danger=0
    s.fire=0
    scratch.fill(0)
    for(const p of parts){
      if(p.dead)continue
      if(p.rubble){
        if(!p.struck&&p.body.velocity.y<-3&&nearRubble(p.body,player)){
          p.struck=true;hurt(28,'Crushed by falling debris',p)
        }
        continue
      }
      if(rain&&abs(p.z-site.z)>6&&!p.burning)p.wet=min(.55,p.wet+dt*.18)
      if(style==='warehouse'&&p.role==='objective'&&p.heat>.6){
        for(const [q,w] of links[p.id])if(q.role==='objective'||q.kind==='paper')scratch[q.id]+=.18*w
      }
      if(p.vent>0){
        p.vent-=dt
        if(!p.loose&&p.vent<.7)launch(p,0,(p.z-site.z)*dir<-5?dir:-dir,9,3,p.origin)
        if(p.vent<=0){destroy(p,p.origin);pulse(p,false,p.origin)}
      }
      if(!p.burning)continue
      s.fire++
      const near=distance(p,player)
      danger=max(danger,clamp(1-near/2.25))
      if(p.loose){
        for(const q of parts)if(!q.dead&&!q.burning&&q!==p&&distance(q,p)<1.6)scratch[q.id]+=.32
      }else for(const [q,w] of links[p.id]){
        if(q.dead||q.burning||q.loose)continue
        const draft=clamp((q.x-p.x)*wind.x+(q.z-p.z)*wind.z,-1,1)
        scratch[q.id]+=w*(.037+.018*draft)*(q.y>p.y?1.18:1)
      }
    }
    for(const p of parts){
      if(p.dead||p.rubble)continue
      p.wet=max(0,p.wet-dt*.105)
      const post=p.role==='support',mat=MATERIALS[p.kind]
      if(p.burning){
        // Leave the charred canopy resting on the frame until its posts go.
        if((p.role==='roof'||p.role==='wall'&&p.minY>2)&&p.consumed>.72){
          p.charred=true;p.burning=false
          award(p,14,p.origin)
        }else crack(p,dt/(post?91:mat.burn*5.2),p.cut>=1?'cutter':p.origin)
      }else if(scratch[p.id]>0){
        burn(p,dt*min(.105,scratch[p.id])*mat.catch,'spread')
      }else if(!p.vent)p.heat=max(0,p.heat-dt*(post&&mat.hard ? .012 : .055))
      // Hot metal and concrete lose load capacity without ever igniting.
      // A failed corner transfers load to the other heated posts.
      if(post&&mat.hard&&p.heat>.34&&playing())
        crack(p,dt*p.heat*(1+.12*s.lost)/(p.kind==='metal'?36:43),p.cut===1?'cutter':'spread')
      if(p.role==='safe'&&p.cracked&&playing()&&distance(p,player)<(mods.has('catch')?5:1.95)){
        p.dead=true;physics.remove(p);s.loot++
        if(mods.has('salvage')){
          s.water=6
          for(const q of parts)if(distance(q,player)<2.6){q.heat=0;q.burning=false;q.wet=1}
        }
        s.eligible=eligible()
        award(p,p.value*(s.lastCall?2:1),p.origin);emit('loot',p)
      }
    }
    if(!playing())return
    s.elapsed+=dt
    s.seconds=max(0,s.seconds-dt)
    s.streak=max(0,s.streak-dt,(s.protection||0)-s.time)
    if(!s.streak){s.heat=max(1,s.heat-dt*1.35);s.chain=0}
    if(s.elapsed>=nextPulse){
      nextPulse+=5
      mark()
      const target=parts.find(p=>p.burning&&!p.loose&&!p.dead)
      if(target){
        const downwind=parts.find(p=>!p.dead&&!p.charred&&!p.burning&&!p.loose&&!MATERIALS[p.kind].hard&&
          (p.x-target.x)*wind.x+(p.z-target.z)*wind.z>1&&gap(target,p)<(twist===0?12:6))
        const landing=downwind??links[target.id].find(([q])=>!q.dead&&!q.burning&&!q.loose&&!MATERIALS[q.kind].hard)?.[0]
        if(landing){burn(landing,.55,'spread');emit('ember',target,{to:landing})}
      }
    }
    if(s.phase==='warning'&&s.lost>=5&&!s.outside){
      const depth=clamp(min(7.25-abs(player.z-site.z),8.2-abs(player.x-site.x))/2.5)
      hurt(dt*depth*(s.lastCall?24:9),'Stayed under a failing roof',null)
    }
    if(danger>.05)hurt(dt*danger*9,'Caught in the fire',null)
    else if(s.outside)s.life=min(100,s.life+dt*3)
    if(s.seconds<=10)warn()
    if(s.phase==='warning'&&s.seconds<=5&&!s.lastCall){
      s.lastCall=true
      emit('lastCall',null)
    }
    if(s.seconds<=0)finish(false,s.lost>=5?'Buried by the roof':'Missed extraction')
  }
  function step(dt){
    while(dt>1e-7){const h=min(dt,.05);tick(h);dt-=h}
  }
  return {s,parts,player,start,site,wind,dir,events,physics,act,step,escape,finished,playing,hook,reel,unhook,preview:frame?.preview}
}
