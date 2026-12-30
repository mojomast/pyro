import * as T from 'three/webgpu'
import {uniform,uv,texture,mix,vec3,smoothstep,sin,positionLocal,materialColor,materialEmissive,atan} from 'three/tsl'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {canvas,mapOf,seeded} from './surfaces.js'
import timber from './timber.webp'
import normals from './grain.webp'
import steel from './patina.webp'
import pits from './pitting.webp'
import reflection from './industrial_workshop_foundry_1k.hdr?url'

const files=import.meta.glob('./models/target-*.glb',{query:'?url',import:'default',eager:true})
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const imageLoader=new T.ImageLoader()
let textures
const bands=[0,69,129,190,242,294,355,409,461,512]

export async function workshopEnvironment(){
  const env=await new HDRLoader().loadAsync(reflection)
  env.mapping=T.EquirectangularReflectionMapping
  return env
}

export async function lighting(scene){
  scene.environment=await workshopEnvironment()
  scene.environmentIntensity=.36
}

function stencil(ctx,mark){
  const rng=seeded(719)
  if(mark==='manifest'){
    ctx.translate(292,121)
    ctx.rotate(-.028)
    ctx.fillStyle='#dacdb0'
    ctx.fillRect(-153,-85,306,170)
    ctx.fillStyle='#ae381e';ctx.fillRect(-141,-74,282,37)
    ctx.fillStyle='#fff2d9';ctx.font='bold 31px monospace';ctx.fillText('FRAGILE',-131,-45)
    ctx.fillStyle='#30261d';ctx.font='bold 27px monospace';ctx.fillText('P-01 / DYNAMO',-129,-6)
    for(let x=-129;x<127;x+=3+rng()*4)ctx.fillRect(x,7,1+rng()*4,39)
    ctx.font='17px monospace';ctx.fillText('P Y R O   4 7 1 6 9',-129,68)
  }else if(mark==='stamp'){
    ctx.translate(1163,121)
    ctx.rotate(.015)
    ctx.strokeStyle=ctx.fillStyle='#201909'
    ctx.lineWidth=7;ctx.strokeRect(-132,-68,264,136)
    ctx.font='bold 100px monospace';ctx.fillText('P-01',-119,33)
  }else{
    ctx.translate(1080,120)
    ctx.fillStyle='#211507'
    for(const x of [-55,55]){
      ctx.fillRect(x-15,-38,30,85)
      ctx.beginPath();ctx.moveTo(x,-86);ctx.lineTo(x+44,-26);ctx.lineTo(x-44,-26);ctx.fill()
    }
    ctx.fillRect(-103,62,206,12)
  }
}

function boardData(images,id,mark){
  const band=(id*5)%9
  const y=bands[band]+4,h=bands[band+1]-y-4
  const maps=images.slice(0,2).map((image,i)=>{
    const c=canvas(1536,240)
    c.drawImage(image,48,y*4,1952,h*4,0,0,1536,240)
    if(!i){
      const rng=seeded(id*3021)
      c.globalCompositeOperation='multiply'
      c.fillStyle=`rgba(76,38,18,${.07+rng()*.21})`
      c.fillRect(0,0,1536,240)
      for(const vertical of [true,false]){
        const g=c.createLinearGradient(0,0,vertical?0:1536,vertical?240:0)
        const width=vertical?.115:.055
        for(const [t,a] of [[0,.58],[width,0],[1-width,0],[1,.58]])g.addColorStop(t,`rgba(47,21,6,${a})`)
        c.fillStyle=g;c.fillRect(0,0,1536,240)
      }
      if(mark){
        c.globalCompositeOperation='source-over'
        c.globalAlpha=mark==='manifest'?.89:.78
        c.save();stencil(c,mark);c.restore()
        for(let j=0;j<3500;j++){
          const x=rng()*1536,v=rng()*240
          c.drawImage(image,48+x,4*y+v*.7,10,2,x,v,rng()*18,rng()*3)
        }
      }
    }
    const map=mapOf(c)
    if(i)map.colorSpace=T.NoColorSpace
    map.flipY=false
    return map
  })
  return maps
}

function board(mesh,images,cache){
  const {plank,mark}=mesh.userData
  const key=`${plank%9}-${mark}`
  if(!cache.has(key))cache.set(key,boardData(images,plank,mark))
  const [map,normalMap]=cache.get(key)
  const m=new T.MeshStandardNodeMaterial({map,normalMap,roughness:.79})
  m.normalScale.set(.69,.69)
  const heat=mesh.userData.damage=uniform(0)
  const temperature=mesh.userData.temperature=uniform(0)
  const origin=mesh.userData.ignition=uniform(.5)
  const surface=texture(map,uv()).rgb
  // Carbonize the fibers and open irregular holes, starting at the contact point.
  const waves=sin(uv().x.mul(28).add(sin(uv().y.mul(13)))).mul(.048)
  const edge=heat.mul(1.68).sub(uv().x.sub(origin).abs().mul(1.15))
    .sub(surface.r.mul(.26)).add(waves).sub(.17)
  const char=surface.mul(.04).add(vec3(.004,.002,.002))
  m.colorNode=mix(surface,char,smoothstep(-.08,.07,edge))
  m.emissiveNode=vec3(2.7,.18,.003).mul(smoothstep(-.03,.015,edge)).mul(smoothstep(.03,.11,edge).oneMinus()).mul(temperature)
  m.maskNode=edge.lessThan(.59)
  mesh.material=m
}

