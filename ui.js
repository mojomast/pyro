import {Crosshair,Settings,Waypoints,Hammer,Layers,Fuel,Volume2,VolumeX,LockKeyhole,Check,ChevronRight,Flame,Wind,RotateCcw,X,Trophy,Footprints,ScanLine,Zap,Sparkles} from 'lucide'
import {CONTRACTS,TOOLS,SKILLS,POWERS} from './game.js'
import {art} from './arsenal.js'
import {Map as MapIcon,Warehouse,Activity,Flashlight,Binoculars,Backpack} from 'lucide'

const icons={Activity,Flashlight,Binoculars,Backpack,Map:MapIcon,Warehouse,Crosshair,Settings,Waypoints,Hammer,Layers,Fuel,Volume2,VolumeX,LockKeyhole,Check,ChevronRight,Flame,Wind,RotateCcw,X,Trophy,Footprints,ScanLine,Zap,Sparkles}
function icon(key){
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[key].map(([tag,attrs])=>`<${tag} ${Object.entries(attrs).map(([a,v])=>`${a}="${v}"`).join(' ')}/>`).join('')}</svg>`
}
const ember=`<svg viewBox="0 0 24 28"><path fill="#ff6720" d="M1 17q0-4 6-10 0 5 2 5Q14 7 11 0q9 4 7 12l3-3C31 31 0 34 1 17Z"/><path fill="#ffbc50" d="M8 21q0-2 5-8c-1 3 4 5 3 9-1 6-9 5-8-1Z"/></svg>`
const shard=`<svg viewBox="0 0 24 28"><path fill="#b588f7" d="M12 0 23 12 12 28 1 12Z"/><path fill="#e5c9ff" d="m12 0-2 12H1Z"/><path fill="#8454ca" d="m12 28 2-16h9Z"/><path fill="#cea7ff" d="M12 0 8 12l4 16 4-16Z"/></svg>`
const entries=[
  'I shut the torch off. The grain kept glowing.',
  'A whole shelf of old records. For a second I could read the words in the air.',
  'That was my chair. I used to sit in it and watch the furnace.',
  'I went home with black smoke in my hair. By dawn I was back at the gate.',
  'When the screen went dark I caught my reflection. I was grinning.',
  'The coins inside fused into a single bright drop. I kept it.',
  'I fed the machine my last coin just to hear it play one more time.',
  'I could have taken that cab out of here. I wanted to see the paint curl.',
  'Even stone gives in. I can hear the reactor humming through the wall.',
  'The last panel fell away. For a moment I could hear the rain on the roof.'
]
const $=id=>document.getElementById(id)
const num=i=>String(i).padStart(2,'0')
const cards=TOOLS.map((_,i)=>art(i))
const currency=(amount,isShard=false)=>`<i class="${isShard?'shard':'ember'}">${isShard?shard:ember}</i> ${amount}`
const act=(label,action,id='',cls='')=>`<button class="act ${cls}" data-action="${action}" data-id="${id}">${label}</button>`

export function setupUI(game,sound,settings,actions){
  let view='',selected=-1,timeout
  const panel=$('panel')
  const district=!!actions.district
  document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
  if(district){
    $('hud').classList.add('district')
    $('district').innerHTML=icon('Warehouse')+' Foundry'
    $('district').title='Return to the foundry'
    $('radar').hidden=false
    document.querySelector('[data-open=contracts]').innerHTML=icon('Map')+'Map'
  }
  function switchMode(){
    const url=new URL(location.href)
    if(district)url.searchParams.set('mode','foundry')
    else url.searchParams.set('mode','district')
    location.assign(url)
  }
  document.querySelector('.resource .ember').innerHTML=ember
  document.querySelector('.resource .shard').innerHTML=shard
  function toast(str){
    $('toast').textContent=str
    $('toast').classList.add('show')
    clearTimeout(timeout)
    timeout=setTimeout(()=>$('toast').classList.remove('show'),2100)
  }
  function audio(){
    sound.mute(settings.muted)
    $('audio').innerHTML=icon(settings.muted?'VolumeX':'Volume2')
    $('audio').title=settings.muted?'Enable sound':'Mute sound'
    $('audio').setAttribute('aria-label',$('audio').title)
  }
  function update(){
    const s=game.state
    if(district)actions.hud()
    const percent=Math.floor(game.progress*100)
    $('burn-bar').style.width=`${game.progress*100}%`
    $('percent').textContent=percent+'%'
    $('fuel').textContent=Math.ceil(game.fuel)
    $('capacity').textContent='/ '+game.maxFuel
    $('fuel-bar').style.width=game.fuel/game.maxFuel*100+'%'
    $('fuel-bar').style.opacity=game._refilling ? .4 : 1
    $('reticle').classList.toggle('hot',game.elapsed>0&&game._refilling)
    const bonus=game.challenge
    if(bonus){
      const state=bonus.done?'won':bonus.failed?'missed':'open'
      if(state!==$('challenge').dataset.state){
        $('challenge').dataset.state=state
        if(bonus.done){sound.cue('unlock');toast(`${bonus.name} · Bonus earned`)}
      }
      $('bonus-progress').textContent=bonus.done?'Earned':bonus.failed?'Missed':bonus.progress
    }
    if(s.level>=2){
      $('power').classList.toggle('ready',game.activated)
      $('charge').textContent=game.activated?'On':'Off'
    }
    if(!district&&game.elapsed>0){
      const par=CONTRACTS[s.contract].par
      $('number').textContent=`${game.tier?'Inferno '+game.tier:'Contract '+num(s.contract+1)}  ·  ${game.elapsed.toFixed(1)} / ${par}s`
    }
  }
  function refresh(){
    const s=game.state
    if(!district){
      $('mission').textContent=CONTRACTS[s.contract].name
      $('objective').textContent=CONTRACTS[s.contract].description
      $('challenge').hidden=!game.challenge
      $('number').textContent=game.tier?`Inferno ${game.tier} · Par ${CONTRACTS[s.contract].par}s`:`Contract ${num(s.contract+1)}`
    }
    if(game.challenge){
      $('bonus-title').textContent=game.challenge.name
      $('bonus-description').textContent=game.challenge.description
    }
    $('power').hidden=s.level<2
    $('power').innerHTML=`<kbd>F</kbd> ${POWERS[s.power].name} <span id="charge"></span>`
    $('power').title=POWERS[s.power].description
    $('lvl').textContent='Level '+num(s.level)
    $('xp').textContent=`${s.xp} / ${game.nextXP} XP`
    $('xp-bar').style.width=s.xp/game.nextXP*100+'%'
    $('embers').textContent=s.embers.toLocaleString()
    $('shards').textContent=s.shards
    document.querySelector('[data-open=skills]').classList.toggle('notify',s.shards>0&&SKILLS.some((sk,i)=>sk.max>s.skills[i]))
    document.querySelector('[data-open=arsenal]').classList.toggle('notify',TOOLS.some((t,i)=>!s.owned[i]&&t.cost<=s.embers&&s.level>=t.level))
    $('slots').innerHTML=TOOLS.map(({name,level,cost},i)=>{
      const open=s.owned[i]||i===1
      const tip=s.owned[i]?name:open?'Club hammer · Upgrade in Arsenal':`${name} · Level ${level} · ${cost} embers`
      return `<button aria-label="${tip}" aria-pressed="${i===s.tool}" title="${tip}" data-tool="${i}" class="${i===s.tool?'chosen':open?'':'locked'}"><span>${i+1}</span><img draggable="false" src="${cards[i]}" alt="">${open?'':icon('LockKeyhole')}</button>`
    }).join('')
    audio();update()
  }
  const titles={skills:'Skill tree',contracts:'Contracts',inferno:'Inferno trials',powers:'Field gear',settings:'Settings',arsenal:'Arsenal',reset:'Erase progress?',restart:'Restart contract?'}
  function draw(){
    const s=game.state,contract=s.contract,c=CONTRACTS[contract]
    let title=titles[view],subtitle='',body='',tag='The foundry'
    if(view==='skills'){
      tag=`${currency(s.shards,true)} ${s.shards===1?'Shard':'Shards'}`
      subtitle='Spend one shard per rank. Gain shards by leveling up and beating par for the first time.'
      body=`<div class="tree">${[...new Set(SKILLS.map(sk=>sk.branch))].map((branch,b)=>`<div><h3>${icon(['Flame','Hammer','Activity'][b])}${branch}</h3>${SKILLS.map((sk,i)=>{
        if(sk.branch!==branch)return ''
        const rank=s.skills[i],locked=sk.requires!==null&&!s.skills[sk.requires]
        return `<button class="skill ${locked?'dim':rank?'trained':''}" data-action="upgrade" data-id="${i}"><b>${sk.name}<em>${locked?icon('LockKeyhole'):rank===sk.max?icon('Check'):`${rank}/${sk.max}`}</em></b>${sk.description}</button>`
      }).join('')}</div>`).join('')}</div>`
    } else if(view==='powers'){
      tag='Arsenal · Accessories'
      subtitle='Equip one accessory. Toggle it with F or tap its name on the HUD.'
      body=act('Tools','arsenal')+POWERS.map((p,i)=>`<div class="toolrow"><i style="color:var(--orange)">${icon(['Flashlight','Binoculars','ScanLine','Backpack'][i])}</i><div><b>${p.name}</b><p>${p.description}</p></div>
        ${act(s.level<p.level?'Level '+p.level:s.power===i?icon('Check')+' Equipped':'Equip','selectPower',i,s.level>=p.level&&s.power===i?'active':'')}</div>`).join('')
    } else if(view==='arsenal'){
      tag=`${currency(s.embers)} Embers`
      subtitle=`Level ${s.level}  ·  ${s.owned[1]?'Purchases are permanent.':'Slot 2 includes a free club hammer. Upgrade it to the sledgehammer here.'}`
      body=act(icon('Backpack')+' Field gear','powers')+TOOLS.map((tool,i)=>`<div class="toolrow ${selected===i?'selected':''}"><img src="${cards[i]}" alt=""><div><b>${tool.name}</b><p>${tool.description}</p><small>${tool.reach} m reach &nbsp;·&nbsp; ${tool.drain} stamina/s</small></div>
        ${act(s.tool===i&&s.owned[i]?`${icon('Check')} Equipped`:s.owned[i]?'Equip':`${s.level<tool.level?'Lv. '+tool.level+' · ':''}${currency(tool.cost)}`,s.owned[i]?'equip':'buy',i,s.tool===i&&s.owned[i]?'active':'')}</div>`).join('')
    } else if(view==='inferno'){
      tag=`${s.inferno.reduce((a,b)=>a+b,0)} / 30 trials mastered`
      subtitle='Beat par for a shard and higher payouts. Tier 1 adds armor, tier 2 drains 65% more stamina, and tier 3 slows damage. Each tier adds more armor and a 50% payout bonus.'
      body=act('Contracts','contracts')+`<div class="jobs">${CONTRACTS.map(({name,target,par},i)=>{
        const rank=s.inferno[i],unlocked=s.completed[i]
        return `<button data-action="trial" data-id="${i}" class="${!unlocked?'dim':''}"><strong>${num(i+1)}</strong><div><b>${name}</b><p>${target}</p></div><small>${rank===3?'Mastered':'Tier '+(rank+1)}<br>Par ${par}s</small>${icon(!unlocked?'LockKeyhole':rank===3?'Trophy':'ChevronRight')}</button>`
      }).join('')}</div>`
    } else if(view==='contracts'&&district){
      const {sites,selected,done}=actions.district()
      tag=`Free roam · ${done} / 12 objectives`
      title='Ironworks district'
      subtitle='Choose a waypoint or explore freely. Destroy the marked equipment and bring down each building for separate payouts. Finish all 12 for three extra shards.'
      body=`<div class="jobs">${sites.map(({name,goal,distance,primary,collapsed},i)=>`<button data-action="track" data-id="${i}" class="${i===selected?'selected':''}">
        <strong>${num(i+1)}</strong><div><b>${name} · ${distance} m</b><p>${primary?'✓ ':''}${goal}<br>${collapsed?'✓ ':''}Collapse building</p></div>
        ${icon(primary&&collapsed?'Check':'ChevronRight')}</button>`).join('')}</div>
        <p class="guide">Use the hammer in slot 2 to breach walls. Break both supports in a corner to drop that roof section, or five supports to bring down the building. Destroyed parts and rewards are saved.</p>
        <footer>${act('Rebuild district','restart')}${act('Return to foundry','mode')}${act('Resume','close','','primary')}</footer>`
    } else if(view==='contracts'){
      tag=`${s.completed.filter(Boolean).length} / ${CONTRACTS.length} complete`
      subtitle='Finish a contract to unlock the next. Beat par for 25% more embers. Optional challenges pay another 30% of base embers. Selecting a target starts a fresh round.'
      body=act(icon('Flame')+' Inferno trials','inferno')+`<div class="jobs">${CONTRACTS.map(({name,target,par},i)=>{
        const best=s.bestTimes[i],unlocked=game.available(i)
        return `<button data-action="start" data-id="${i}" class="${!unlocked?'dim':i===contract?'selected':''}"><strong>${num(i+1)}</strong><div><b>${name}</b><p>${target}${s.challenges[i]?` · Bonus ×${s.challenges[i]}`:''}</p></div><small>${best?`Best ${best}s<br>`:''}Par ${par}s</small>${icon(!unlocked?'LockKeyhole':best&&best<=par?'Trophy':best?'Check':'ChevronRight')}</button>`
      }).join('')}</div>`
    } else if(view==='settings'){
      tag=`Paused · Three.js r188 · ${actions.backend}`
      body=`<div class="settings">
        <div>Sound${act(settings.muted?'Off':'On','mute')}</div>
        <div>Render quality${act(['Performance','Balanced','High'][settings.quality],'quality')}</div>
        <div>Camera shake${act(settings.shake?'On':'Off','shake')}</div>
        ${matchMedia('(pointer: coarse)').matches?'':`<div>Mouse look in first person${act(settings.mouseLook?'On':'Off','mouseLook')}</div>`}
        </div>${district?`<p class="guide">WASD · Move &nbsp; / &nbsp; Shift · Sprint &nbsp; / &nbsp; M · Map &nbsp; / &nbsp; L · Mouse lock &nbsp; / &nbsp; F · Gear. Right-drag or use arrow keys to look. Move within reach and hold to work. Release to recover stamina.</p>`:`<p class="guide">Hold to use the selected tool. Try the torch on wood and the hammer on hard parts. Release to recover stamina. Right-drag or swipe to rotate.</p>
        <p class="guide">V · Walk or return to the stand. WASD to move, Shift to sprint. Look with the mouse, right-drag or arrow keys. Esc releases the mouse; press L to capture it.</p>
        <p class="guide">C · Inspect the interior with the burn paused. On touchscreens use the move and look sticks in Walk mode.</p>
        <p class="guide">1–5 · Tools &nbsp; / &nbsp; A, D · Rotate &nbsp; / &nbsp; Space · Work &nbsp; / &nbsp; F · Gear &nbsp; / &nbsp; Esc · Pause</p>`}
        <footer>${act('Ironworks','route','district')}${act('Heavy Works','route','heavy')}${district?act('Foundry','route','foundry'):act('Free roam','route','roam')}${act('Sandbox','route','sandbox')}</footer>
        <footer>${act('Erase save','reset','','danger')}${act(icon('RotateCcw')+' Restart','restart')}${act('Resume','close','','primary')}</footer>`
    } else if(view==='complete'){
      const reward=game.reward,last=contract===CONTRACTS.length-1
      const unlock=POWERS.find(p=>s.level>=p.level&&s.level-reward.levels<p.level)
      title=game.tier?reward.promotion?'Tier mastered':reward.beatPar?'Trial complete':'Over par':last?'Foundry mastered':c.name
      tag=`${icon('Trophy')} ${game.tier?'Inferno '+game.tier:'Contract '+num(contract+1)} complete`
      subtitle=`${reward.time}s / ${c.par}s par ${reward.beatPar?' · '+(reward.newMastery?'First mastery':'Par beaten')+' · +25% embers':''}`
      body=`<div class="prizes"><span>+${reward.xp} XP</span><span>${currency('+'+reward.embers)}</span><span>${currency('+'+reward.shards,true)}</span></div>
        ${game.challenge?`<p class="guide">${game.challenge.name} · ${reward.challengeBonus?`+${reward.challengeBonus} bonus embers included`:'Bonus missed'}</p>`:''}
        <blockquote>“${entries[contract]}”</blockquote>
        <p class="guide">${reward.levels?`Level ${s.level} reached. `:''}${unlock?`${unlock.name} unlocked in Arsenal → Field gear. `:''}${game.tier?`Inferno tiers mastered: ${s.inferno[contract]} / 3`:last?'Try Inferno trials in Contracts.':`Next: ${CONTRACTS[contract+1].name} · ${CONTRACTS[contract+1].target}`}</p>
        <footer>${act(icon('RotateCcw')+' Replay','replay',contract)}${act('Arsenal','arsenal')}${act('Skills','skills')}${game.tier?act('Trials','inferno','','primary'):last?act('Contracts','contracts','','primary'):act('Next contract '+icon('ChevronRight'),'start',contract+1,'primary')}</footer>`
    } else if(view==='restart'&&district){
      title='Rebuild the district?'
      subtitle='Restore all six buildings and reset district objectives. You keep your rewards and campaign progress.'
      body=`<footer>${act('Cancel','close')}${act('Rebuild','rebuild','','primary')}</footer>`
    } else {
      const wipe=view==='reset'
      subtitle=wipe?'All tools, skills, records and rewards will be lost. This cannot be undone.':'Start this target again with full stamina. Your current work will be lost.'
      body=`<footer>${act('Cancel','close')}${act(wipe?'Erase progress':'Restart',wipe?'wipe':'replay',contract,'primary')}</footer>`
    }
    panel.className=view
    panel.innerHTML=`${view==='complete'?'':`<button class="close" aria-label="Close" data-action="close">${icon('X')}</button>`}<div class="eyebrow">${tag}</div><h2 id="title">${title}</h2>${subtitle?`<p class="sub">${subtitle}</p>`:''}${body}`
  }
  function open(name,id=-1){
    actions.stop()
    view=name;selected=id
    $('overlay').hidden=!name
    $('hud').inert=!!name
    if(name){
      draw();panel.scrollTop=0
      panel.querySelector('.close,.primary')?.focus({preventScroll:true})
      if(id>=0)panel.querySelector('.selected')?.scrollIntoView({block:'nearest'})
    }
  }
  function close(){
    if(view==='reset'||view==='restart')open('settings')
    else if(game.done)open('complete')
    else{open('');actions.resume()}
  }
  function choose(i){
    if(i!==1&&!game.state.owned[i])return open('arsenal',i)
    game.equip(i);refresh();toast(game.tool.name)
  }
  function mute(){
    settings.muted=!settings.muted
    actions.save();audio()
  }
  document.addEventListener('click',e=>{
    if(e.target===$('overlay'))return close()
    const el=e.target.closest('button')
    if(!el)return
    sound.cue('click')
    const {open:name,tool,action,id}=el.dataset
    if(el.id==='district'||action==='mode')return switchMode()
    if(el.id==='sandbox'||action==='route'){
      const url=new URL(location.href)
      url.searchParams.set('mode',action==='route'?id:'sandbox')
      return location.assign(url)
    }
    if(el.id==='radar')return open('contracts')
    if(action==='track'){actions.track(+id);return close()}
    if(action==='rebuild'){game.rebuildDistrict();return location.reload()}
    if(el.id==='audio')return mute()
    if(el.id==='power')return actions.activate()
    if(name)return open(name)
    if(tool!==undefined)return choose(+tool)
    if(!action)return
    if(action==='close')return close()
    if(titles[action])return open(action)
    if(['start','wipe','trial','replay'].includes(action)){
      if(action==='wipe')game.reset()
      else if(action==='trial'&&!game.state.completed[id])return toast(`Complete ${CONTRACTS[id].name} first.`)
      else if(!game.available(+id))return toast(`Complete ${CONTRACTS[id-1].name} first.`)
      const tier=action==='replay'?game.tier:action==='trial'?Math.min(3,game.state.inferno[id]+1):0
      open('');actions.start(+id,tier);return
    }
    if(action==='mute')mute()
    else if(['quality','shake','mouseLook'].includes(action)){
      settings[action]=action==='quality'?(settings.quality+1)%3:!settings[action]
      actions.save()
    }else {
      const result=game[action](+id)
      if(result!==true){sound.cue('error');return toast(result)}
      sound.cue('unlock');refresh()
      if(action!=='upgrade'){close();toast((action==='selectPower'?POWERS:TOOLS)[id].name+' equipped');return}
    }
    draw()
  })
  refresh()
  return {refresh,update,open,choose,toast,get paused(){return !!view},escape(){view?close():open('settings')}}
}
