import test from 'node:test'
import assert from 'node:assert/strict'
import {jobModel} from './job-model.js'
import {plan,heavyPlan,offers,seedName} from './run.js'
import {createJob,bountyValue} from './job-sim.js'
import {nearRubble,castVelocity} from './impacts.js'

const site={name:'Central market',style:'market',x:30,z:17,yaw:Math.PI}
const source=jobModel(site)
const market=()=>createJob(source,site)
const supports=job=>job.parts.filter(p=>p.role==='support')
const approach=(job,p)=>Object.assign(job.player,{x:p.x,z:p.minZ-.5})
const seen=(job,type,part)=>job.events.some(e=>e.type===type&&(!part||e.p===part))

test('A charged winch can fire the market tank at a post, with momentum in the sight',()=>{
  const options=plan('BOLT')[0],job=createJob(source,site,options)
  const tank=job.parts.find(p=>p.extra&&p.role==='cell')
  assert.equal(job.hook(supports(job)[0]),false)
  assert.equal(job.hook(job.parts.find(p=>p.role==='safe')),false)
  assert.ok(job.hook(tank))
  const direction={x:.35,y:0,z:Math.sqrt(1-.35**2)}
  for(let i=0;i<60;i++){job.reel(direction,1/60);job.step(1/60)}
  assert.equal(job.s.charge,1)
  assert.ok(tank.y>1.8)
  const expected=castVelocity(tank.body,direction,1)
  job.unhook(direction)
  assert.ok(tank.body.velocity.almostEquals(expected))
  job.step(1.2)
  const slam=job.events.find(e=>e.type==='slam')
  assert.equal(slam.p.role,'support')
  assert.ok(slam.energy>150&&job.s.byTool.winch>0)
  assert.equal(job.s.impacts,1)
  assert.equal(job.escape(),false)
})

test('Notching frees a post for the winch; cancelling drops it without scoring twice',()=>{
  const job=market(),p=supports(job)[0]
  approach(job,p)
  assert.equal(job.hook(p),false)
  assert.ok(job.act('cutter',p,.81))
  assert.ok(job.hook(p))
  job.unhook()
  assert.equal(job.s.hooked,null)
  assert.equal(p.body.velocity.length(),0)
  assert.equal(job.s.lost,1)
  p.body.sleep()
  assert.ok(job.hook(p))
  job.reel({x:0,y:0,z:1},.1)
  job.step(.05)
  assert.ok(p.body.velocity.length()>0)
  assert.equal(job.s.lost,1)
})