// Planar projections per face, preserving the baked per-vertex ambient occlusion.
function weathered(mesh,metalMaps){
  const {kind}=mesh.userData
  const geo=mesh.geometry
  const {position:p,normal:n}=geo.attributes
  const coords=new Float32Array(p.count*2)
  for(let i=0;i<p.count;i++){
    const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i))
    coords[i*2]=(ax>ay&&ax>az?p.getZ(i):p.getX(i))*.85+.36
    coords[i*2+1]=(ay>ax&&ay>az?p.getZ(i):p.getY(i))*.85+.67
  }
  geo.setAttribute('uv',new T.BufferAttribute(coords,2))
  const metal=kind==='metal',hard=kind==='glass'||kind==='crystal'
  const m=new T.MeshStandardNodeMaterial({vertexColors:true,metalness:metal?.56:.035,roughness:metal?.39:hard?.2:.78})
  m.map=metalMaps[0];m.normalMap=metalMaps[1]
  m.normalScale.setScalar(metal?.3:.1)
  m.color.setScalar(metal?1.8:1.47)
  mesh.material=m
}

// Each assembly keeps its first hot spot in local space, even as it falls.
// The same weathering texture supplies continuous soot across atlas seams.
export function thermalSurface(mesh,type,pattern){
  const m=mesh.material
  const heat=uniform(0),origin=uniform(new T.Vector3()),temperature=uniform(0)
  mesh.geometry.computeBoundingSphere()
  const radius=uniform(Math.max(.12,mesh.geometry.boundingSphere.radius))
  const local=positionLocal.sub(origin).div(radius)
  const coord=positionLocal.xy.add(positionLocal.z.mul(.73)).mul(.59)
  const noise=texture(pattern,coord).r
  const edge=heat.mul(1.84).sub(local.length()).sub(noise.mul(.36)).sub(.09)
  const front=smoothstep(-.07,.02,edge)
  const band=front.mul(smoothstep(.03,.23,edge).oneMinus())
  const glass=type==='glass'||type==='crystal'
  const hard=type==='metal'||type==='stone'||type==='brick'
  const soot=glass?.35:hard?.7:.94
  m.colorNode=materialColor.rgb.mul(front.mul(soot).oneMinus())
  let light
  if(glass){
    const polar=atan(local.y,local.x.add(.0001))
    const fracture=sin(polar.mul(7).add(noise.mul(.86)).add(local.length().mul(2))).abs()
    const cracks=smoothstep(.02,.12,fracture).oneMinus().mul(front)
    light=vec3(.48,.61,.72).mul(band.mul(.19).add(cracks))
  }else if(hard){
    const weld=front.mul(noise.mul(1.3).add(.18)).mul(heat)
    light=type==='metal'?vec3(1.68,.19,.012).mul(weld).add(vec3(1,.45,.06).mul(band)).mul(temperature):vec3(.15,.12,.09).mul(band)
  }else{
    const flecks=smoothstep(.48,.69,noise).mul(front).mul(.45)
    light=vec3(2.6,.21,.007).mul(band.add(flecks)).mul(temperature)
  }
  m.emissiveNode=materialEmissive.mul(front.oneMinus()).add(light)
  return {origin,heat,temperature}
}

export async function loadModel(index){
  textures??=Promise.all([timber,normals,steel,pits].map(url=>imageLoader.loadAsync(url)))
  const [images,gltf]=await Promise.all([textures,loader.loadAsync(files[`./models/target-${index}.glb`])])
  const metalMaps=images.slice(2).map((image,i)=>{
    const map=new T.Texture(image)
    map.colorSpace=i?T.NoColorSpace:T.SRGBColorSpace
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=4;map.needsUpdate=true
    return map
  })
  const pieces=[...gltf.scene.children],cache=new Map(),planks=new Map()
  for(const mesh of pieces){
    const {plank}=mesh.userData
    if(plank){
      board(mesh,images,cache)
      planks.set(plank,mesh)
    }else weathered(mesh,metalMaps)
  }
  for(const mesh of pieces){
    if(mesh.userData.mount)planks.get(mesh.userData.mount).attach(mesh)
  }
  return pieces.filter(mesh=>!mesh.userData.mount)
}
