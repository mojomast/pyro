// The fixed scenery stays in the broad phase. Only loose assemblies and
// collapsing panels pay for rigid-body integration and contact resolution.
import {Body,Box,Plane,Vec3,World,SAPBroadphase,PointToPointConstraint} from 'cannon-es'

const fixed=1/60,local=new Vec3(),worldEye=new Vec3()
export const gravity=17
// Share the exact post-release velocity with the dotted sight. Include
// momentum from swinging the load sideways just before release.
export function castVelocity(b,direction,charge){
  const dv=(6+15*charge)/Math.sqrt(b.mass)
  const v=new Vec3(direction.x,direction.y+.13,direction.z)
  v.normalize()
  v.scale(dv,v)
  v.vadd(b.velocity,v)
  const speed=v.length()
  if(speed>23)v.scale(23/speed,v)
  return v
}
export function nearRubble(body,eye){
  // Evaluate the eye in the rotated panel's frame. A tipped roof should
  // not crush someone standing clear of its actual footprint.
  body.pointToLocalFrame(worldEye.copy(eye),local)
  const half=body.shapes[0].halfExtents
  return Math.abs(local.x)<half.x+.35&&Math.abs(local.y)<half.y+.45&&Math.abs(local.z)<half.z+.35
}
export function impacts(parts,contact){
  const world=new World({gravity:new Vec3(0,-gravity,0),allowSleep:true})
  world.broadphase=new SAPBroadphase(world)
  world.solver.iterations=5
  Object.assign(world.defaultContactMaterial,{restitution:.24,friction:.52})
  const floor=new Body({shape:new Plane()})
  floor.quaternion.setFromEuler(-Math.PI/2,0,0)
  world.addBody(floor)
  const moving=new Set(),hits=[]
  const joints=new Map(),force=new Vec3(),anchor=new Vec3()
  let tether=null
  let remainder=0
  for(const p of parts){
    if(p.role==='detail')continue
    const half=new Vec3(...['X','Y','Z'].map(a=>Math.max(.065,(p['max'+a]-p['min'+a])*.46)))
    const body=new Body({shape:new Box(half),position:new Vec3(p.x,p.y,p.z),sleepTimeLimit:.4})
    body.part=p
    p.body=body
    world.addBody(body)
    body.addEventListener('collide',e=>{
      if(!p.loose)return
      // Cannon recycles contact equations. Snapshot the point on this body
      // and the outward-facing reaction normal before the next substep.
      const c=e.contact,v=Math.abs(c.getImpactVelocityAlongNormal())
      if(v<=3.1)return
      const first=c.bi===body,r=first?c.ri:c.rj,sign=first?-1:1
      const mass=1/(body.invMass+e.body.invMass)
      hits.push([p,e.body.part,v,{
        x:body.position.x+r.x,y:body.position.y+r.y,z:body.position.z+r.z,
        nx:c.ni.x*sign,ny:c.ni.y*sign,nz:c.ni.z*sign,energy:.5*mass*v*v
      }])
    })
  }
  function remove(p){
    if(p===tether)tether=null
    for(const [piece,joint] of joints)if(piece===p||joint.bodyB===p.body)unpin(piece)
    if(p.body?.world)world.removeBody(p.body)
    moving.delete(p)
  }
  function launch(p,x,y,z,strike){
    const b=p.body
    if(!b||!b.world)return
    if(!p.loose){
      p.loose=true
      b.type=Body.DYNAMIC
      b.mass=p.mass||(p.role==='roof'?18:p.role==='cell'?2:p.role==='wall'?7:1)
      b.updateMassProperties()
      moving.add(p)
    }
    b.wakeUp()
    if(strike){
      // A glancing blow imparts spin about the centre of mass. Limit the
      // moment arm so a small crate doesn't pinwheel across the entire bay.
      const r=new Vec3(strike.x-p.x,strike.y-p.y,strike.z-p.z)
      r.scale(Math.min(.42,.22/Math.max(.001,r.length())),r)
      b.velocity.setZero()
      b.angularVelocity.scale(.25,b.angularVelocity)
      b.applyImpulse(new Vec3(x*b.mass,y*b.mass,z*b.mass),r)
      const spin=b.angularVelocity.length()
      if(spin>12)b.angularVelocity.scale(12/spin,b.angularVelocity)
    }else{
      b.velocity.set(x,y,z)
      b.angularVelocity.set(z*.46,(x-z)*.22,-x*.46)
    }
  }
  // A one-ended girder can rotate about its remaining bearing. Use the
  // closest point on its box so a long beam has a real moment arm.
  function pin(p,parent){
    const half=p.body.shapes[0].halfExtents
    const pivot=new Vec3()
    for(const a of ['x','y','z'])pivot[a]=Math.max(-half[a],Math.min(half[a],parent[a]-p[a]))
    const joint=new PointToPointConstraint(p.body,pivot,parent.body,
      p.body.position.vadd(pivot).vsub(parent.body.position))
    joint.collideConnected=false
    joints.set(p,joint)
    world.addConstraint(joint)
  }
  function unpin(p){
    const joint=joints.get(p)
    if(!joint)return
    world.removeConstraint(joint)
    joints.delete(p)
    p.body.wakeUp()
  }
  function pull(p,target){
    tether=p
    if(p){
      p.body.wakeUp()
      anchor.copy(target)
      if(p.role==='support'&&!p.yanked){
        p.yanked=true
        anchor.vsub(p.body.position,force)
        force.y=0
        force.scale(p.body.mass*Math.min(5,8/Math.max(.01,force.length())),force)
        p.body.applyImpulse(force)
      }
    }
  }
  function cast(p,direction,charge){
    tether=null
    const b=p.body
    // Finite impulse: a train car is harder to throw than a packing crate.
    const delta=castVelocity(b,direction,charge).vsub(b.velocity)
    b.wakeUp()
    b.applyImpulse(delta.scale(b.mass))
  }
  function constraints(){
    for(const [piece,joint] of joints){
      const load=Math.hypot(...joint.equations.map(eq=>eq.multiplier))
      const b=piece.body
      if(joint.bodyB.part.loose||load>b.mass*62||Math.abs(b.quaternion.w)<.82)unpin(piece)
    }
    if(!tether)return
    const b=tether.body
    // Critically damped spring to a point in front of the player. Gravity
    // compensation and a force limit keep heavy pieces close to the ground.
    anchor.vsub(b.position,force)
    force.scale(90*b.mass,force)
    force.addScaledVector(-17*b.mass,b.velocity,force)
    force.y+=gravity*b.mass
    const limit=Math.min(95*b.mass,tether.role==='support'?850:325)
    if(force.length()>limit)force.scale(limit/force.length(),force)
    b.applyForce(force)
    b.angularVelocity.scale(.92,b.angularVelocity)
  }
  function step(dt){
    let active=false
    for(const p of moving)if(p.body.sleepState!==Body.SLEEPING){active=true;break}
    if(!active)return
    // World.step(h, elapsed) abandons remaining substeps on a slow frame.
    // The job already bounds dt to 50 ms. Carry fractions across frames
    // and advance by at most three fixed ticks, independent of wall time.
    remainder+=dt
    while(remainder+1e-10>=fixed){
      if(tether||joints.size)constraints()
      world.step(fixed)
      remainder-=fixed
    }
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
  function interpolate(){
    const alpha=Math.max(0,remainder/fixed)
    for(const p of moving){
      const b=p.body
      if(b.sleepState===Body.SLEEPING){
        b.interpolatedPosition.copy(b.position)
        b.interpolatedQuaternion.copy(b.quaternion)
        continue
      }
      b.previousPosition.lerp(b.position,alpha,b.interpolatedPosition)
      b.previousQuaternion.slerp(b.quaternion,alpha,b.interpolatedQuaternion)
    }
  }
  return {launch,remove,step,moving,interpolate,pin,unpin,pull,cast,joints}
}
