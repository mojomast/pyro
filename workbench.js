import * as T from 'three/webgpu'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {canvas,mapOf,weather,seeded} from './surfaces.js'
import timber from './timber.webp'
import patina from './patina.webp'
import {lighting} from './models.js'
import {createEffects} from './effects.js'

// A shallow, ruled steel tray. Its playable surface is exactly y=0.
export async function workbench(scene){
  const loader=new T.TextureLoader()
  const [wood,steel]=await Promise.all([loader.loadAsync(timber),loader.loadAsync(patina),
    lighting(scene).catch(()=>{})])
  for(const map of [wood,steel]){
    map.colorSpace=T.SRGBColorSpace
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=4
  }
  wood.repeat.set(4,4)
  const box=(x,y,z,w,h,d,material,r=.05)=>{
    const obj=new T.Mesh(new RoundedBoxGeometry(w,h,d,1,r),material)
    obj.position.set(x,y,z)
    obj.castShadow=obj.receiveShadow=true
    scene.add(obj)
    return obj
  }
  const finish=(color,metalness=.25,roughness=.56,map=null)=>new T.MeshStandardMaterial({color,metalness,roughness,map})
  const rail=finish(0x636e77,.64,.42),rubber=finish(0x15191d,.13,.82)
  const orange=finish(0xf27528,.41,.39),nickel=finish(0xc2b8a4,.78,.31)
  box(0,-1,0,110,.56,110,finish(0x635042,.04,.77,wood))
  box(0,-.47,0,22.6,.46,16.6,rubber,.13)
  box(0,-.27,0,22.45,.5,16.45,rail,.11)
  const ctx=canvas(21*80,15*80),rng=seeded(81)
  ctx.fillStyle='#11171d'
  ctx.fillRect(0,0,1680,1200)
  for(let z=0;z<15;z++)for(let x=0;x<21;x++){
    const a=x*80,b=z*80
    ctx.fillStyle=`hsl(208 11% ${23+rng()*4}%)`
    ctx.fillRect(a+1,b+1,78,78)
    ctx.fillStyle='#ffffff35'
    ctx.fillRect(a+1,b+1,78,1)
    ctx.fillRect(a+1,b+1,1,78)
    if(x%5===0&&z%5===2){
      ctx.fillStyle='#c7d5d980'
      ctx.fillRect(a+32,b+39,16,2);ctx.fillRect(a+39,b+32,2,16)
    }
  }
  ctx.globalAlpha=.22
  ctx.drawImage(steel.image,0,0,1680,1200)
  ctx.globalAlpha=1
  weather(ctx,.56)
  const top=new T.Mesh(new T.PlaneGeometry(21,15),finish(0xffffff,.38,.66,mapOf(ctx)))
  top.rotation.x=-Math.PI/2
  top.receiveShadow=true
  scene.add(top)
  for(const sign of [-1,1]){
    box(0,.052,sign*7.82,22.32,.21,.6,rail)
    box(sign*10.83,.052,0,.61,.21,15,rail)
    box(0,.161,sign*7.6,20.9,.017,.055,orange)
    box(sign*10.6,.161,0,.055,.017,14.88,orange)
    for(const end of [-1,1]){
      box(end*10.81,.151,sign*7.81,.76,.15,.76,orange,.07)
      const screw=new T.Mesh(new T.CylinderGeometry(.145,.16,.068,6),nickel)
      screw.position.set(end*10.81,.24,sign*7.81)
      scene.add(screw)
    }
  }
  const ruler=new T.InstancedMesh(new T.BoxGeometry(),nickel,72)
  let n=0
  const transform=new T.Object3D()
  for(const s of [-1,1])for(const vertical of [true,false]){
    const limit=vertical?7:10
    for(let j=-limit;j<=limit;j++){
      const length=j%5===0?.26:.13
      transform.scale.set(vertical?length:.032,.02,vertical?.032:length)
      transform.position.set(vertical?s*10.83:j,.16,vertical?j:s*7.83)
      transform.updateMatrix()
      ruler.setMatrixAt(n++,transform.matrix)
    }
  }
  scene.add(ruler)
  scene.background=new T.Color(0x111419)
  scene.fog=new T.FogExp2(0x10131a,.011)
  const sun=new T.DirectionalLight(0xffe1ba,3.35)
  sun.position.set(-9,18,7)
  sun.castShadow=true
  sun.shadow.mapSize.setScalar(2048)
  Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:1,far:44})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias=-.00022;sun.shadow.normalBias=.016
  const rim=new T.DirectionalLight(0xc1dcff,1.42)
  rim.position.set(5,4,-8)
  const lamps=Array.from({length:4},()=>new T.PointLight(0xff7c24,0,7))
  scene.add(sun,rim,new T.HemisphereLight(0xe6efff,0x8a7166,1.32),...lamps)

  const fxGroup=new T.Group(),pos=new T.Vector3()
  scene.add(fxGroup)
  const fx=createEffects(fxGroup)
  const arrow=new T.ArrowHelper(new T.Vector3(1,0,0),new T.Vector3(),2.1,0xffb34a,.66,.46)
  arrow.line.material.depthTest=arrow.cone.material.depthTest=false
  arrow.line.renderOrder=arrow.cone.renderOrder=8
  scene.add(arrow)
  function shatter(c){
    fx.burst(pos.set(c.x-10,c.y+.45,c.z-7),'glass',0xbdecff,.72)
    fx.vapor(pos,.24,1,true)
  }
  const rain=new T.BufferGeometry(),drops=new T.BufferAttribute(new Float32Array(420*6),3)
  rain.setAttribute('position',drops)
  const shower=new T.LineSegments(rain,new T.LineBasicMaterial({color:0xc4e2ff,transparent:true,opacity:.53,depthWrite:false}))
  shower.frustumCulled=false
  scene.add(shower)
  const cursor=new T.Group(),edges=new T.EdgesGeometry(new T.BoxGeometry(1.01,1.01,1.01))
  const outline=new T.LineBasicMaterial({color:0xffbe7d,transparent:true,opacity:.95,depthTest:false})
  const ghost=new T.MeshBasicMaterial({transparent:true,opacity:.22,depthWrite:false})
  const volume=new T.Mesh(new T.BoxGeometry(.98,.98,.98),ghost)
  const lines=new T.LineSegments(edges,outline)
  lines.renderOrder=9
  cursor.add(volume,lines)
  scene.add(cursor)
  function highlight(at,radius,color){
    cursor.visible=!!at
    if(!at)return
    cursor.position.set(at.x-10,at.y+.5,at.z-7)
    cursor.scale.set(1+radius*2,1,1+radius*2)
    ghost.color.set(color)
    outline.color.set(color).lerp(new T.Color(0xffffff),.38)
  }
  function update(cells,time,dt,wind,raining,torch,inspect){
    fxGroup.visible=!inspect
    arrow.visible=!!(wind.x||wind.z)
    if(arrow.visible){
      arrow.position.set(-wind.x*10,.4,-wind.z*7)
      arrow.setDirection(pos.set(wind.x,0,wind.z))
    }
    shower.visible=raining
    if(raining)for(let i=0;i<drops.count;i+=2){
      const y=8-((i*.914+time*9)%8)
      const x=(i*13.241)%21-10.5-wind.x*y*.15,z=(i*5.615)%15-7.5-wind.z*y*.15
      drops.setXYZ(i,x,y,z);drops.setXYZ(i+1,x+.04*wind.x,y-.26,z+.04*wind.z)
    }
    drops.needsUpdate=raining
    sun.intensity=raining?1.75:3.35
    if(torch)fx.fire(pos.set(torch.x-10,torch.y+1,torch.z-7),.65,0x65beff,'metal')
    const fire=[]
    for(const c of cells){
      if(c.burning)fire.push(c)
      if(c.steam||c.smolder){
        pos.set(c.x-10,c.y+.88,c.z-7)
        fx.vapor(pos,dt,c.steam||.28,!!c.steam)
      }
    }
    // Spread the limited fluid grids and point lights across the active area.
    const count=Math.min(24,fire.length)
    for(let i=0;i<count;i++){
      const c=fire[Math.floor(i*fire.length/count)]
      pos.set(c.x-10,c.y+.82,c.z-7)
      const size=(1.02+.42*Math.sin(c.consumed*Math.PI))*Math.min(1.5,Math.sqrt(fire.length/count))
      fx.fire(pos,size,0xff751c,['paper','leaves','straw'].includes(c.kind)?'paper':c.kind==='cotton'?'fabric':'wood')
    }
    lamps.forEach((light,i)=>{
      if(i>=count||inspect){light.intensity=0;return}
      const c=fire[Math.floor(i*fire.length/Math.min(count,lamps.length))]
      light.position.set(c.x-10,c.y+1.56,c.z-7)
      light.intensity=(13+3*Math.sin(i+time*14))*Math.min(2,count*.18+.82)
    })
    fx.update(dt,time,wind)
    return fire.length
  }
  return {update,highlight,shatter,clear:fx.clear}
}
