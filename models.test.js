import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Raycaster,Vector3} from 'three/webgpu'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {Game,CONTRACTS,SKILLS} from './game.js'
import {MATERIALS,TOOLS,identify,workProfile} from './workshop.js'
import {buildTarget} from './targets.js'
import {collision,sites} from './district-map.js'
import {createDistrictSim} from './district-sim.js'

const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
Object.defineProperty(globalThis,'localStorage',{value:null})
for(const style of ['bridge','refinery']){
  test(`${style}: visible latch, packed geometry and clearance for the drop`,async()=>{
    const file=await readFile(new URL(`./models/building-${style}.glb`,import.meta.url))
    const {scene}=await loader.parseAsync(new Uint8Array(file).buffer,'')
    scene.updateMatrixWorld()
    const byRole=role=>scene.children.find(m=>m.userData.role===role)
    const latch=byRole('pin'),weight=byRole('weight')
    assert.equal(weight.userData.rests,latch.userData.key)
    const eye=new Vector3(0,1.7,14)
    const sight=new Raycaster(eye,latch.position.clone().sub(eye).normalize(),0,13)
    assert.equal(sight.intersectObjects(scene.children,false)[0]?.object.userData.key,latch.userData.key)
    const drop=new Raycaster(weight.position,new Vector3(0,-1,0))
    const below=drop.intersectObjects(scene.children.filter(m=>m!==weight&&m!==latch),false)[0]
    assert.equal(below?.object.userData.key,style==='bridge'?'fuse':'sight')
    for(const {geometry,userData,position} of scene.children){
      assert.ok(geometry.index&&geometry.attributes.uv&&geometry.attributes.color&&geometry.attributes.normal)
      assert.ok(userData.mass>0&&Object.hasOwn(MATERIALS,userData.kind))
      geometry.computeBoundingBox()
      const {min,max}=geometry.boundingBox.clone().translate(position)
      assert.ok(min.y>=2.25||min.x>=1.85||max.x<=-1.85,userData.name)
    }
  })
}
for(const style of new Set(sites.map(s=>s.style))){
  test(`${style}: packed building, walking route, wall breach and structural failure`,async()=>{
    const file=await readFile(new URL(`./models/building-${style}.glb`,import.meta.url))
    const {scene}=await loader.parseAsync(new Uint8Array(file).buffer,'')
    const parts=scene.children.map(mesh=>{
      const {geometry,userData,position:{x,y,z}}=mesh
      assert.ok(geometry.index&&geometry.attributes.uv&&geometry.attributes.color)
      assert.ok(userData.name&&Object.hasOwn(MATERIALS,userData.kind))
      geometry.computeBoundingBox()
      const {min,max}=geometry.boundingBox
      const kind=identify(userData.kind,userData.name,style)
      return {...userData,kind,site:0,x,y,z,minX:x+min.x,maxX:x+max.x,minY:y+min.y,maxY:y+max.y,
        minZ:z+min.z,maxZ:z+max.z}
    }).sort((a,b)=>a.serial-b.serial)
    assert.ok(parts.every((p,i)=>p.serial===i))
    assert.equal(parts.filter(p=>p.role==='support').length,8)
    assert.equal(parts.filter(p=>p.role==='cell'&&p.kind==='metal').length,2)
    if(style!=='service')assert.ok(parts.filter(p=>p.role==='objective').length>=2)
    scene.updateMatrixWorld()
    const ray=new Raycaster(),eye=new Vector3(),dir=new Vector3()
    for(const mesh of scene.children){
      if(!['cell','objective','support'].includes(mesh.userData.role))continue
      const visible=[0,-9,9].some(x=>[-8,-5,-4,-3,-2,-1,0,1,2,3,4,5,8,11].some(z=>{
        eye.set(x,1.7,z)
        ray.set(eye,dir.subVectors(mesh.position,eye).normalize())
        return ray.intersectObjects(scene.children,false)[0]?.object===mesh
      }))
      assert.ok(visible,`No clear shot at ${mesh.userData.name}`)
    }
    const sim=createDistrictSim(parts,[{}]),world=collision(parts,[])
    const {state}=new Game()
    const club=workProfile({...state,tool:1}),torch=workProfile(state)
    function clear(p){
      const tool=MATERIALS[p.kind].hard?club:torch
      for(let i=0;i<100&&!p.dead;i++)sim.update(.1,p.serial,tool)
      assert.ok(p.dead,`${p.name}: ${tool.name} failed to clear ${p.kind} in 10s`)
    }
    const player={x:0,z:9}
    world.move(player,0,-18)
    assert.equal(player.z,-9)
    const wall=parts.find(p=>p.role==='wall'&&p.minY<1.65&&p.maxY>.17&&p.z>5.3&&p.x>3)
    assert.ok(wall)
    const walker={x:wall.x,z:8}
    world.move(walker,0,-3)
    assert.ok(walker.z>6)
    for(let i=0;i<60&&!wall.dead;i++)sim.update(.1,wall.serial,club)
    assert.ok(wall.dead&&!wall.burning)
    for(const p of parts)if(p.role==='window'&&p.minX<=walker.x&&p.maxX>=walker.x&&p.z>5)
      clear(p)
    world.move(walker,0,-1)
    assert.ok(walker.z<6,`${walker.z}: wall still obstructs movement`)
    let steps=0
    while(steps<600&&!sim.progress(0).collapsed){
      const target=parts.findIndex(p=>!p.dead&&!p.falling&&p.role==='support')
      sim.update(.1,target,club)
      steps++
    }
    assert.ok(sim.progress(0).collapsed,`${style}: legacy wreckage failed to settle`)
    assert.ok(parts.every(p=>p.dead||p.role==='objective'||p.role==='cell'))
    for(const p of parts)if(!p.dead)clear(p)
    assert.equal(sim.progress(0).destroyed,parts.length)
  })
}
for(const [index,contract] of CONTRACTS.entries()){
  test(`${contract.target}: packed parts, pivots and material-specific demolition`,async()=>{
    const file=await readFile(new URL(`./models/target-${index}.glb`,import.meta.url))
    const {scene}=await loader.parseAsync(new Uint8Array(file).buffer,'')
    const materials=[],positions=[],inside=[]
    function add(mesh,kind){
      assert.ok(Object.hasOwn(MATERIALS,kind),`${mesh.name}: ${kind}`)
      materials.push(identify(kind,mesh.userData.name||mesh.name))
      positions.push(mesh.position)
      inside.push(!!mesh.userData.inside)
    }
    const origin=index&&buildTarget(index,add)
    for(const mesh of scene.children){
      if(index>=7)mesh.position.sub(origin)
      const {kind,mount,plank}=mesh.userData
      assert.ok(mesh.isMesh&&mesh.geometry.attributes.color)
      if(plank)assert.ok(mesh.geometry.attributes.uv)
      assert.ok(mesh.position.length()<5)
      mesh.geometry.computeBoundingSphere()
      assert.ok(mesh.geometry.boundingSphere.radius>0)
      if(mount)assert.ok(scene.children.some(m=>m.userData.plank===mount))
      else add(mesh,kind)
    }
    assert.ok(inside.filter(Boolean).length>=6)
    const game=new Game()
    game.state.completed.fill(1)
    game.state.level=12
    game.state.owned=TOOLS.map(()=>true)
    assert.ok(game.start(index,materials,positions,0,inside))
    assert.ok(game.challenge)
    const limit=2*contract.par
    for(let step=0;step<limit*10&&!game.done;step++){
      const hit=game.parts.findIndex(p=>!p.dead&&!p.burning&&!p.interior)
      if(hit!==-1){
        const {material,properties}=game.parts[hit]
        const tool=properties.brittle?1:material==='metal'?2:properties.masonry?3:0
        if(game.state.tool!==tool)assert.equal(game.equip(tool),true)
      }
      game.update(.1,hit)
      assert.ok(game.parts.every(p=>!p.properties.hard||!p.burning))
    }
    assert.ok(game.done,`${contract.target}: ${game.parts.filter(p=>!p.dead).length} parts left after ${limit}s`)
    if(index===0)assert.ok(game.reward.beatPar)
    assert.ok(game.parts.every(p=>p.dead))

    // Establish that par remains achievable at the toughest tier. This
    // assumes an expert who can switch tools and target a new part instantly.
    game.state.skills=SKILLS.map(s=>s.max)
    game.state.inferno[index]=2
    assert.ok(game.start(index,materials,positions,3,inside))
    for(let step=0;step<contract.par*10&&!game.done;step++){
      const hit=game.parts.findIndex(p=>!p.dead&&!p.burning&&!p.interior)
      if(hit>=0){
        const m=game.parts[hit].properties
        game.equip(m.masonry?3:m.brittle?1:4)
      }
      game.update(.1,hit)
    }
    assert.ok(game.reward?.promotion,`${contract.target}: max-tier par is out of reach`)
  })
}