function specimen(key,role,x,y,width,height,rests='',mass=2){
  return {key,name:key,kind:'metal',zone:0,role,x,y,z:0,rests,mass,
    minX:x-width/2,maxX:x+width/2,minY:y-height/2,maxY:y+height/2,minZ:-.25,maxZ:.25}
}
const bench=(parts)=>createJob(parts,{x:0,z:0,style:'bridge'},{heavy:true,layout:[]})
for(const o of heavyPlan('BOLT')){
  const model=jobModel(o.site)
  test(`${o.site.name}: packed load paths, clear cargo and stable foundations`,()=>{
    assert.equal(model.length,59)
    assert.equal(new Set(model.map(p=>p.key)).size,model.length)
    assert.ok(model.every(p=>p.mass>0&&(p.rests||p.role==='support')))
    const job=createJob(model,o.site,o)
    assert.equal(supports(job).length,8)
    for(const p of job.parts.filter(p=>p.extra)){
      for(const q of job.parts.slice(0,p.id)){
        assert.ok(['X','Y','Z'].some(a=>p['min'+a]>=q['max'+a]||q['min'+a]>=p['max'+a]),`${p.name}, ${q.name}`)
      }
    }
    job.step(2)
    assert.equal(job.s.phase,'case')
    assert.equal(job.physics.moving.size,0)
    const post=supports(job)[1]
    const released=job.preview(post)
    assert.ok(released>10&&released<model.length)
    assert.equal(job.preview(null),0)
    approach(job,post)
    job.act('cutter',post,.81)
    assert.ok(job.hook(post))
    job.step(1/60)
    assert.equal(job.physics.moving.size,released+1)
    assert.ok(job.physics.joints.size>0)
  })
  test(`${o.site.name}: the pin drops a real counterweight onto breakable equipment`,()=>{
    const job=createJob(model,o.site,o)
    const pin=job.parts.find(p=>p.role==='pin'),weight=job.parts.find(p=>p.role==='weight')
    const y=weight.y
    assert.ok(job.hook(pin))
    const dir={x:-.43*job.dir,y:.17,z:-.887*job.dir}
    for(let i=0;i<66;i++){job.reel(dir,1/60);job.step(1/60)}
    job.unhook(dir)
    job.step(1.5)
    assert.ok(weight.loose&&weight.y<y-1)
    const target=job.parts.find(p=>p.key===(o.job===1?'fuse':'sight'))
    assert.ok(target.dead&&seen(job,o.job===1?'short':'steam',target))
    assert.ok(job.events.some(e=>e.type==='impact'&&e.source===weight&&e.p===target&&e.point.energy>200))
    assert.ok(job.s.impacts>=2)
    assert.equal(job.escape(),false)
    const hits=job.events.filter(e=>e.type==='slam')
    assert.equal(new Set(hits.map(e=>e.p)).size,hits.length)
  })
  test(`${o.site.name}: two cut and pulled piers start a cascade that earns extraction`,()=>{
    const job=createJob(model,o.site,o)
    for(const p of supports(job).slice(1,3)){
      job.player.x=p.x;job.player.z=p.z+job.dir*4
      assert.ok(job.act('cutter',p,.81))
      assert.ok(job.hook(p))
      for(let i=0;i<20;i++){job.reel({x:0,y:.05,z:-job.dir},1/60);job.step(1/60)}
      job.unhook({x:0,y:.2,z:-job.dir})
      job.step(.3)
    }
    Object.assign(job.player,job.start)
    job.step(4)
    assert.ok(job.s.impacts>=2&&job.s.lost>=2&&job.physics.moving.size>=15)
    assert.ok(job.escape())
    assert.equal(job.s.bank,job.s.score)
    assert.ok(job.s.bank>0)
  })
  test(`${o.site.name}: five lost piers release every remaining assembly after escape`,()=>{
    const job=createJob(model,o.site,o)
    for(const p of supports(job)){
      if(job.s.lost>=5)break
      if(p.dead||p.loose)continue
      job.player.x=p.x
      job.player.z=p.z+Math.sign(p.z-o.site.z)*3.1
      if(job.s.prep){
        job.act('cutter',p,.8)
        job.hook(p)
        job.reel({x:0,y:0,z:-job.dir},.05)
        job.step(.18)
        job.unhook()
      }else for(let i=0;i<4&&!p.dead&&!p.loose;i++){
        job.act('hammer',p,0,0,-job.dir,1)
        job.step(.4)
      }
    }
    Object.assign(job.player,job.start)
    assert.equal(job.s.phase,'warning')
    assert.ok(job.escape())
    const bank=job.s.bank
    job.step(3)
    assert.equal(job.s.bank,bank)
    assert.ok(job.s.collapsed&&job.parts.every(p=>!p.key||p.dead||p.loose))
  })
}
test('A beam pivots around the surviving bearing and tears loose as the end falls',()=>{
  const job=bench([specimen('a','support',-2,3,.4,6),specimen('b','support',2,3,.4,6),
    specimen('span','beam',0,6.3,4.4,.6,'a,b',8)])
  const [a,b,beam]=job.parts
  approach(job,a)
  job.act('cutter',a,.81)
  assert.ok(job.hook(a))
  job.reel({x:0,y:0,z:-1},.1)
  job.step(.15)
  assert.equal(job.physics.joints.get(beam)?.bodyB,b.body)
  assert.ok(beam.body.angularVelocity.z>0)
  assert.ok(Number.isFinite(b.stress))
  job.step(2)
  assert.equal(job.physics.joints.size,0)
  assert.ok(beam.y<4)
})

