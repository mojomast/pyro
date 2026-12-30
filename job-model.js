import {readFileSync} from 'node:fs'
import {identify} from './workshop.js'

// Packed buildings have one translated mesh per scene node. The first GLB
// chunk contains its metadata and bounds, so no vertex decoder is needed.
export function jobModel(site){
  const file=readFileSync(new URL(`./models/building-${site.style}.glb`,import.meta.url))
  if(file.toString('ascii',0,4)!=='glTF'||file.toString('ascii',16,20)!=='JSON')
    throw new Error(`Invalid building GLB for ${site.name}`)
  const gltf=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)))
  const nodes=gltf.scenes[gltf.scene].nodes.map(i=>gltf.nodes[i])
  const dir=site.yaw?-1:1
  return nodes.sort((a,b)=>a.extras.serial-b.extras.serial).map((node,index)=>{
    const {name,extras:{kind,role,zone,key,rests,mass},translation:[u,y,v]}=node
    const {attributes}=gltf.meshes[node.mesh].primitives[0]
    const {min,max}=gltf.accessors[attributes.POSITION]
    const size={x:(max[0]-min[0])/2,y:(max[1]-min[1])/2,z:(max[2]-min[2])/2}
    const x=site.x+dir*u,z=site.z+dir*v
    return {site:0,index,name:role==='cell'?'Empty tank':name.replace(/\.\d+$/,''),
      kind:identify(kind,name,site.style),role,zone,key,rests,mass,dir,x,y,z,size,center:{x,y,z},
      minX:x-size.x,maxX:x+size.x,minY:y-size.y,maxY:y+size.y,minZ:z-size.z,maxZ:z+size.z}
  })
}
