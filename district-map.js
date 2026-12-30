import * as T from 'three/webgpu'

const $=id=>document.getElementById(id)
export const sites=[
  {name:'Freight depot',style:'warehouse',goal:'Wreck the offset printing press',x:0,z:-17},
  {name:'Motor works',style:'garage',goal:'Destroy both test engines',x:-30,z:-17},
  {name:'Administration',style:'office',goal:'Take out the archive servers',x:30,z:-17},
  {name:'Central market',style:'market',goal:'Break the drink chillers',x:30,z:17},
  {name:'South storage',style:'storage',goal:'Burn all eight cargo lots',x:0,z:17},
  {name:'Service bay',style:'service',goal:'Scrap both empty red tanks outside',x:-30,z:17,roles:['cell']},
].map(s=>({...s,yaw:s.z>0?Math.PI:0}))

// Swept, axis-separated movement lets the player slide through openings even
// at low frame rates. Dead assemblies stop blocking movement immediately.
export function collision(parts,scenery){
  const obstacles=[...scenery,...parts.filter(p=>p.role!=='detail'&&p.minY<1.82&&p.maxY>.17&&
    !(p.extra&&['sand','fuel'].includes(p.role)))]
  const radius=.32
  return {move(pos,dx,dz){
    let x=T.MathUtils.clamp(pos.x+dx,-50,50),z=T.MathUtils.clamp(pos.z+dz,-40,40)
    for(const p of obstacles){
      if(p.dead||p.loose||pos.z<=p.minZ-radius||pos.z>=p.maxZ+radius)continue
      if(pos.x<=p.minX-radius)x=Math.min(x,p.minX-radius)
      if(pos.x>=p.maxX+radius)x=Math.max(x,p.maxX+radius)
    }
    for(const p of obstacles){
      if(p.dead||p.loose||x<=p.minX-radius||x>=p.maxX+radius)continue
      if(pos.z<=p.minZ-radius)z=Math.min(z,p.minZ-radius)
      if(pos.z>=p.maxZ+radius)z=Math.max(z,p.maxZ+radius)
    }
    pos.x=x;pos.z=z
  }}
}

