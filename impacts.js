// The fixed scenery stays in the broad phase. Only loose assemblies and
// collapsing panels pay for rigid-body integration and contact resolution.
import {Body,Box,Plane,Vec3,World,SAPBroadphase} from 'cannon-es'

export function impacts(parts,contact){
  const world=new World({gravity:new Vec3(0,-17,0),allowSleep:true})
  world.broadphase=new SAPBroadphase(world)
  world.solver.iterations=5
  Object.assign(world.defaultContactMaterial,{restitution:.24,friction:.52})
  const floor=new Body({shape:new Plane()})
  floor.quaternion.setFromEuler(-Math.PI/2,0,0)
  world.addBody(floor)
  const moving=new Set(),hits=[]
  for(const p of parts){
    if(p.role==='detail')continue
    const half=new Vec3(...['X','Y','Z'].map(a=>Math.max(.065,(p['max'+a]-p['min'+a])*.46)))
    const body=new Body({shape:new Box(half),position:new Vec3(p.x,p.y,p.z),sleepTimeLimit:.4})
    body.part=p
    p.body=body
    world.addBody(body)
    body.addEventListener('collide',e=>{
      if(!p.loose)return
      const v=Math.abs(e.contact.getImpactVelocityAlongNormal())
      if(v>3.1)hits.push([p,e.body.part,v])
    })
  }
  function remove(p){
    if(p.body?.world)world.removeBody(p.body)
    moving.delete(p)
  }
  function launch(p,x,y,z){
    const b=p.body
    if(!b||!b.world)return
    if(!p.loose){
      p.loose=true
      b.type=Body.DYNAMIC
      b.mass=p.role==='roof'?18:p.role==='cell'?2:p.role==='wall'?7:1
      b.updateMassProperties()
      moving.add(p)
    }
    b.wakeUp()
    b.velocity.set(x,y,z)
    b.angularVelocity.set(z*.46,(x-z)*.22,-x*.46)
  }
  function step(dt){
    let active=false
    for(const p of moving)if(p.body.sleepState!==Body.SLEEPING){active=true;break}
    if(!active)return
    world.step(1/60,dt,10)
    for(const p of moving){
      const b=p.body
      for(const a of ['x','y','z']){
        const offset=b.position[a]-p[a],axis=a.toUpperCase()
        p[a]+=offset;p['min'+axis]+=offset;p['max'+axis]+=offset
      }
    }
    for(const args of hits)contact(...args)
    hits.length=0
  }
  return {launch,remove,step,moving}
}