test('Losing one bearing redistributes load and overloads a previously notched pier',()=>{
  const job=bench([specimen('a','support',-2,1,.4,2),specimen('b','support',2,1,.4,2),
    specimen('deck','wall',0,2.3,4.4,.6,'a,b',18)])
  const [a,b,deck]=job.parts
  assert.equal(b.load,11)
  for(const p of [a,b]){approach(job,p);job.act('cutter',p,.81)}
  job.hook(a)
  job.step(.05)
  assert.ok(b.stress>1&&b.load===20)
  job.step(1.5)
  assert.ok(b.dead&&deck.loose)
  assert.equal(job.s.eligible,false)
})

test('A share link reproduces four different sites, weather, cargo and non-repeating drafts',()=>{
  assert.equal(seedName('  boLt <>' ),'BOLT')
  assert.deepEqual(plan('bolt'),plan('BOLT'))
  assert.notDeepEqual(plan('bolt')[0].layout,plan('B')[0].layout)
  for(const seed of ['BOLT','NIGHT','B','1']){
    const route=plan(seed),build=[]
    assert.equal(new Set(route.map(o=>o.site)).size,4)
    assert.equal(route.filter(o=>o.weather==='Rain').length,1)
    assert.equal(new Set(route.map(o=>o.twist)).size,1)
    for(const o of route.slice(0,3)){
      const choices=offers(seed,o.job,build)
      assert.equal(new Set(choices.map(u=>u.id)).size,3)
      assert.ok(choices.every(u=>!build.includes(u.id)))
      build.push(choices[0].id)
    }
  }
})

test('Cargo and side-room boxes spawn clear of solid assemblies in all six venues',()=>{
  const checked=new Set()
  for(const o of [...plan('BOLT'),...plan('B')]){
    const {parts}=createJob(jobModel(o.site),o.site,o)
    checked.add(o.site.style)
    assert.equal(parts.filter(p=>p.role==='safe').length,5)
    for(const a of parts.filter(p=>p.extra)){
      for(const b of parts){
        if(b.id>=a.id||b.role==='detail')continue
        const separated=['X','Y','Z'].some(axis=>a['min'+axis]>=b['max'+axis]||b['min'+axis]>=a['max'+axis])
        assert.ok(separated,`${o.site.name}: ${a.name} overlaps ${b.name}`)
      }
    }
  }
  assert.equal(checked.size,6)
})

test('Steam opens hot locks and salvage recovers water only on collection',()=>{
  const job=createJob(source,site,{build:['salvage','shears']})
  const box=job.parts.find(p=>p.role==='safe')
  const post=supports(job)[0]
  approach(job,post)
  job.act('cutter',post,1)
  assert.equal(supports(job).filter(p=>p.cut===1).length,2)
  approach(job,box)
  job.act('torch',box,1)
  job.act('water',box)
  assert.equal(job.s.water,5)
  assert.ok(box.cracked)
  job.step(.05)
  assert.equal(job.s.loot,1)
  assert.equal(job.s.water,6)
})

test('Each packed frame can fail by chain reaction after setup, without hammering through posts',()=>{
  const venues=new Map([...plan('BOLT'),...plan('B')].map(o=>[o.site.style,o]))
  assert.equal(venues.size,6)
  for(const o of venues.values()){
    const job=createJob(jobModel(o.site),o.site,o)
    for(const p of supports(job).slice(0,3)){
      approach(job,p);job.act('cutter',p,1)
    }
    // Isolate propagation by giving all tanks the initial heat pulse.
    for(const tank of job.parts.filter(p=>p.role==='cell')){
      approach(job,tank);job.act('torch',tank,1)
    }
    Object.assign(job.player,job.start)
    until(job,()=>job.s.lost>=5,160)
    assert.ok(job.escape(),o.site.name)
    job.step(.1)
    assert.ok(job.s.collapsed&&job.parts.some(p=>p.rubble&&p.loose))
    assert.ok(supports(job).every(p=>p.kind==='wood'||!p.burning))
  }
})

