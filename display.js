import * as T from 'three/webgpu'
import {pass,screenUV,vec3,vec4} from 'three/tsl'
import {bloom} from 'three/addons/tsl/display/BloomNode.js'

function film(renderer,scene,camera){
  const pipeline=new T.RenderPipeline(renderer)
  const view=pass(scene,camera)
  const image=view.getTextureNode('output')
  // Threshold before display conversion. The HUD lives outside this pass.
  const glare=bloom(image,.33,.52,.96)
  glare.setResolutionScale(.25)
  const light=image.rgb.add(glare.rgb)
  // Keep dark detail cool and roll highlights into a soft shoulder. The
  // three channels compress separately so the hot core approaches white.
  const color=light.mul(vec3(1.13,1.14,1.17)).div(light.mul(.5).add(1))
  const d=screenUV.sub(.5)
  const grade=color.add(vec3(.001,.004,.009).mul(color.r.oneMinus().saturate()))
  pipeline.outputNode=vec4(grade.mul(d.dot(d).mul(.38).oneMinus()),1)
  return {
    draw:()=>pipeline.render(),
    dispose(){pipeline.dispose();glare.dispose();view.dispose()}
  }
}

// The HUD and held tool have their own layers. Check only the 3D canvas,
// immediately after drawing, before the browser discards the back buffer.
function hasScene(canvas) {
  const sample=document.createElement('canvas')
  sample.width=32
  sample.height=18
  const ctx=sample.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(canvas,0,0,32,18)
  const pixels=ctx.getImageData(0,0,32,18).data
  let low=255,high=0
  for(let i=0;i<pixels.length;i+=4){
    const value=Math.max(pixels[i],pixels[i+1],pixels[i+2])
    low=Math.min(low,value)
    high=Math.max(high,value)
  }
  return high-low>15
}

export async function createDisplay(canvas){
  let renderer,scale=1,checking=true,failed=null,post=null
  let safe=new URLSearchParams(location.search).get('renderer')==='webgl'

  function resize(quality=scale){
    scale=quality
    const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
    // Bound multisampled color/depth allocations on high-DPI monitors.
    const pixels=safe?2_073_600:4_194_304
    const ratio=Math.min(devicePixelRatio,1.65,Math.sqrt(pixels/(w*h)),8192/Math.max(w,h))*scale
    renderer?.setDrawingBufferSize(w,h,ratio)
    checking=true
  }

  async function init(){
    const current=new T.WebGPURenderer({
      canvas,alpha:false,forceWebGL:safe,antialias:!safe,
      powerPreference:matchMedia('(pointer: coarse)').matches?'default':'high-performance',
      outputBufferType:safe?T.UnsignedByteType:T.HalfFloatType
    })
    renderer=current
    current.onDeviceLost=current.onError=info=>{
      if(current===renderer)failed??=new Error(`${info.api}: ${info.message}`)
    }
    await current.init()
    current.shadowMap.enabled=true
    current.shadowMap.type=T.PCFShadowMap
    resize()
  }

  async function recover(error){
    if(safe)throw error
    console.warn('Switching the arena to WebGL 2 compatibility mode:',error)
    safe=true
    failed=null
    const previous=renderer
    post?.dispose()
    post=null
    renderer=null
    await previous.dispose().catch(e=>console.warn(e))
    // A canvas cannot switch context types. Input stays on its parent.
    const replacement=canvas.cloneNode(false)
    canvas.replaceWith(replacement)
    canvas=replacement
    await init()
  }

  function render(scene,camera,cinematic=false){
    if(cinematic&&renderer.backend.isWebGPUBackend&&Math.min(canvas.width,canvas.height)>=96){
      post??=film(renderer,scene,camera)
      post.draw()
    }else{
      if(post){post.dispose();post=null}
      renderer.render(scene,camera)
    }
    if(checking){
      if(!hasScene(canvas))throw new Error('The 3D renderer returned a blank frame.')
      checking=false
    }
  }
  try{await init()}catch(error){await recover(error)}
  return {
    resize,render,recover,
    get failed(){return failed},
    get checking(){return checking},
    get backend(){return safe?'WebGL 2 compatibility':renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2'}
  }
}
