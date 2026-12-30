import * as T from 'three/webgpu'
import {attribute,materialColor,uv,smoothstep,vec3,uniform,texture,mix,normalView,positionViewDirection} from 'three/tsl'
import {identify} from './workshop.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {canvas,mapOf,seeded,weather,noise} from './surfaces.js'
import timber from './timber.webp'
import patina from './patina.webp'

const models=import.meta.glob('./models/building-*.glb',{query:'?url',import:'default',eager:true})
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const image=new T.ImageLoader()
const hex=n=>'#'+n.toString(16).padStart(6,'0')

function atlas(wood,steel,assets){
  const c=canvas(2048,2048),r=seeded(44)
  c.fillStyle='#fff';c.fillRect(0,0,2048,2048)
  c.globalAlpha=.45
  c.drawImage(wood,512,0,512,512)
  c.drawImage(steel,1024,0,512,512)
  c.globalAlpha=1
  c.fillStyle='#6b6560';c.fillRect(1536,0,512,512)
  for(let y=0;y<512;y+=24)for(let x=-(y%48);x<512;x+=65){
    c.fillStyle=`hsl(29 12% ${72+r()*25}%)`
    const left=Math.max(1536,1536+x)
    c.fillRect(left,y,Math.min(2048,1536+x+63)-left,22)
    c.fillStyle='#fff4';c.fillRect(left,y,Math.min(2048,1536+x+63)-left,2)
  }
  for(let i=0;i<100;i++){
    c.fillStyle='#262a3333'
    c.fillRect(r()*510,512,r()*10,r()**3*470)
  }
  for(let x=1024;x<1536;x+=26){
    c.fillStyle='#aaa';c.fillRect(x,512,7,512)
    c.fillStyle='#777';c.fillRect(x,512,3,512)
  }
  const paint=canvas(2048,1024)
  paint.drawImage(c.canvas,0,0)
  weather(paint,.52)
  c.drawImage(paint.canvas,0,0)
  for(const asset of assets)for(const mesh of asset.scene.children){
    for(const [i,text,bg,fg] of JSON.parse(mesh.userData.labels||'[]')){
      const x=i%4*512,y=1024+Math.floor(i/4)*32
      c.fillStyle=hex(bg);c.fillRect(x,y,512,32)
      c.strokeStyle=hex(fg);c.lineWidth=1;c.strokeRect(x+11,y+3,490,26)
      c.fillStyle=hex(fg);c.font='bold 22px Arial'
      c.save();c.translate(x+256,y+23)
      c.scale(Math.min(6,452/Math.max(1,c.measureText(text).width)),1)
      c.textAlign='center';c.fillText(text==='FLUX'?'EMPTY':text,0,0);c.restore()
    }
  }
  const map=mapOf(c)
  map.flipY=false
  return map
}