function until(job,condition,seconds){
  for(let i=0;i<seconds*20&&!condition()&&!job.finished();i++)job.step(.05)
  assert.ok(condition(),`Expected ${condition} within ${seconds}s (phase: ${job.s.phase})`)
}

test('Central market loads the packed shell in world space',()=>{
  const job=market()
  assert.equal(job.s.site,site.name)
  assert.equal(supports(job).length,8)
  assert.ok(source.some(p=>p.role==='objective'&&p.kind==='metal'&&/chiller/.test(p.name)))
  assert.ok(source.some(p=>p.role==='cell'&&p.name==='Empty tank'))
  const first=source[0]
  assert.equal(first.name,'Corner pier 1')
  assert.ok(first.x>site.x&&first.z<site.z)
  for(const p of source){
    assert.ok(p.minX<p.x&&p.x<p.maxX&&p.minY<p.y&&p.y<p.maxY&&p.minZ<p.z&&p.z<p.maxZ,p.name)
  }
})

test('A kicked crate moves before contact damages the lockbox down the aisle',()=>{
  const job=market()
  const crate=job.parts.find(p=>p.role==='fuel'&&p.x>site.x&&p.z<site.z)
  const safe=job.parts.find(p=>p.role==='safe'&&p.x>site.x&&p.z<site.z)
  const z=crate.z,minZ=crate.minZ
  approach(job,crate)
  assert.ok(job.act('kick',crate,0,0,1))
  assert.ok(crate.loose&&seen(job,'launch',crate))
  assert.equal(safe.consumed,0)
  assert.ok(!seen(job,'impact'))
  until(job,()=>seen(job,'impact',safe),3)
  const {point,source}=job.events.find(e=>e.type==='impact'&&e.p===safe)
  assert.equal(source,crate)
  assert.ok(point.energy>0&&point.nz<-.9&&Math.abs(point.z-safe.minZ)<.25)
  assert.ok(crate.z>z&&crate.minZ>minZ)
  assert.ok(safe.consumed>0)
})

test('Opposite edges spin a launched crate in opposite directions without changing launch speed',()=>{
  function hit(offset){
    const job=market(),p=job.parts.find(p=>p.role==='fuel')
    approach(job,p)
    assert.ok(job.act('hammer',p,0,0,1,1,{x:p.x+offset,y:p.y,z:p.minZ}))
    assert.ok(p.body.angularVelocity.length()<=12.001)
    assert.equal(p.body.velocity.z,18)
    return p.body.angularVelocity.y
  }
  assert.ok(hit(-.4)>0&&hit(.4)<0)
  assert.equal(hit(0),0)
})

test('Fixed steps agree at 30 and 120 Hz and render between solved poses',()=>{
  function sample(hz){
    const job=market(),p=job.parts.find(p=>p.extra&&p.role==='cell')
    job.physics.launch(p,0,4,-8)
    for(let i=0;i<hz/10;i++)job.physics.step(1/hz)
    const b=p.body
    job.physics.step(1/120)
    job.physics.interpolate()
    assert.ok(Math.abs(b.interpolatedPosition.z-(b.previousPosition.z+b.position.z)/2)<1e-6)
    return b.position.toArray()
  }
  assert.deepEqual(sample(30),sample(120))
})

test('A rotated pier can crush only along its fallen axis',()=>{
  const {body}=supports(market())[0]
  const eye={...body.position,x:body.position.x+1.65}
  assert.equal(nearRubble(body,eye),false)
  body.quaternion.setFromEuler(0,0,Math.PI/2)
  assert.equal(nearRubble(body,eye),true)
})

test('Charging the hammer increases damage and launch speed',()=>{
  function strike(charge){
    const job=market(),post=supports(job)[0]
    approach(job,post)
    job.act('torch',post,1)
    assert.ok(job.act('hammer',post,0,0,1,charge))
    const damage=post.consumed
    job.step(1)
    const crate=job.parts.find(p=>p.role==='fuel')
    approach(job,crate)
    assert.ok(job.act('hammer',crate,0,0,1,charge))
    return {damage,speed:crate.body.velocity.z}
  }
  const tap=strike(0),full=strike(1)
  assert.ok(full.damage>tap.damage&&tap.damage>0)
  assert.ok(full.speed>tap.speed&&tap.speed>0)
})

