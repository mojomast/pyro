import * as T from 'three/webgpu'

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
  let renderer,scale=1,checking=true,failed=null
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
    renderer=null
    await previous.dispose().catch(e=>console.warn(e))
    // A canvas cannot switch context types. Input stays on its parent.
    const replacement=canvas.cloneNode(false)
    canvas.replaceWith(replacement)
    canvas=replacement
    await init()
  }

  function render(scene,camera){
    renderer.render(scene,camera)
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