// Bake a tile of cracked carbon once: coarse fuel variation in red,
// narrow fissures in green. UVs are fixed in each panel's rest pose.
function charMap(){
  const n=256,bytes=new Uint8ClampedArray(n*n*4)
  const random=seeded(466),cells=16
  const seeds=Float32Array.from({length:cells*cells*2},random)
  for(let i=0;i<n*n;i++){
    const u=(i%n)/n,v=(i>>8)/n
    const grain=noise(u*256,v*256)
    const x=u*cells+.14*grain,y=v*cells+.11*grain
    let a=4,b=4
    for(let j=Math.floor(y)-1;j<=Math.floor(y)+1;j++){
      for(let k=Math.floor(x)-1;k<=Math.floor(x)+1;k++){
        const id=2*((k&15)+16*(j&15))
        const d=(k+seeds[id]-x)**2+(j+seeds[id+1]-y)**2
        if(d<a){b=a;a=d}else if(d<b)b=d
      }
    }
    const fuel=noise(u*16,v*16)*.52+noise(u*64,v*64)*.26+grain*.22
    bytes[4*i]=fuel*255
    bytes[4*i+1]=255*Math.exp(-39*(b-a))*(.4+grain)*T.MathUtils.smoothstep(fuel,.36,.67)
    bytes[4*i+3]=255
  }
  const map=new T.DataTexture(new Uint8Array(bytes.buffer),n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

function coating(map,glass,viewer,char){
  const mat=new T.MeshStandardNodeMaterial({map,vertexColors:true,roughness:glass?.17:.72,
    metalness:glass?.36:.09,transparent:glass,opacity:glass?.41:1,depthWrite:!glass})
  const heat=attribute('damage','vec3')
  const ash=texture(char,attribute('burnUV','vec2'))
  const damage=heat.y.add(heat.x.mul(.24))
  const burn=damage.mul(ash.r.mul(1.26).add(.44))
  const carbon=smoothstep(.13,.91,burn)
  const embers=ash.g.mul(smoothstep(.22,.69,burn)).mul(heat.x)
  const glow=uv().x.greaterThan(.75).and(uv().y.greaterThan(.25)).and(uv().y.lessThan(.5))
  if(!glass){
    // The steel tile also covers enamel. Keep painted trim glossy and
    // dielectric; desaturated fittings pick up the surrounding workshop.
    const steel=uv().x.greaterThan(.5).and(uv().x.lessThan(.75)).and(uv().y.lessThan(.25))
    const c=attribute('color','vec3')
    const peak=c.r.max(c.g).max(c.b)
    const paint=smoothstep(.12,.45,peak.sub(c.r.min(c.g).min(c.b)).div(peak.add(.02)))
    const finish=steel.select(carbon.oneMinus(),0)
    mat.metalnessNode=mix(.06,paint.oneMinus().mul(.56).add(.08),finish)
    mat.roughnessNode=mix(.76,ash.r.mul(.23).add(.29),finish)
  }
  mat.colorNode=materialColor.rgb.mul(carbon.mul(.93).oneMinus())
  const rim=normalView.dot(positionViewDirection).abs().oneMinus().pow(2)
  mat.emissiveNode=glow.select(attribute('color','vec3').mul(1.6),vec3(0)).mul(carbon.oneMinus())
    .add(vec3(.03,1,.82).mul(heat.z).mul(rim.mul(1.6).add(.22)))
    .add(vec3(1,.116,.009).mul(heat.x).mul(ash.r.mul(.19).add(viewer.mul(1.6)).add(.018)))
    .add(glass?vec3(0):vec3(2.1,.29,.021).mul(embers))
  return mat
}

// Two draw calls per building. Keep the individual source meshes for ray
// picking so Three can reject whole assemblies before testing triangles.
function batch(group,material,scene){
  if(!group.length)return
  let count=0,indices=0
  for(const p of group){
    count+=p.source.attributes.position.count
    indices+=p.source.index.count
  }
  const g=new T.BufferGeometry()
  const pos=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  const normal=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  const color=new T.BufferAttribute(new Float32Array(count*3),3)
  const damage=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  const tex=new T.BufferAttribute(new Float32Array(count*2),2)
  const burnUV=new T.BufferAttribute(new Float32Array(count*2),2)
  const index=new Uint32Array(indices)
  let start=0,cursor=0
  for(const p of group){
    const {position:v,normal:n,uv:t,color:c}=p.source.attributes
    const dir=p.dir
    for(let i=0;i<v.count;i++){
      const j=start+i
      pos.setXYZ(j,p.x+v.getX(i)*dir,p.y+v.getY(i),p.z+v.getZ(i)*dir)
      normal.setXYZ(j,n.getX(i)*dir,n.getY(i),n.getZ(i)*dir)
      color.setXYZ(j,c.getX(i),c.getY(i),c.getZ(i))
      tex.setXY(j,t.getX(i),t.getY(i))
      const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j)
      burnUV.setXY(j,x*.36+z*.19,y*.41-z*.32)
    }
    for(const i of p.source.index.array)index[cursor++]=start+i
    Object.assign(p,{pos,normal,damage,start,end:start+v.count})
    start+=v.count
  }
  g.setIndex(new T.BufferAttribute(index,1))
  g.setAttribute('burnUV',burnUV)
  for(const [key,a] of Object.entries({position:pos,normal,color,damage,uv:tex}))g.setAttribute(key,a)
  g.computeBoundingSphere()
  const mesh=new T.Mesh(g,material)
  mesh.castShadow=!material.transparent
  mesh.receiveShadow=true
  scene.add(mesh)
}

export async function buildBlocks(scene,sites){
  const styles=[...new Set(sites.map(s=>s.style))]
  const [wood,steel,...assets]=await Promise.all([image.loadAsync(timber),image.loadAsync(patina),
    ...styles.map(style=>loader.loadAsync(models[`./models/building-${style}.glb`]))])
  const map=atlas(wood,steel,assets)
  const viewer=uniform(0),char=charMap()
  const opaque=coating(map,false,viewer,char),glass=coating(map,true,viewer,char)
  const parts=[],pickables=[]
  for(const [site,s] of sites.entries()){
    const dir=s.yaw?-1:1
    const source=assets[styles.indexOf(s.style)].scene.children
    const group=[]
    for(const mesh of source.toSorted((a,b)=>a.userData.serial-b.userData.serial)){
      const {name,kind,role,zone,key,rests,mass}=mesh.userData
      const x=s.x+mesh.position.x*dir,y=mesh.position.y,z=s.z+mesh.position.z*dir
      mesh.geometry.computeBoundingBox()
      const size=mesh.geometry.boundingBox.getSize(new T.Vector3()).multiplyScalar(.5)
      const p={site,index:parts.length,name:role==='cell'?'Empty tank':name.replace(/\.\d+$/,''),kind:identify(kind,name,s.style),role,zone,dir,x,y,z,
        minX:x-size.x,maxX:x+size.x,minY:y-size.y,maxY:y+size.y,minZ:z-size.z,maxZ:z+size.z,
        key,rests,mass,size,source:mesh.geometry,center:new T.Vector3(x,y,z)}
      const proxy=new T.Mesh(mesh.geometry,opaque)
      proxy.position.copy(p.center)
      proxy.rotation.y=s.yaw
      proxy.updateMatrixWorld()
      proxy.userData.part=p
      pickables.push(proxy)
      parts.push(p);group.push(p)
    }
    batch(group.filter(p=>p.kind!=='glass'),opaque,scene)
    batch(group.filter(p=>p.kind==='glass'),glass,scene)
  }
  const rubble=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.96}),parts.length*6)
  rubble.count=0;rubble.receiveShadow=true;rubble.frustumCulled=false
  scene.add(rubble)
  const piece=new T.Object3D(),v=new T.Vector3(),color=new T.Color()
  function settle(p){
    const rand=seeded(332+p.index*23054)
    for(let i=0;i<6;i++){
      const span=Math.min(1.8,p.size.length()*.44+.18)
      piece.position.set(p.x+(rand()-.5)*(p.size.x*2+1.3),.045+rand()*.09,p.z+(rand()-.5)*(p.size.z*2+1.3))
      piece.rotation.set(rand()*.35,rand()*6.28,rand()*.34)
      piece.scale.set(span*(.32+rand()),.05+rand()*.14,.1+rand()*.43)
      piece.updateMatrix()
      const id=rubble.count++
      rubble.setMatrixAt(id,piece.matrix)
      color.set(p.kind==='stone'?0x847367:p.kind==='wood'?0x714323:p.kind==='glass'?0x769e9f:0x514d49)
      rubble.setColorAt(id,color.multiplyScalar(.32+rand()*.78))
    }
    rubble.instanceMatrix.needsUpdate=rubble.instanceColor.needsUpdate=true
  }
  function update(p,fall){
    const {pos,damage,start,end}=p
    // Charred panels retain structural heat after the surface flame goes out.
    const heat=p.charred?p.heat*.065:p.heat
    const highlight=p.loose?0:p.highlight||0
    if(p.lastHeat!==heat||p.lastBurn!==p.consumed||p.lastHighlight!==highlight){
      for(let j=start;j<end;j++)damage.setXYZ(j,heat,p.consumed,highlight)
      damage.needsUpdate=true;p.lastHeat=heat;p.lastBurn=p.consumed;p.lastHighlight=highlight
    }
    if(fall===undefined)return
    const t=Math.min(1,fall)
    const sign=p.index%2?1:-1
    const q=t*t
    piece.position.set(p.x+sign*q*.56,Math.max(.12,p.y*(1-q)),p.z+Math.sin(p.index)*q*.88)
    piece.rotation.set(.53*sign*q,.26*q,1.23*sign*q)
    piece.scale.setScalar(Math.min(1,(1-t)*4))
    piece.updateMatrix()
    const local=p.source.attributes.position
    for(let j=start;j<end;j++){
      v.fromBufferAttribute(local,j-start)
      v.x*=p.dir;v.z*=p.dir
      v.applyMatrix4(piece.matrix)
      pos.setXYZ(j,v.x,v.y,v.z)
    }
    pos.needsUpdate=true
    if(t===1)settle(p)
  }
  // Keep the building batched even when every chunk is a rigid body.
  function pose(p){
    const {pos,normal,start,end,source}=p
    const proxy=pickables[p.index]
    proxy.position.copy(p.loose?p.body.interpolatedPosition:p)
    proxy.quaternion.identity()
    if(p.loose)proxy.quaternion.copy(p.body.interpolatedQuaternion)
    if(p.dir<0)proxy.rotateY(Math.PI)
    proxy.updateMatrixWorld()
    for(let j=start;j<end;j++){
      if(p.dead){pos.setXYZ(j,p.x,-4,p.z);continue}
      v.fromBufferAttribute(source.attributes.position,j-start).applyMatrix4(proxy.matrixWorld)
      pos.setXYZ(j,v.x,v.y,v.z)
      v.fromBufferAttribute(source.attributes.normal,j-start).applyQuaternion(proxy.quaternion)
      normal.setXYZ(j,v.x,v.y,v.z)
    }
    pos.needsUpdate=normal.needsUpdate=true
    proxy.userData.part=p
    p.hidden=p.dead
  }
  return {parts,pickables,update,viewer,pose}
}