test('Three prep cuts weaken distinct supports without running the clock',()=>{
  const job=market(),posts=supports(job),clock=job.s.seconds
  assert.equal(job.s.prep,3)
  assert.ok(!job.escape())
  for(const p of posts.slice(0,3)){
    approach(job,p)
    assert.ok(job.act('cutter',p,2))
    assert.ok(p.consumed>0&&!p.dead&&seen(job,'cut',p))
    assert.ok(!job.act('cutter',p,2))
  }
  approach(job,posts[3])
  assert.ok(!job.act('cutter',posts[3],2))
  job.step(10)
  assert.equal(job.s.prep,0)
  assert.equal(job.s.prepUsed,3)
  assert.equal(job.s.phase,'case')
  assert.equal(job.s.seconds,clock)
  assert.equal(job.s.lost,0)
})

test('Firebrand turns a cold launch into a travelling ignition source',()=>{
  for(const build of [[],['brand']]){
    const job=createJob(source,site,{build})
    const crate=job.parts.find(p=>p.role==='fuel')
    approach(job,crate)
    assert.ok(job.act('hammer',crate,0,0,1,1))
    assert.equal(crate.loose,true)
    assert.equal(crate.burning,build.length>0)
    assert.equal(job.playing(),build.length>0)
  }
})

test('A kicked short-fuse tank can still be quenched before detonation',()=>{
  const job=createJob(source,site,{build:['fuse']})
  const tank=job.parts.find(p=>p.extra&&p.role==='cell')
  approach(job,tank)
  assert.ok(job.act('kick',tank,0,0,1))
  assert.ok(tank.vent>0)
  assert.ok(job.act('water',tank))
  assert.equal(tank.vent,0)
  assert.ok(tank.wet)
  assert.ok(seen(job,'steam',tank)&&!seen(job,'blast',tank))
})

test('Heat rewards switching methods, expires after inactivity and cannot be farmed by relighting one part',()=>{
  const job=market(),post=supports(job)[0]
  approach(job,post)
  job.act('torch',post,1)
  const started=job.s.heat
  job.act('water',post)
  assert.ok(job.events.some(e=>e.type==='break'&&e.kind==='glass'&&e.verb==='water'))
  assert.ok(job.s.heat-started>.3)
  const start=job.s.score
  Object.assign(job.player,job.start)
  job.step(11)
  assert.equal(job.s.heat,1)
  approach(job,post)
  job.act('torch',post,1)
  assert.ok(post.burning)
  assert.equal(job.s.score,start)
})

test('Fire spreads without further input and staying next to it can kill the player',()=>{
  const job=market(),post=supports(job).find(p=>p.z>site.z)
  approach(job,post)
  assert.ok(job.act('torch',post,1))
  assert.ok(post.burning&&job.playing())
  until(job,()=>job.parts.some(p=>p!==post&&p.burning),20)
  assert.ok(post.consumed>0&&job.s.fire>0)
  until(job,job.finished,40)
  assert.equal(job.s.phase,'caught')
  assert.ok(seen(job,'hurt')&&seen(job,'caught'))
  assert.equal(job.s.life,0)
  assert.ok(job.s.bank<job.s.score)
  assert.ok(!job.escape())
})

test('A charged tank vents, travels and blasts nearby parts loose',()=>{
  const job=market(),tank=job.parts.find(p=>p.extra&&p.role==='cell'&&p.z<site.z)
  approach(job,tank)
  const z=tank.z
  assert.ok(job.act('hammer',tank,0,0,1,1))
  assert.ok(seen(job,'vent',tank)&&!seen(job,'blast'))
  until(job,()=>seen(job,'blast',tank),5)
  assert.ok(tank.dead&&tank.z>z)
  assert.ok(job.parts.some(p=>p!==tank&&p.loose))
})

