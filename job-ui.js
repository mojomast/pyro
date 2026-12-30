import './job.css'
import {art} from './arsenal.js'
import {
  Activity, ArrowRight, Bomb, Boxes, BriefcaseBusiness, ChevronDown, Cross, Dices, Droplets,
  Flame, Footprints, Gauge, HeartPulse, Keyboard, LogOut, Magnet, Monitor, Music,
  Pause, Play, RotateCcw, Scissors, Share2, Shield, Timer,
  TriangleAlert, Vibrate, Volume2, Warehouse, Wind, Zap
} from 'lucide'

const tools=[
  ['Torch',0,'Hold on a red tank to ignite it. Back away when it vents.'],
  ['Hammer',1,'Hold to charge, release to smash a lock or launch cargo. Hit the edge for spin.'],
  ['Cutter',2,'Hold on a support to notch it. Use the winch to pull it free.'],
  ['Water',5,'Cool a path or spray a hot lock to open it with steam.'],
  ['Winch',6,'Hold cargo, debris, a striped pin or a notched post. Aim and release to throw.']
]
const bindings=[
  ['WASD','Move'],['Shift','Sprint'],['L','Capture mouse'],['Arrows','Look'],
  ['Click / Space','Use tool'],['1–5 / Wheel','Tools'],['Q','Kick'],['E','Extract'],['R','Retry job'],['Esc','Pause & release']
]
const points=new Intl.NumberFormat('en-US')
const pad=n=>String(n).padStart(2,'0')
function icon(paths){
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths.map(([tag,attrs])=>`<${tag} ${Object.entries(attrs).map(([k,v])=>`${k}="${v}"`).join(' ')}/>`).join('')}</svg>`
}
const action=(cmd,svg,label,key='')=>`<button data-cmd="${cmd}">${icon(svg)}${label}${key?`<kbd>${key}</kbd>`:''}</button>`
const preference=(cmd,svg,label)=>`<button data-cmd="${cmd}">${icon(svg)}${label}<b data-field="${cmd}"></b></button>`
const upgradeIcons=new Map([
  ['brand',Flame],['boiler',Wind],['aftershock',Activity],['shears',Scissors],['salvage',Droplets],
  ['boot',Footprints],['fuse',Bomb],['siphon',HeartPulse],['catch',Magnet]
])
function upgrade({id,name,description},index,pick){
  const el=document.createElement(pick?'button':'div')
  const symbol=upgradeIcons.get(id)??[Zap,Shield,Gauge][index]
  el.innerHTML=`${icon(symbol)}<span><b></b><small></small></span>${pick?icon(ArrowRight):''}`
  el.querySelector('b').textContent=name
  el.querySelector('small').textContent=description
  if(pick){
    el.dataset.cmd='pick'
    el.value=id
  }
  return el
}

export function jobUI(command,heavy){
  const root=document.createElement('div')
  root.id='job-ui'
  const images=tools.map(([,index])=>`<img src="${art(index)}" draggable="false" alt="">`)
  const steps=heavy?[
    [4,'Pull the striped pin','Hold the winch to drop the weight. Aim and release to throw the pin.'],
    [2,'Drop two supports','Notch each with the cutter, then pull with the winch. Hit two different targets hard.'],
    [1,'Get outside','Cross the teal line and extract. Dropping five supports also unlocks the exit.']
  ]:[
    [0,'Light the red tank','Hold the torch on the tank, then stand back. Lighting it starts the clock.'],
    [1,'Grab the gold','Go inside. Charge and release the hammer twice on a gold box. Walk up to collect.'],
    [3,'Get out alive','Follow the teal arrow outside and extract. Use water to clear a path through fire.']
  ]
  const modes=[
    heavy?['district',Warehouse,'Ironworks','4 jobs · Gold & upgrades']:['heavy',Magnet,'Heavy Works','2 jobs · Industrial demolition'],
    ['foundry',Flame,'Foundry','Learn tools · Unlock gear'],
    ['roam',Footprints,'Free roam','Explore six connected sites'],
    ['sandbox',Boxes,'Sandbox','Experiment with materials']
  ]
  root.innerHTML=`
    <div class="job-hud">
      <div class="job-top">
        <div class="job-location"><span><b data-field="job"></b><span data-field="site"></span></span></div>
        <div class="job-run">
          <div><strong data-field="score"></strong> PTS</div>
          <div>${icon(Flame)} Heat <b data-field="heat"></b><span>Chain <b data-field="chain"></b></span></div>
        </div>
        <button data-cmd="pause" aria-label="Pause, help and modes" title="Pause, help and modes (Esc)">${icon(Pause)}<kbd>Esc</kbd></button>
      </div>
      <div class="job-goal" data-field="goal"></div>
      <div class="job-progress">
        <div class="job-supports">Supports <b data-field="supports"></b><i aria-hidden="true"></i></div>
        <div class="job-impacts" ${heavy?'':'hidden'}>Hits <b data-field="hits"></b></div>
        <div>${icon(BriefcaseBusiness)} Loot <b data-field="loot"></b></div>
        <div class="job-prep">Prep cuts <b data-field="prep"></b></div>
        <div class="job-clock" hidden>${icon(Timer)}${icon(TriangleAlert)}<span data-field="danger"></span><strong data-field="time"></strong></div>
      </div>
      <div class="job-bottom">
        <div class="job-vitals">
          <div>${icon(Cross)} Health <b data-field="life"></b></div>
          <i></i>
          <div class="job-wind">${icon(Wind)} <span data-field="wind"></span></div>
        </div>
        <div class="job-belt" role="group" aria-label="Tools">
          ${tools.map(([name,,hint],i)=>`<button data-cmd="tool" data-tool="${i}" title="${i+1} · ${name} — ${hint}">
            <kbd>${i+1}</kbd>${images[i]}${name}${i===3?'<b data-field="water"></b>':''}
          </button>`).join('')}
        </div>
        ${action('exit',LogOut,'Extract','E')}
        ${action('kick',Footprints,'Kick','Q')}
      </div>
      <div class="job-toast" role="status"></div>
      <div class="job-finish" role="status"><strong data-field="outcome"></strong>
        <span data-field="take"></span></div>
    </div>
    <dialog class="job-panel" aria-labelledby="job-title">
      <div class="job-stamp"><span data-field="location"></span><b data-field="stage"></b></div>
      <div class="job-heading"><h2 id="job-title" data-field="title"></h2>${action('modes',ChevronDown,'Modes')}</div>
      <div class="job-content">
        <div class="job-start">
          ${steps.map(([i,title,desc])=>`<div class="job-step">${images[i]}<div><b>${title}</b><p>${desc}</p></div></div>`).join('')}
          <div class="job-actions">${action('play',Play,'Play','Enter')}</div>
          <p class="job-desktop"><b>WASD</b> move · <b>Click</b> use tool · <b>1–5 / Wheel</b> tools · <b>E</b> extract · <b>H</b> help · <b>Esc</b> pause</p>
          <p class="job-touch">Left stick to move, right stick to look. Tap a tool, then hold on the scene to use it. Tap Extract outside.</p>
          <p class="job-path">Bank your score at extraction. Pick an upgrade between jobs.</p>
        </div>
        <div class="job-pause">
          <div class="job-actions">${action('resume',Play,'Resume','Esc')}${action('retry',RotateCcw,'Retry','R')}</div>
          <p data-field="current"></p>
          <h3>Preferences</h3>
          <div class="job-options">
            ${preference('mute',Volume2,'Sound')}
            ${preference('music',Music,'Music')}
            ${preference('shake',Vibrate,'Camera shake')}
            ${preference('quality',Monitor,'Quality')}
          </div>
          <small data-field="details"></small>
        </div>
        <div class="job-guide">
          <div class="job-options job-desktop">${preference('mouseLook',Monitor,'Mouse look')}</div>
          <details class="job-help">
            <summary>${icon(Keyboard)} Controls & tips ${icon(ChevronDown)}</summary>
            <div class="job-keys">${bindings.map(([key,label])=>`<span><kbd>${key}</kbd>${label}</span>`).join('')}</div>
            <p class="job-touch">Use the sticks to move and look. Hold the scene to work.</p>
            <p class="job-desktop">Mouse look keeps your aim centered. With it off, move the cursor to aim and right-drag to turn.</p>
            <h3>Plan your demolition</h3>
            <p>Scout at your own pace. You have three cuts per job. Fire and winch grabs start the clock.</p>
            ${tools.map(([name,,hint],i)=>`<div class="job-tip">${images[i]}<span><b>${name}</b> ${hint}</span></div>`).join('')}
            <p>${heavy?'Land hard hits on two different targets and drop two supports, or drop five supports. Above 100% load a part starts to fail. Heat or notch it to lower its capacity.':'Collect gold, or bring down five supports after entering or cutting.'} Step outside the teal line and press <b>E</b> or tap <b>Extract</b>.</p>
            <p>After your first pickup, marks pay an extra 1,000 × Heat for each 30 seconds since ignition. Hit a mark after two minutes and escape for a jackpot.</p>
            <p>Alternate tools to build Heat. Escape to bank everything or keep 12% if caught. Pick one upgrade between jobs. Retry replaces only this job’s score.</p>
          </details>
        </div>
        <div class="job-result">
          <p data-field="reason"></p>
          <div class="job-receipt">
            <div class="job-payoff"><strong data-field="bank"></strong><span data-field="rate"></span></div>
            <div class="job-stats">
              <span>Score<b data-field="points"></b></span>
              <span>Best chain<b data-field="best"></b></span>
              <span>Supports<b data-field="lost"></b></span>
              <span>Loot<b data-field="collected"></b></span>
            </div>
          </div>
        </div>
        <div class="job-sheet">
          <div class="job-stats job-totals">
            <span>Run total<b data-field="totalBank"></b></span>
            <span>Best run<b data-field="record"></b></span>
            <span>Best job<b data-field="splitBest"></b></span>
          </div>
          <div class="job-brief">
            <p data-field="hook"></p>
            <p><b>Twist</b> <span data-field="twist"></span></p>
            <p><b>Weather</b> <span data-field="weather"></span></p>
            <h3>Build</h3>
            <div class="job-build"></div>
          </div>
          <div class="job-seeds">
            <div class="job-share"><span>Seed <b data-field="seed"></b></span>${action('share',Share2,'Share')}</div>
            <p class="job-feedback" role="status"></p>
            <form class="job-seed-form">
              <input name="seed" autocomplete="off" autocapitalize="off" spellcheck="false" required
                aria-label="Run seed" placeholder="Enter a seed" maxlength="20" pattern="[a-zA-Z0-9\\-]+" title="Use letters, numbers or hyphens">
              <button type="submit" data-cmd="seed">Start seed ${icon(ArrowRight)}</button>
            </form>
            <div class="job-replay">${action('same',RotateCcw,'Same run')}${action('new',Dices,'New run')}</div>
          </div>
        </div>
        <div class="job-draft">
          <h3 data-field="choose"></h3>
          <p data-field="next"></p>
          <div class="job-choices"></div>
        </div>
        <div class="job-retry">
          ${action('retry',RotateCcw,'Retry job','R')}
          <p>Retry replaces this job's score.</p>
        </div>
        <div class="job-modes">
          <h3>Other modes</h3>
          <div class="job-links">${modes.map(([id,symbol,label,desc])=>`<button data-cmd="${id}">${icon(symbol)}<span>${label}<small>${desc}</small></span></button>`).join('')}</div>
          <small>Switching modes ends the current run.</small>
        </div>
      </div>
    </dialog>`
  const $=selector=>root.querySelector(selector)
  const fields=Object.fromEntries(Array.from(root.querySelectorAll('[data-field]'),el=>[el.dataset.field,el]))
  const hud=$('.job-hud'),dialog=$('dialog'),pause=$('.job-pause'),result=$('.job-result')
  const belt=[...root.querySelectorAll('[data-tool]')],vitals=$('.job-vitals'),supports=$('.job-supports')
  const clock=$('.job-clock'),prep=$('.job-prep'),exit=$('[data-cmd=exit]'),notice=$('.job-toast')
  const seedForm=$('.job-seed-form'),feedback=$('.job-feedback')
  exit.hidden=true
  const brand=document.querySelector('#hud .brand')
  if(brand){
    $('.job-location').prepend(brand.cloneNode(true))
    $('.job-stamp').prepend(brand.cloneNode(true))
  }
  document.body.append(root)
  root.addEventListener('click',e=>{
    const button=e.target.closest('button')
    if(!button)return
    const {cmd,tool}=button.dataset
    if(cmd==='modes'){
      $('.job-links button').focus({preventScroll:true})
      $('.job-modes').scrollIntoView({block:'nearest'})
      return
    }
    // The share handler anchors its confirmation to the active button.
    if(cmd==='share')button.focus({preventScroll:true})
    else if(e.detail)button.blur()
    if(cmd==='tool')command(cmd,Number(tool))
    else if(cmd==='pick')command('pick',button.value)
    else if(cmd==='same')command('seed',fields.seed.textContent)
    else if(cmd!=='seed')command(cmd)
  })
  seedForm.addEventListener('submit',e=>{
    e.preventDefault()
    command('seed',seedForm.elements.seed.value)
  })
  // The game owns Escape, including pointer lock and pause state.
  dialog.addEventListener('cancel',e=>e.preventDefault())

  function text(key,value){
    if(fields[key].textContent!==String(value))fields[key].textContent=value
  }
  function meter(el,n){
    const fill=n+'%'
    if(el.style.getPropertyValue('--fill')!==fill)el.style.setProperty('--fill',fill)
  }
  function visible(el,show){
    if(el.hidden===show)el.hidden=!show
  }
  function preferences(s){
    text('mouseLook',s.mouseLook?'On · Center aim':'Off · Cursor')
    text('mute',s.muted?'Off':'On')
    text('music',s.music?'On':'Off')
    text('shake',s.shake?'On':'Off')
    text('quality',['Performance','Balanced','High'][s.quality])
    text('details',s.backend)
  }
  function update(s){
    const warning=s.phase==='warning',live=warning||s.phase==='live'
    const done=s.phase==='escaped'||s.phase==='caught'
    hud.classList.toggle('job-done',done)
    if(done){
      hud.classList.toggle('job-loss',s.phase==='caught')
      text('outcome',s.phase==='escaped'?'Escaped':'Caught')
      text('take',`${points.format(s.bank)} banked`)
    }
    if(dialog.open)preferences(s)
    text('site',s.site)
    text('job',`Job ${s.job}/${s.total}`)
    text('goal',s.goal)
    text('score',points.format(s.score))
    text('heat','×'+s.heat.toFixed(1))
    text('chain',s.chain)
    text('supports',`${Math.min(5,s.lost)}/5`)
    if(heavy)text('hits',`${Math.min(2,s.impacts)}/2`)
    meter(supports,Math.min(5,s.lost)*20)
    text('loot',`${s.loot}/${s.lootTotal}`)
    text('prep',`${s.prep}/3`)
    visible(prep,s.phase==='case')
    visible(clock,live)
    if(live){
      const t=Math.max(0,Math.ceil(s.seconds))
      text('time',`${pad(Math.floor(t/60))}:${pad(t%60)}`)
      text('danger',warning&&s.lost>=5?'Collapse':'Deadline')
      clock.classList.toggle('job-urgent',warning||t<=10)
    }
    visible(exit,live&&s.outside&&s.eligible)
    hud.classList.toggle('job-alarm',warning)
    text('life',Math.ceil(s.life))
    meter(vitals,Math.ceil(s.life))
    vitals.classList.toggle('job-critical',s.life<=25)
    text('wind',s.wind)
    text('water',Math.ceil(s.water))
    meter(belt[1],s.tool===1?Math.round(s.charge*100):0)
    meter(belt[4],s.tool===4?Math.round(s.charge*100):0)
    belt.forEach((button,i)=>{
      const selected=String(i===s.tool)
      if(button.ariaPressed!==selected)button.ariaPressed=selected
    })
  }
  let timer
  function toast(message,duration=2100){
    clearTimeout(timer)
    if(dialog.open){
      feedback.textContent=message
      timer=setTimeout(()=>feedback.textContent='',3200)
    }else{
      notice.textContent=message
      notice.classList.add('job-show')
      timer=setTimeout(()=>{notice.classList.remove('job-show');notice.textContent=''},duration)
    }
  }
  function panel(view,s){
    if(!view){
      dialog.close()
      hud.hidden=false
      clearTimeout(timer)
      notice.classList.remove('job-show')
      notice.textContent=''
      return
    }
    const start=view==='start',paused=view==='pause',escaped=s.phase==='escaped',final=view==='result'&&s.job>=s.total
    const mode=start||paused?view:final?'final':'draft'
    const changed=!dialog.open||dialog.dataset.mode!==mode||fields.seed.textContent!==s.seed
    dialog.dataset.mode=mode
    $('.job-start').hidden=!start
    $('.job-guide').hidden=!start&&!paused
    $('.job-modes>small').hidden=start||final
    $('.job-sheet').hidden=start
    pause.hidden=!paused
    result.hidden=paused||start
    $('.job-brief').hidden=!paused
    $('.job-seeds').hidden=mode==='draft'
    $('[data-cmd=same]').hidden=!final
    $('.job-draft').hidden=mode!=='draft'
    $('.job-retry').hidden=paused||start
    hud.hidden=true
    notice.classList.remove('job-show')
    text('location',s.site)
    text('stage',`Job ${s.job}/${s.total}`)
    text('seed',s.seed)
    text('totalBank',points.format(s.totalBank))
    text('record',points.format(s.record))
    text('splitBest',points.format(s.splitBest))
    if(start){
      text('title',heavy?'Heavy Works':'Ironworks')
      preferences(s)
    }else if(paused){
      text('title','Paused')
      text('current',s.goal)
      preferences(s)
      text('hook',s.hook)
      text('twist',s.twist)
      text('weather',s.weather)
      const build=$('.job-build')
      build.replaceChildren(...s.build.map((item,i)=>upgrade(item,i,false)))
      if(!s.build.length)build.textContent='No upgrades yet'
    }else{
      const outcome=escaped?'Escaped':'Caught'
      text('title',final?'Run complete':outcome)
      const rank=s.bank>=65000?'Gold':s.bank>=32000?'Silver':s.bank>=12000?'Bronze':''
      text('reason',[final&&outcome,s.reason,rank||'Bronze at 12,000',s.impacts&&`${s.impacts} impacts`,s.bounties&&`${s.bounties} marked`,escaped&&s.jackpot&&'Jackpot'].filter(Boolean).join(' • '))
      text('rate',escaped?'Banked':'12% banked')
      text('points',points.format(s.score))
      text('best',s.best)
      text('lost',s.lost)
      text('collected',`${s.loot}/${s.lootTotal}`)
      text('bank',points.format(s.bank))
      if(!final){
        text('choose',`Pick an upgrade for job ${s.job+1} • ${s.next.site.name}`)
        text('next',`${s.next.weather} • ${s.next.hook}. Your upgrade lasts the rest of this run.`)
        $('.job-choices').replaceChildren(...s.choices.map((item,i)=>upgrade(item,i,true)))
      }
    }
    if(changed){
      seedForm.reset()
      feedback.textContent=''
      $('.job-help').open=false
      if(!dialog.open)dialog.showModal()
      dialog.scrollTop=0
      const focus=start?'play':paused?'resume':final?'new':'pick'
      $(`[data-cmd=${focus}]`)?.focus({preventScroll:true})
    }
  }
  function help(){
    const guide=$('.job-help')
    guide.open=true
    guide.scrollIntoView({block:'start'})
    guide.querySelector('summary').focus({preventScroll:true})
  }
  return {update,toast,panel,help}
}
