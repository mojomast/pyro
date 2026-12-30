import './sandbox.css'
import {
  Activity, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Box, Boxes, ChevronDown,
  ChevronRight, CircleHelp, CloudRain, Droplets, Eraser, Flame, FolderOpen, Layers,
  Map as MapIcon, Menu, Orbit, PanelLeftClose, Pause, Play, Redo2, RotateCcw, Save, Scan,
  ScanSearch, Trash2, Undo2, Warehouse, Wind, X, Volume2
} from 'lucide'

const tools=[
  ['place',Box,'Place','Drag to paint'],
  ['heat',Flame,'Torch','Drag to heat'],
  ['water',Droplets,'Water','Drag to cool'],
  ['erase',Eraser,'Erase','Drag to erase'],
  ['inspect',ScanSearch,'Inspect','Heat map · blue to yellow'],
  ['orbit',Orbit,'Orbit','Drag to orbit']
]
const winds=[['calm',Wind],['north',ArrowUp],['east',ArrowRight],['south',ArrowDown],['west',ArrowLeft]]
const meters=[['heat','Heat'],['wet','Wet'],['consumed','Used']]
const pad=n=>String(n).padStart(2,'0')
const hex=n=>'#'+n.toString(16).padStart(6,'0')
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const cube=color=>`<i class="sb-cube" style="--sample:${hex(color)}" aria-hidden="true"></i>`
function icon(paths){
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths.map(([tag,attrs])=>`<${tag} ${Object.entries(attrs).map(([k,v])=>`${k}="${v}"`).join(' ')}/>`).join('')}</svg>`
}
const label=text=>`aria-label="${escape(text)}" title="${escape(text)}"`
const command=(key,svg,name,title=name)=>`<button data-cmd="${key}" ${label(title)}>${icon(svg)}${name}</button>`
const toggle=(key,title)=>`data-pop="${key}" aria-controls="sb-${key}" aria-expanded="false" ${label(title)}`
const popup=(key,name,body)=>`
  <section id="sb-${key}" class="sb-card sb-pop" aria-label="${name}" hidden>
    <div class="sb-heading">${name}<button data-close ${label('Close')}>${icon(X)}</button></div>
    ${body}
  </section>`

export function sandboxUI(materials,presets,actions){
  const root=document.createElement('div')
  root.id='sandbox-ui'
  const groups=new Map()
  for(const [id,m] of Object.entries(materials)){
    if(m.hidden)continue
    if(!groups.has(m.group))groups.set(m.group,[])
    groups.get(m.group).push(`<button data-cmd="select" data-value="${escape(id)}" title="${escape(m.description)}">${cube(m.color)}<span>${escape(m.name)}</span></button>`)
  }
  root.innerHTML=`
    <div class="sb-top">
      <div class="sb-logo"><span>Sandbox</span></div>
      <div class="sb-card sb-clock">
        <button data-cmd="pause" ${label('Pause (Space)')}>${icon(Pause)}${icon(Play)}<span>00:00</span></button>
        <button ${toggle('conditions','Simulation speed and weather')}><b>1×</b>${icon(Wind)}<span>Calm</span>${icon(CloudRain)}${icon(ChevronDown)}</button>
      </div>
      <button class="sb-card" ${toggle('presets','Presets')}>${icon(Layers)}<span>Presets</span></button>
      <button class="sb-card" ${toggle('menu','Sandbox menu')}>${icon(Menu)}</button>
    </div>
    <button class="sb-card sb-picker" ${toggle('library','Materials')}>${cube(0)}<span><small>Materials</small><b></b></span>${icon(ChevronDown)}</button>
    <section class="sb-card" id="sb-library" aria-label="Materials" hidden>
      <div class="sb-heading">${icon(Boxes)} Materials<button data-close ${label('Collapse materials')}>${icon(PanelLeftClose)}</button></div>
      <div class="sb-list">${[...groups].map(([name,items])=>`<div class="sb-category">${escape(name)}</div>${items.join('')}`).join('')}</div>
      <div class="sb-detail"><b></b><div></div></div>
    </section>
    <div class="sb-readout">
      <button ${toggle('events','Activity log')}>${icon(Box)}<span>0</span><small>cells</small>${icon(Flame)}<span>0</span><small>burning</small>${icon(Activity)}</button>
      <div class="sb-latest"></div>
      <div class="sb-probe" hidden>
        <div>${cube(0)}<strong></strong><b></b></div>
        <p></p>
        <div class="sb-meters">${meters.map(([key,title])=>`<span data-meter="${key}">${title} <b></b></span>`).join('')}</div>
      </div>
    </div>
    <div class="sb-dock">
      <div class="sb-hint"><b></b><span class="pc">Right-drag to orbit · Wheel to zoom</span><span class="touch">Orbit to rotate · Pinch to zoom</span></div>
      <div class="sb-tools" role="group" aria-label="Tools">
        ${tools.map(([mode,svg,name],i)=>`<button class="sb-card" data-cmd="mode" data-value="${mode}" ${label(name)}>${i<5?`<kbd>${i+1}</kbd>`:''}${icon(svg)}${name}</button>`).join('')}
      </div>
      <div class="sb-card sb-brush" role="group" aria-label="Brush size">
        <span>Brush</span>${['Small','Medium','Large'].map((name,i)=>`<button data-cmd="radius" data-value="${i}" ${label(name+' brush')}><i></i></button>`).join('')}
      </div>
      <div class="sb-card sb-history">
        ${command('undo',Undo2,'','Undo (Z)')}${command('redo',Redo2,'','Redo (Y)')}${command('view',Scan,'','Reset camera')}
      </div>
    </div>
    ${popup('conditions','Simulation',`
      <div class="sb-category">Speed</div>
      <div class="sb-options">${[0,.25,1,2].map(n=>`<button data-cmd="speed" data-value="${n}">${n?n+'×':'Pause'}</button>`).join('')}</div>
      <div class="sb-category">Wind</div>
      <div class="sb-options">${winds.map(([dir,svg])=>`<button data-cmd="wind" data-value="${dir}">${icon(svg)}${dir}</button>`).join('')}</div>
      <button data-cmd="rain">${icon(CloudRain)} Rain <b></b></button>`)}
    ${popup('events','Activity log',`<p></p><ol>${Array.from({length:4},()=>'<li></li>').join('')}</ol>`)}
    ${popup('presets','Presets',`
      <p>Choose a scene to replace the board.</p>
      ${presets.map((p,i)=>`<button data-cmd="preset" data-value="${i}"><b>${pad(i+1)}</b><span>${escape(p.name)}<small>${escape(p.description)}</small></span>${icon(ChevronRight)}</button>`).join('')}`)}
    ${popup('menu','Sandbox',`
      <button ${toggle('help','Controls')}>${icon(CircleHelp)} Controls ${icon(ChevronRight)}</button>
      <button data-cmd="mute">${icon(Volume2)} Sound <b></b></button>
      <div class="sb-category">Experiment</div>
      <div class="sb-pair">${command('save',Save,'Save')}${command('load',FolderOpen,'Load')}</div>
      ${command('reset',RotateCcw,'Reset to before heating')}
      <button ${toggle('clear','Clear board')}>${icon(Trash2)} Clear board</button>
      <div class="sb-category">Leave sandbox</div>
      <div class="sb-pair">${command('district',Flame,'Ironworks')}${command('heavy',Boxes,'Heavy Works')}</div>
      <div class="sb-pair">${command('foundry',Warehouse,'Foundry')}${command('roam',MapIcon,'Free roam')}</div>`)}
    ${popup('clear','Clear board?',`
      <p>This removes every material from the board.</p>
      <div class="sb-pair"><button data-close>Cancel</button>${command('clear',Trash2,'Clear')}</div>`)}
    ${popup('help','Controls',`
      <p>Choose a material, then drag to paint. Try the torch and water on the same patch. Use Inspect to track changes.</p>
      <p>Tap a stack to add a layer. Use Inspect to see heat, from blue (cool) to yellow (hot). The orange arrow shows wind direction.</p>
      <p>Right-drag or use Orbit to rotate. Scroll or pinch to zoom. Shift-drag or slide two fingers to pan.</p>
      <div class="sb-category">Keyboard</div>
      ${[...tools.slice(0,5).map(([, ,name],i)=>[i+1,name]),['Space','Pause / resume'],['Z / Y','Undo / redo']].map(([key,text])=>`<div class="sb-binding">${text}<kbd>${key}</kbd></div>`).join('')}`)}
    <div class="sb-toast" role="status"></div>`
  const $=selector=>root.querySelector(selector)
  const all=selector=>[...root.querySelectorAll(selector)]
  const logo=document.querySelector('#hud .brand')
  if(logo)$('.sb-logo').prepend(logo.cloneNode(true))
  document.body.append(root)

  const library=$('#sb-library'),picker=$('.sb-picker'),compact=matchMedia('(max-width:1059px), (max-height:619px)')
  let folded=false,open='',selected,preview,playing=1,paused=false,rain=false,timer
  function show(key='',focus=false){
    const was=open
    open=key==='library'&&!compact.matches?'':key
    for(const panel of all('.sb-pop'))panel.hidden=panel.id!=='sb-'+open
    library.hidden=compact.matches?open!=='library':folded
    picker.hidden=!library.hidden
    for(const btn of all('[data-pop]'))btn.ariaExpanded=String(!$('#sb-'+btn.dataset.pop).hidden)
    if(focus){
      if(key)$('#sb-'+key).querySelector('button').focus({preventScroll:true})
      else $(`[data-pop="${['help','clear'].includes(was)?'menu':was||'library'}"]`)?.focus({preventScroll:true})
    }
  }
  compact.addEventListener('change',()=>show())
  show()
  document.addEventListener('pointerdown',e=>{
    if(open&&!root.contains(e.target))show()
  })
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&open)show('',root.contains(document.activeElement))
  })
  root.addEventListener('click',e=>{
    const btn=e.target.closest('button')
    if(!btn)return
    const {cmd,value,pop}=btn.dataset,keyboard=e.detail===0
    if(!keyboard)btn.blur()
    if(btn.closest('#sb-library')&&btn.hasAttribute('data-close'))folded=!compact.matches
    if(pop==='library')folded=false
    if(pop||!cmd){
      show(open===pop?'':pop,keyboard)
      return
    }
    if(open&&!btn.closest('#sb-conditions'))show('',keyboard&&!!btn.closest('.sb-pop,#sb-library'))
    if(cmd==='pause')actions.do('speed',paused?playing:0)
    else if(cmd==='rain')actions.do('rain',!rain)
    else actions.do(cmd,['speed','radius','preset'].includes(cmd)?Number(value):value)
  })

  const text=(el,value)=>{if(el.textContent!==String(value))el.textContent=value}
  function describe(id){
    preview=id
    const m=materials[id??selected]
    if(!m)return
    text($('.sb-detail b'),m.name)
    text($('.sb-detail div'),m.description)
  }
  for(const btn of all('[data-cmd=select]')){
    btn.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')describe(btn.dataset.value)})
    btn.addEventListener('pointerleave',()=>describe())
    btn.addEventListener('focus',()=>describe(btn.dataset.value))
    btn.addEventListener('blur',()=>describe())
  }
  const choices=all('[data-value]:not([data-cmd=preset])')
  const clock=$('[data-cmd=pause]'),conditions=$('[data-pop=conditions]'),stats=all('[data-pop=events] span')
  const probe=$('.sb-probe'),latest=$('.sb-latest'),entries=all('#sb-events li')
  function update(s){
    if(s.selected!==selected){
      selected=s.selected
      const m=materials[selected]
      text($('.sb-picker b'),m.name)
      $('.sb-picker i').style.setProperty('--sample',hex(m.color))
      picker.title=`Materials · ${m.name}: ${m.description}`
      picker.ariaLabel=`Materials: ${m.name}`
      describe(preview)
    }
    for(const btn of choices){
      const {cmd,value}=btn.dataset
      const pressed=String(value===String(cmd==='select'?selected:s[cmd]))
      if(btn.ariaPressed!==pressed)btn.ariaPressed=pressed
    }
    const tool=tools.find(([mode])=>mode===s.mode)
    text($('.sb-hint b'),s.mode==='place'?`${tool[3]} · ${materials[selected].name}`:tool[3])
    const seconds=Math.floor(s.time),elapsed=`${pad(Math.floor(seconds/60))}:${pad(seconds%60)}`
    text(clock.querySelector('span'),elapsed)
    text($('#sb-events p'),`${elapsed} · ${s.total} cells · ${s.burning} burning`)
    if(s.speed)playing=s.speed
    if(paused!==(s.speed===0)){
      paused=!s.speed
      clock.classList.toggle('sb-paused',paused)
      clock.title=clock.ariaLabel=paused?'Resume (Space)':'Pause (Space)'
    }
    text(conditions.querySelector('b'),s.speed+'×')
    text($('[data-cmd=mute] b'),s.muted?'Off':'On')
    text(conditions.querySelector('span'),s.wind)
    if(rain!==s.rain){
      rain=s.rain
      conditions.classList.toggle('sb-rain',rain)
    }
    const rainButton=$('[data-cmd=rain]')
    if(rainButton.ariaPressed!==String(rain))rainButton.ariaPressed=String(rain)
    text(rainButton.querySelector('b'),rain?'On':'Off')
    for(const [cmd,enabled] of [['undo',s.canUndo],['redo',s.canRedo],['load',s.hasSave]]){
      const btn=$(`[data-cmd="${cmd}"]`)
      if(btn.disabled===!!enabled)btn.disabled=!enabled
    }
    text(stats[0],s.total)
    text(stats[1],s.burning)
    text(latest,s.events[0]||'')
    entries.forEach((el,i)=>text(el,s.events[i]??(i?'':'No changes yet.')))
    const cell=s.hover
    if(probe.hidden===!!cell)probe.hidden=!cell
    if(cell){
      const m=materials[cell.kind]
      text($('.sb-probe strong'),m?.name??cell.kind)
      $('.sb-probe i').style.setProperty('--sample',hex(m?.color??0x888888))
      text($('.sb-probe b'),[cell.burning&&'Burning',cell.smolder&&'Smoldering',cell.steam&&'Steam',cell.molten&&'Molten'].filter(Boolean).join(' · '))
      text($('.sb-probe p'),s.mode==='inspect'?m?.description??'':'')
      for(const [key] of meters){
        const el=$(`[data-meter="${key}"]`),percent=Math.round(cell[key]*100)+'%'
        if(el.firstElementChild.textContent===percent)continue
        el.firstElementChild.textContent=percent
        el.style.setProperty('--level',percent)
      }
    }
  }
  function toast(message){
    const el=$('.sb-toast')
    el.textContent=message
    el.classList.add('sb-show')
    clearTimeout(timer)
    timer=setTimeout(()=>el.classList.remove('sb-show'),2200)
  }
  return {update,toast}
}