test('Water cools hot metal, generates steam and spends one charge per spray',()=>{
  const job=market(),chiller=job.parts.find(p=>p.role==='objective')
  const water=job.s.water
  approach(job,chiller)
  job.act('torch',chiller,1)
  assert.ok(chiller.heat>0&&!chiller.burning)
  assert.ok(job.act('water',chiller))
  assert.ok(seen(job,'steam',chiller)&&seen(job,'push'))
  assert.ok(chiller.wet>0&&chiller.heat===0)
  assert.ok(!job.act('water',chiller))
  assert.equal(job.s.water,water-1)
})

test('Quenching hot glass breaks it; idle heat and chain decay while points remain',()=>{
  const job=market(),pane=job.parts.find(p=>p.role==='window')
  const base=job.s.heat
  approach(job,pane)
  job.act('torch',pane,1)
  assert.ok(!pane.dead&&pane.heat>0)
  job.act('water',pane)
  assert.ok(pane.dead&&seen(job,'break',pane)&&!seen(job,'steam'))
  const score=job.s.score
  assert.ok(score>0&&job.s.heat>base&&job.s.chain>0)
  until(job,()=>job.s.heat===base&&job.s.chain===0,30)
  assert.equal(job.s.score,score)
})

test('A cracked lockbox pays out once when the player approaches',()=>{
  const job=market(),safe=job.parts.find(p=>p.role==='safe')
  const post=supports(job)[0]
  approach(job,post)
  job.act('torch',post,1)
  job.act('water',post)
  assert.ok(!post.burning&&post.wet>0)
  Object.assign(job.player,{x:safe.x,z:safe.minZ-2.3})
  for(let i=0;i<8&&!safe.cracked;i++){
    job.act('hammer',safe,0,0,1,1)
    job.step(1)
  }
  assert.ok(safe.cracked&&seen(job,'open',safe))
  assert.equal(job.s.loot,0)
  const score=job.s.score
  approach(job,safe)
  until(job,()=>seen(job,'loot',safe),2)
  job.step(1)
  assert.ok(safe.dead&&job.s.score>score)
  assert.equal(job.s.loot,1)
})

test('Missing extraction ends a run even when the only fire was extinguished',()=>{
  const job=market(),post=supports(job)[0]
  approach(job,post)
  job.act('torch',post,1)
  job.act('water',post)
  job.step(job.s.seconds+1)
  assert.ok(seen(job,'warning')&&seen(job,'caught'))
  assert.equal(job.s.phase,'caught')
  assert.equal(job.s.seconds,0)
  assert.ok(job.s.life>0&&!job.escape())
})

test('The starting tank alone cannot cash out; an actual pickup unlocks the exit',()=>{
  const job=market()
  job.act('torch',job.parts.find(p=>p.extra&&p.role==='cell'),.6)
  job.step(2)
  assert.ok(job.s.score>0&&job.s.outside)
  assert.ok(!job.s.eligible&&!job.escape())
  const box=job.parts.find(p=>p.role==='safe')
  approach(job,box)
  job.act('torch',box,1)
  job.act('water',box)
  job.step(.1)
  assert.ok(job.s.eligible&&job.s.loot===1&&!job.escape())
  Object.assign(job.player,job.start)
  assert.ok(job.escape())
  assert.equal(job.s.bank,job.s.score)
})

test('Standing at spawn through a full collapse cannot unlock extraction',()=>{
  const job=createJob(source,site,plan('B')[0])
  const tank=job.parts.find(p=>p.extra&&p.role==='cell')
  job.act('torch',tank,.6)
  until(job,()=>job.s.lost>=5,140)
  job.step(.1)
  assert.ok(job.s.outside&&!job.s.eligible&&!job.escape())
  job.step(11)
  assert.equal(job.s.phase,'caught')
  assert.equal(job.s.bank,Math.round(job.s.score*.12))
})

