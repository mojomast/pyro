// The packed DAG describes bearings, not a fixed animation. Intact sections
// distribute weight downwards; detached pieces belong to the contact solver.
export function structure(parts,physics,detach,crack){
  const keyed=new Map(parts.filter(p=>p.key).map(p=>[p.key,p]))
  if(!keyed.size)return null
  const ordered=[],visited=new Set(),visiting=new Set()
  function visit(p){
    if(visited.has(p))return
    if(!p||visiting.has(p))throw Error('Invalid structural load path')
    visiting.add(p)
    p.parents=p.rests?p.rests.split(',').map(k=>keyed.get(k.trim())):[]
    for(const parent of p.parents)visit(parent)
    visiting.delete(p)
    visited.add(p)
    ordered.push(p)
  }
  for(const p of keyed.values())visit(p)
  const intact=p=>!p.dead&&!p.loose
  const swings=p=>p.parents.length>1&&(p.role==='beam'||p.role==='roof')
  // Predict which assemblies lose a bearing before any secondary collisions.
  // The cutter uses this to show the consequences of pulling a selected post.
  function preview(target){
    let count=0
    for(const p of ordered){
      p.highlight=0
      if(!target||!intact(p))continue
      if(p===target)p.highlight=1
      else if(p.parents.some(q=>q.highlight)){
        let left=0
        for(const q of p.parents)if(intact(q)&&!q.highlight)left++
        if(!left||left===1&&swings(p)){
          p.highlight=.58
          count++
        }
      }
    }
    return count
  }
  function weigh(){
    for(const p of ordered)p.load=p.mass
    // The joint still transmits the vertical component of the reaction
    // to the surviving pier. Impulses above the break limit rip it free.
    for(const joint of physics.joints.values()){
      joint.bodyB.part.load+=Math.abs(joint.equationY.multiplier)/-joint.bodyA.world.gravity.y
    }
    for(let i=ordered.length-1;i>=0;i--){
      const p=ordered[i]
      if(!intact(p))continue
      let count=0
      for(const parent of p.parents)if(intact(parent))count++
      for(const parent of p.parents)if(intact(parent))parent.load+=p.load/count
    }
  }
  weigh()
  for(const p of ordered){
    p.rating=p.load*(p.role==='support'?1.62:1.85)
    p.stress=p.load/p.rating
  }
  function step(dt){
    // Traverse base first, so a failed bearing also releases its payload
    // in this tick. A second support may hold a swinging end temporarily.
    for(const p of ordered){
      if(!intact(p)||!p.parents.length)continue
      let count=0,last
      for(const parent of p.parents)if(intact(parent)){last=parent;count++}
      if(!count)detach(p)
      else if(count===1&&swings(p)){
        detach(p)
        physics.pin(p,last)
      }
    }
    weigh()
    for(const p of ordered){
      if(!intact(p))continue
      const capacity=p.rating*(1-.5*p.consumed)*(1-.48*p.heat)
      p.stress=p.load/capacity
      if(p.stress>1)crack(p,dt*Math.min(1.3,(p.stress-1)*.67),p.cut>=1?'cutter':'gravity')
    }
  }
  return {step,preview}
}