export function districtMap(game,camera,parts,sim){
  const c=$('radar').querySelector('canvas').getContext('2d'),marker=$('waypoint')
  const goals=sites.map((s,i)=>parts.filter(p=>p.site===i&&(s.roles||['objective']).includes(p.role)))
  const supports=sites.map((s,i)=>parts.filter(p=>p.site===i&&p.role==='support'))
  const screen=new T.Vector3(),forward=new T.Vector3()
  let selected=0,pinned=false,lastDraw=-1,waypoint
  const distance=p=>Math.hypot(p.x-camera.position.x,p.z-camera.position.z)
  function snapshot(){
    let done=0
    const rows=sites.map((s,i)=>{
      const state=sim.progress(i)
      const goal=goals[i].length
      const count=Math.min(goal,goals[i].filter(p=>p.dead).length)
      const primary=count===goal
      const collapsed=state.collapsed||state.destroyed===state.total
      done+=Number(primary)+Number(collapsed)
      return {...s,...state,collapsed,primary,goal:s.goal,count,required:goal,distance:Math.round(distance(s))}
    })
    return {sites:rows,done,selected}
  }
  function track(index){
    selected=index;pinned=true;lastDraw=-1
  }
  function reward(ui,sound){
    const data=snapshot()
    let xp=0,embers=0,shards=0,label=''
    for(const [i,s] of data.sites.entries())for(const demolition of [false,true]){
      if(demolition?!s.collapsed:!s.primary)continue
      const amount=game.districtReward(i,demolition)
      if(!amount)continue
      xp+=amount.xp;embers+=amount.embers;shards+=amount.shards
      label=`${s.name} · ${demolition?'Building down':'Objective complete'}`
      if(i===selected&&s.primary&&s.collapsed)pinned=false
    }
    if(!xp)return
    if(data.done===12)label='District cleared'
    sound.cue('success')
    ui.refresh()
    ui.toast(`${label} · +${xp} XP · +${embers} embers${shards?' · +'+shards+' shards':''}`)
  }
  function radar(rows){
    c.clearRect(0,0,360,280)
    c.save();c.translate(180,140);c.scale(3.3,3.3)
    c.strokeStyle='#46505b';c.lineWidth=3
    for(const z of [-31,0,31]){c.beginPath();c.moveTo(-45,z);c.lineTo(45,z);c.stroke()}
    for(const x of [-45,-15,15,45]){c.beginPath();c.moveTo(x,-31);c.lineTo(x,31);c.stroke()}
    c.textAlign='center';c.font='bold 8px sans-serif'
    for(const [i,s] of rows.entries()){
      c.fillStyle=s.collapsed?'#204039':s.burning?'#a43d12':selected===i?'#81421e':'#2c3641'
      c.strokeStyle=selected===i?'#ff933e':s.collapsed?'#78dbac':'#8394a3'
      c.lineWidth=selected===i?1.25:.6
      c.fillRect(s.x-8,s.z-6,16,12);c.strokeRect(s.x-8,s.z-6,16,12)
      c.fillStyle='#fff';c.fillText(s.collapsed&&s.primary?'✓':String(i+1),s.x,s.z+2.8)
    }
    c.translate(camera.position.x,camera.position.z)
    c.rotate(Math.atan2(forward.x,-forward.z))
    c.fillStyle='#7decff';c.strokeStyle='#0a1725';c.lineWidth=.6
    c.beginPath();c.moveTo(0,-4);c.lineTo(3,3);c.lineTo(0,2);c.lineTo(-3,3);c.closePath();c.fill();c.stroke()
    c.restore()
  }
  function hud(){
    const data=snapshot(),rows=data.sites
    const nearest=rows.map((s,i)=>({ ...s,i })).filter(s=>!s.primary||!s.collapsed).sort((a,b)=>a.distance-b.distance)[0]
    if(!pinned&&nearest&&(rows[selected].primary&&rows[selected].collapsed||nearest.distance+2<rows[selected].distance))
      selected=nearest.i
    const s=rows[selected]
    const remaining=(s.primary?supports:goals)[selected].filter(p=>!p.dead&&!p.falling).sort((a,b)=>distance(a)-distance(b))
    waypoint=remaining[0]
    camera.getWorldDirection(forward)
    if(lastDraw<0||game.elapsed-lastDraw>.07){
      lastDraw=game.elapsed
      $('number').textContent=`District · ${data.done} / 12`
      $('mission').textContent=data.done===12?'District cleared':s.name
      $('objective').textContent=data.done===12?'Open the map to rebuild and play again.':
        !s.primary?`${s.goal} · ${s.count}/${s.required}`:s.collapsed?'Site cleared. Choose a new waypoint.':'Bring down the building. Target the supports.'
      $('challenge').hidden=data.done===12
      $('challenge').dataset.state=s.collapsed?'won':'open'
      $('bonus-title').textContent=s.collapsed?'Building down':'Demolition'
      $('bonus-progress').textContent=s.collapsed?'✓':`${s.destroyed} / ${s.total}`
      $('bonus-description').textContent=s.collapsed?'':`${supports[selected].filter(p=>!p.dead).length} supports left · ${s.burning} burning`
      radar(rows)
    }
    game.progress=s.destroyed/s.total
    marker.hidden=!remaining.length
    if(marker.hidden)return
    const d=distance(waypoint)
    screen.copy(waypoint.center).project(camera)
    const behind=screen.z>1
    const limit=Math.min(.78,1-128/innerWidth)
    const x=behind?(screen.x>0?-limit:limit):T.MathUtils.clamp(screen.x,-limit,limit)
    marker.style.left=`${(x+1)*50}%`
    const above=Math.max(7,62*100/innerHeight)
    marker.style.top=`${behind?48:T.MathUtils.clamp((1-screen.y)*50-above,18,73)}%`
    marker.textContent=`${behind?(x<0?'◀ ':'▶ '):''}${s.primary?'Support':'Target'} · ${Math.ceil(d)} m`
  }
  return {snapshot,track,hud,reward,isGoal:p=>goals[p.site].includes(p),get waypoint(){return waypoint}}
}