test('A controlled opening preserves the market for four bounty raises and a jackpot',()=>{
  const options=plan('BOLT')[0],job=createJob(source,site,options)
  const box=job.parts.find(p=>p.role==='safe')
  approach(job,box)
  job.act('torch',box,1)
  job.act('water',box)
  job.step(1) // let the steam-launched sandbag and crate hit the ground
  assert.equal(job.s.loot,1)
  const bank=job.s.score
  Object.assign(job.player,job.start)
  for(let tier=1;tier<=4;tier++){
    job.step(30)
    assert.equal(bountyValue(job.s),450+tier*1000)
    assert.equal(job.s.score,bank)
    assert.ok(!job.s.jackpot)
  }
  const mark=job.parts[job.s.mark]
  approach(job,mark)
  assert.ok(job.act('cutter',mark,1))
  assert.equal(job.events.find(e=>e.type==='bounty').bonus,4450)
  assert.ok(job.s.jackpot&&job.s.score>bank+4450)
  Object.assign(job.player,job.start)
  assert.ok(job.escape())
})

test('Five failed supports trigger a warning; extracting outside banks the score',()=>{
  const job=market(),posts=supports(job)
  approach(job,posts[0])
  job.act('torch',posts[0],1)
  for(const p of posts.slice(0,5)){
    approach(job,p)
    for(let i=0;i<12&&!p.dead;i++){
      job.act('hammer',p,0,0,1,1)
      job.step(.6)
    }
    assert.ok(p.dead,p.name)
  }
  assert.ok(job.s.lost>=5&&seen(job,'warning'))
  assert.equal(job.s.phase,'warning')
  assert.ok(!job.escape())
  Object.assign(job.player,job.start)
  assert.ok(job.escape())
  assert.equal(job.s.phase,'escaped')
  assert.ok(job.s.bank>0&&job.s.bank===job.s.score)
  assert.ok(!job.escape())
  job.step(.1)
  assert.ok(job.s.collapsed&&seen(job,'collapse'))
  const bank=job.s.bank
  const panels=job.parts.filter(p=>p.role==='roof'&&!p.dead)
  assert.ok(panels.some(p=>!p.loose))
  job.step(1)
  assert.ok(panels.every(p=>p.loose))
  assert.equal(job.s.score,bank)
})

test('Mirroring the prep cuts reverses the order of roof releases',()=>{
  for(const sign of [-1,1]){
    const job=market()
    for(const depth of [-1,1]){
      const post=supports(job).find(p=>(p.x-site.x)*sign>0&&(p.z-site.z)*depth>0)
      approach(job,post)
      assert.ok(job.act('cutter',post,1))
    }
    // Isolate the final sequence with all eight roof assemblies intact.
    Object.assign(job.s,{phase:'escaped',lost:5})
    const sides=new Map(job.parts.filter(p=>p.role==='roof').map(p=>[p,Math.sign(p.x-site.x)]))
    job.step(.7)
    const releases=job.events.filter(e=>e.type==='launch'&&sides.has(e.p))
    assert.equal(releases.length,8)
    assert.equal(sides.get(releases[0].p),sign)
    assert.equal(sides.get(releases.at(-1).p),-sign)
    assert.ok(releases.at(-1).time>releases[0].time)
  }
})

test('Retrying from the same source resets damage, resources, bodies and events',()=>{
  const job=market(),post=supports(job)[0]
  const initial={...job.s}
  approach(job,post)
  job.act('cutter',post,2)
  job.act('torch',post,1)
  job.act('water',post)
  const prop=job.parts.find(p=>p.role==='prop')
  approach(job,prop)
  job.act('kick',prop)
  job.step(.2)
  assert.ok(post.consumed&&prop.loose&&job.events.length)
  const retry=market(),fresh=retry.parts[prop.id]
  assert.equal(retry.s.phase,'case')
  assert.equal(retry.s.water,initial.water)
  assert.equal(retry.s.prep,initial.prep)
  assert.equal(retry.s.score,0)
  assert.deepEqual(retry.player,retry.start)
  assert.equal(retry.events.length,0)
  assert.notEqual(fresh.body,prop.body)
  assert.equal(fresh.z,source[prop.id].z)
  assert.ok(retry.parts.every(p=>!p.dead&&!p.loose&&!p.consumed&&!p.heat&&!p.cut))
})
