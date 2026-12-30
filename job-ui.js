import './job.css'
import {art} from './arsenal.js'
import {
  ArrowRight, Boxes, BriefcaseBusiness, Cross, Flame, Footprints, LogOut,
  Monitor, Pause, Play, RotateCcw, Timer, TriangleAlert, Vibrate, Volume2, Warehouse, Wind
} from 'lucide'

const tools=[
  ['Torch',0,'Light the fire to start the clock.'],
  ['Hammer',1,'Hold to charge. Release to strike.'],
  ['Cutter',2,'Aim at a brace to mark it for cutting.'],
  ['Water',5,'Spray hot metal to make steam.']
]
const bindings=[
  ['WASD','Move'],['Shift','Sprint'],['L','Lock mouse'],['Right-drag','Look'],
  ['Space','Work'],['1–4','Tools'],['Q','Kick'],['E','Extract'],['R','Instant retry'],['Esc','Pause']
]
const points=new Intl.NumberFormat('en-US')
const pad=n=>String(n).padStart(2,'0')
function icon(paths){
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths.map(([tag,attrs])=>`<${tag} ${Object.entries(attrs).map(([k,v])=>`${k}="${v}"`).join(' ')}/>`).join('')}</svg>`
}
const action=(cmd,svg,label,key='')=>`<button data-cmd="${cmd}">${icon(svg)}${label}${key?`<kbd>${key}</kbd>`:''}</button>`
const preference=(cmd,svg,label)=>`<button data-cmd="${cmd}">${icon(svg)}${label}<b data-field="${cmd}"></b></button>`

export function jobUI(command){
  const root=document.createElement('div')
  root.id='job-ui'
  const images=tools.map(([,index])=>`<img src="${art(index)}" draggable="false" alt="">`)
  root.innerHTML=`
    <div class="job-hud">
      <div class="job-top">
        <div class="job-location"><span data-field="site"></span></div>
        <div class="job-run">
          <div><strong data-field="score"></strong> PTS</div>
          <div>${icon(Flame)} Heat <b data-field="heat"></b><span>Chain <b data-field="chain"></b></span></div>
        </div>
        <button data-cmd="pause" aria-label="Pause" title="Pause (Esc)">${icon(Pause)}</button>
      </div>
      <div class="job-goal" data-field="goal"></div>
      <div class="job-progress">
        <div class="job-supports">Supports <b data-field="supports"></b><i aria-hidden="true"></i></div>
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
    </div>
    <dialog class="job-panel" aria-labelledby="job-title">
      <div class="job-stamp"><span data-field="location"></span></div>
      <h2 id="job-title" data-field="title"></h2>
      <div class="job-pause">
        <div>
          <div class="job-actions">${action('resume',Play,'Resume','Esc')}${action('retry',RotateCcw,'Retry','R')}</div>
          <h3>Preferences</h3>
          <div class="job-options">
            ${preference('mute',Volume2,'Sound')}
            ${preference('shake',Vibrate,'Camera shake')}
            ${preference('quality',Monitor,'Quality')}
          </div>
          <h3>Leave job</h3>
          <div class="job-links">${action('foundry',Warehouse,'Warm-ups')}${action('sandbox',Boxes,'Sandbox')}</div>
          <small data-field="details"></small>
        </div>
        <div class="job-help">
          <h3>Controls</h3>
          <div class="job-keys">${bindings.map(([key,label])=>`<span><kbd>${key}</kbd>${label}</span>`).join('')}</div>
          <p class="job-touch">Use the sticks to move and look. Hold the scene to work.</p>
          <h3>Bring down 5 supports</h3>
          <p>You get 3 prep cuts before ignition.</p>
          ${tools.map(([name,,hint],i)=>`<div class="job-tip">${images[i]}<span><b>${name}</b> ${hint}</span></div>`).join('')}
          <p>After ignition, step outside and press <b>E</b> or tap <b>Extract</b>.</p>
        </div>
      </div>
      <div class="job-result">
        <p data-field="reason"></p>
        <div class="job-payoff"><strong data-field="bank"></strong> Banked</div>
        <div class="job-stats">
          <span>Score<b data-field="points"></b></span>
          <span>Best chain<b data-field="best"></b></span>
          <span>Supports<b data-field="lost"></b></span>
          <span>Loot<b data-field="collected"></b></span>
        </div>
        <div class="job-actions">${action('retry',RotateCcw,'Replay','R')}${action('next',ArrowRight,'Next job')}</div>
      </div>
    </dialog>`
  const $=selector=>root.querySelector(selector)
  const fields=Object.fromEntries(Array.from(root.querySelectorAll('[data-field]'),el=>[el.dataset.field,el]))
  const hud=$('.job-hud'),dialog=$('dialog'),pause=$('.job-pause'),result=$('.job-result')
  const belt=[...root.querySelectorAll('[data-tool]')],vitals=$('.job-vitals'),supports=$('.job-supports')
  const clock=$('.job-clock'),prep=$('.job-prep'),exit=$('[data-cmd=exit]'),notice=$('.job-toast')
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
    if(e.detail)button.blur()
    const {cmd,tool}=button.dataset
    if(cmd==='tool')command(cmd,Number(tool))
    else command(cmd)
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
    text('mute',s.muted?'Off':'On')
    text('shake',s.shake?'On':'Off')
    text('quality',['Performance','Balanced','High'][s.quality])
    text('details',`${s.backend}  /  Seed ${s.seed}`)
  }
  function update(s){
    const warning=s.phase==='warning',live=warning||s.phase==='live'
    if(dialog.open&&!pause.hidden)preferences(s)
    text('site',s.site)
    text('goal',s.goal)
    text('score',points.format(s.score))
    text('heat','×'+s.heat.toFixed(1))
    text('chain',s.chain)
    text('supports',`${Math.min(5,s.lost)}/5`)
    meter(supports,Math.min(5,s.lost)*20)
    text('loot',`${s.loot}/${s.lootTotal}`)
    text('prep',`${s.prep}/3`)
    visible(prep,s.phase==='case')
    visible(clock,live)
    if(live){
      const t=Math.max(0,Math.ceil(s.seconds))
      text('time',`${pad(Math.floor(t/60))}:${pad(t%60)}`)
      text('danger',warning?'Collapse':'Deadline')
      clock.classList.toggle('job-urgent',warning||t<=10)
    }
    visible(exit,live&&s.outside)
    text('life',Math.ceil(s.life))
    meter(vitals,Math.ceil(s.life))
    vitals.classList.toggle('job-critical',s.life<=25)
    text('wind',s.wind)
    text('water',Math.ceil(s.water))
    meter(belt[1],s.tool===1?Math.round(s.charge*100):0)
    belt.forEach((button,i)=>{
      const selected=String(i===s.tool)
      if(button.ariaPressed!==selected)button.ariaPressed=selected
    })
  }
  let timer
  function toast(message){
    notice.textContent=message
    notice.classList.add('job-show')
    clearTimeout(timer)
    timer=setTimeout(()=>notice.classList.remove('job-show'),2100)
  }
  function panel(view,s){
    if(!view){
      dialog.close()
      hud.hidden=false
      return
    }
    const paused=view==='pause',escaped=s.phase==='escaped'
    const changed=!dialog.open||pause.hidden===paused
    pause.hidden=!paused
    result.hidden=paused
    hud.hidden=true
    notice.classList.remove('job-show')
    text('location',s.site)
    text('title',paused?'Paused':escaped?'Escaped':'Caught')
    if(paused)preferences(s)
    else{
      text('reason',s.reason)
      text('points',points.format(s.score))
      text('best',s.best)
      text('lost',s.lost)
      text('collected',`${s.loot}/${s.lootTotal}`)
      text('bank',points.format(s.bank))
      $('[data-cmd=next]').hidden=!escaped||s.job>=s.total
    }
    if(changed){
      if(!dialog.open)dialog.showModal()
      dialog.scrollTop=0
      const current=paused?pause:result
      current.querySelector('button').focus({preventScroll:true})
    }
  }
  return {update,toast,panel}
}
