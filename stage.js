import * as T from 'three/webgpu'
import {buildFoundry} from './foundry.js'
import {lighting,loadModel,thermalSurface} from './models.js'
import {createDisplay} from './display.js'
import {identify} from './workshop.js'

export async function setupStage(canvas) {
  const display=await createDisplay(canvas)
  const scene=new T.Scene()
  scene.background=new T.Color(0x0b1117)
  scene.fog=new T.Fog(0x111c28,9,31)
  const lit=lighting(scene).catch(error=>console.warn('Using direct light only',error))
  const camera=new T.PerspectiveCamera(41,1,.15,50)
  camera.position.set(4.7,4.18,9.23)
  camera.lookAt(0,1.06,0)
  const lens=walking=>{
    camera.aspect=Math.max(1,innerWidth)/Math.max(1,innerHeight)
    camera.fov=walking?Math.min(95,64/Math.min(1,camera.aspect**.5)):
      2*Math.atan(Math.tan(.354)/Math.min(1,camera.aspect/.91))*180/Math.PI
    camera.updateProjectionMatrix()
  }
  const resize=(scale=1,walking=false)=>{
    display.resize(scale)
    lens(walking)
  }
  resize()
  const ambient=new T.HemisphereLight(0xb1cced,0x886257,.49)
  const key=new T.DirectionalLight(0xffdfb2,3.85)
  key.position.set(-4.3,6,4.7)
  key.castShadow=true
  Object.assign(key.shadow.camera,{left:-4,right:4,bottom:-4,top:4,near:.25,far:17})
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.mapSize.set(1024,1024)
  key.shadow.bias=-.00035
  key.shadow.normalBias=.009
  key.shadow.radius=2.4
  const rim=new T.DirectionalLight(0xaad8ff,1.87)
  rim.position.set(.8,3,-4)
  const warm=new T.PointLight(0xff7d2c,14,5.4)
  warm.position.set(3.65,1.1,2.32)
  const flame=new T.PointLight(0xff6914,0,7)
  scene.add(ambient,key,rim,warm,flame)
  const environment=buildFoundry(scene)
  const model=new T.Group()
  scene.add(model)
  const chunks=[]
  async function load(index,builder){
    const [pieces]=await Promise.all([loadModel(index),lit])
    const pattern=pieces.find(mesh=>!mesh.userData.plank).material.map
    const resources=new Set()
    model.traverse(o=>{
      if(!o.isMesh)return
      resources.add(o.geometry)
      for(const mat of [o.material].flat()){
        resources.add(mat)
        for(const v of Object.values(mat))if(v?.isTexture)resources.add(v)
      }
    })
    for(const v of resources)v.dispose()
    model.clear();model.rotation.y=0;chunks.length=0
    function add(object,type){
      type=identify(type,object.userData.name||object.name)
      const part={object,type,inside:!!object.userData.inside,center:object.position.clone(),origin:object.position.clone(),rotation:object.rotation.clone()}
      object.traverse(o=>{
        if(!o.isMesh)return
        o.castShadow=true;o.receiveShadow=true
        o.userData.chunk=chunks.length
        if(o===object&&!o.userData.damage){
          if(!o.userData.kind)o.material=o.material.clone()
          part.thermal=thermalSurface(o,type,pattern)
        }
      })
      chunks.push(part);model.add(object)
    }
    const origin=index&&builder(index,add)
    for(const piece of pieces){
      // Taxi, golem and reactor use coordinates before the shell is centered.
      if(index>=7)piece.position.sub(origin)
      add(piece,piece.userData.kind)
    }
  }
  const render=(t,progress=0)=>{
    environment(t,progress,model.rotation.y)
    warm.intensity=23+Math.sin(t*10)+Math.sin(t*17.8)*1.5
    display.render(scene,camera)
  }
  return {display,scene,camera,model,chunks,flame,load,render,resize,lens}
}
