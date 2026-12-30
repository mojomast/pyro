import * as T from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Fn, texture, uniform, smoothstep, mix, vec3, uv, positionLocal, sin } from 'three/tsl'

export function seeded(seed) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)
}

export function canvas(w,h) {
  const c = document.createElement('canvas')
  c.width=w; c.height=h
  return c.getContext('2d')
}

export function mapOf(ctx) {
  const map = new T.CanvasTexture(ctx.canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

const rand=seeded(137)
const grid=Float32Array.from({length:65536},rand)
export function noise(x,y) {
  let i=Math.floor(x), j=Math.floor(y)
  x-=i; y-=j; x*=x*(3-2*x); y*=y*(3-2*y)
  i&=255; j&=255
  const r=(i+1)&255, s=(j+1)&255
  return (grid[i+j*256]*(1-x)+grid[r+j*256]*x)*(1-y)+(grid[i+s*256]*(1-x)+grid[r+s*256]*x)*y
}

export function weather(c,amount=1) {
  const {width:w,height:h}=c.canvas
  const img=c.getImageData(0,0,w,h), d=img.data
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
    const n=noise(x*.012,y*.012)*.34+noise(x*.04,y*.04)*.28+noise(x*.13,y*.13)*.22+rand()*.16
    const a=1+(n-.51)*amount, b=(rand()-.52)*22*amount+(n>.75?18:n<.21?-22:0)
    for(let k=0;k<3;k++)d[i+k]=d[i+k]*a+b
  }
  c.putImageData(img,0,0)
}

// Longitudinal grain bends around the knots. A distinct cut is used for each board.
function lumber(seed) {
  const w=1024,h=192,c=canvas(w,h), image=c.createImageData(w,h)
  const r=seeded(seed*75+93), knots=Array.from({length:2},()=>[w*r(),h*r(),.65+r()])
  const tone=.88+r()*.2
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++){
    let f=y+noise(x*.004,seed+y*.013)*13+noise(x*.01,seed+y*.02)*3, stain=0
    for(const [cx,cy,a] of knots) {
      const dy=y-cy, dx=(x-cx)*.43, dist=Math.sqrt(dy*dy+dx*dx)/a
      if(dist<75)f-=dy*(1-dist/75)**3
      if(dist<25)stain+=Math.max(0,1-dist/25)*(dist<9?.78:.22+.16*Math.sin(dist*1.6))
    }
    f+=seed*271
    const grain=noise(x*.004,f*.18), annual=Math.sin(f*.46+grain*2.2)
    const body=.84+grain*.22-Math.pow(Math.abs(annual),10)*.118+(noise(x*.025,f*1.9)-.5)*.32
    const rough=noise(x*.05,y*.32)*.09+noise(x*.012,y*.032)*.13+(r()-.5)*.18
    const edge=Math.min(x,w-1-x,y,h-1-y)
    const a=(body+rough-stain)*tone*(.76+.22*Math.min(1,edge/11))*(.67+.33*Math.min(1,Math.min(x,w-x)/80))
    image.data.set([178*a,116*a,64*a,255],i); i+=4
  }
  c.putImageData(image,0,0)
  for(let j=0;j<330;j++){
    const x=r()*w,y=r()*h
    c.fillStyle=r()>.42?'rgba(44,16,3,.23)':'rgba(255,232,180,.26)'
    c.fillRect(x,y,3+Math.pow(r(),4)*100,r()*1.7)
  }
  for(let i=0;i<10;i++){
    const y=r()*h,x=i%2?w:0, len=(i%2?-1:1)*(r()*175+10)
    c.fillStyle='#30160890'
    c.beginPath();c.moveTo(x,y);c.lineTo(x+len*.45,y-2);c.lineTo(x+len,y+r()*6-3)
    c.lineTo(x+len*.43,y);c.lineTo(x,y+4);c.fill()
  }
  return mapOf(c)
}

// TSL thermal erosion: branching hot seams travel across the wood ahead of char.
function plankMaterial(map, damage) {
  const mat=new T.MeshStandardNodeMaterial({roughness:.87, map, bumpMap:map,bumpScale:.028})
  const edge=Fn(()=>{
    const p=positionLocal
    const n=texture(map,uv()).r.mul(.38).add(sin(p.x.mul(11).add(sin(p.y.mul(18)))).mul(.052))
    return damage.mul(1.6).sub(n).sub(p.x.abs().mul(.43)).sub(.16)
  })()
  mat.colorNode=mix(texture(map).rgb,texture(map).rgb.mul(.06),smoothstep(-.12,.01,edge))
  mat.emissiveNode=vec3(2.3,.16,.005).mul(smoothstep(-.035,.003,edge)).mul(smoothstep(.005,.09,edge).oneMinus())
  return mat
}

function shippingMark(arrows){
  const c=canvas(512,256)
  c.fillStyle=c.strokeStyle='#251b13'
  c.lineWidth=9
  if(arrows){
    for(const x of [180,330]){
      c.beginPath();c.moveTo(x,18);c.lineTo(x+69,91);c.lineTo(x+26,91)
      c.lineTo(x+26,184);c.lineTo(x-26,184);c.lineTo(x-26,91);c.lineTo(x-69,91);c.fill()
    }
    c.fillRect(103,200,303,26)
  } else {
    c.strokeRect(14,18,484,218)
    c.font='bold 124px monospace';c.fillText('P-01',44,145,420)
    for(let x=49;x<463;x+=6+rand()*8)c.fillRect(x,170,2+rand()*5,39)
  }
  c.globalCompositeOperation='destination-out'
  for(let i=0;i<3200;i++)c.fillRect(rand()*512,rand()*256,1+rand()*9,rand()*3)
  return new T.MeshBasicMaterial({map:mapOf(c),transparent:true,opacity:.81,depthWrite:false})
}

export function crate(add){
  const boards=Array.from({length:8},(_,i)=>lumber(i)), bolts=new T.CylinderGeometry(.034,.041,.025,8)
  const steel=new T.MeshStandardMaterial({color:0x525156,metalness:.66,roughness:.43})
  const rivet=new T.MeshStandardMaterial({color:0x968a77,metalness:.65,roughness:.35})
  const stain=canvas(64,64), grad=stain.createRadialGradient(32,32,10,32,32,32)
  grad.addColorStop(0,'#1c0b03ed');grad.addColorStop(1,'#260c0000')
  stain.fillStyle=grad;stain.fillRect(0,0,64,64)
  const boltShadow=new T.MeshBasicMaterial({map:mapOf(stain),transparent:true,depthWrite:false})
  let id=0
  const h=2.67,w=2.85,d=2.45
  function board(parent,x,y,z,l,b,t,angle,nails=false){
    const damage=uniform(0), mat=plankMaterial(boards[id++%boards.length],damage)
    const m=new T.Mesh(new RoundedBoxGeometry(l,b,t,2,.015),mat)
    m.position.set(x,y,z);m.rotation.z=angle
    m.userData.damage=damage
    parent.add(m)
    if(nails) for(const u of [-1,1])for(const v of [-1,1]){
      const nail=new T.Mesh(bolts,rivet)
      nail.position.set(u*(l/2-.105),v*b*.26,t/2);nail.rotation.x=Math.PI/2
      const dirt=new T.Mesh(new T.PlaneGeometry(.18,.18),boltShadow)
      dirt.position.copy(nail.position);dirt.position.z+=.002
      m.add(nail,dirt)
    }
    return m
  }
  const marks=[shippingMark(false),shippingMark(true)]
  for(let side=0;side<4;side++){
    const face=new T.Group(), a=side%2?d:w,z=(side%2?w:d)/2
    face.rotation.y=Math.PI/2*side
    for(let i=0;i<6;i++){
      const plank=board(face,0,(i+.5)*h/6,z-.075,a-.024-(side%2?.27:0),h/6-.012,.14,0)
      if(i===4 && side<2){
        const label=new T.Mesh(new T.PlaneGeometry(.78,.39),marks[side])
        label.position.set(side?-.5:-.61,0,.072)
        plank.add(label)
      }
    }
    for(const s of [-1,1]){
      const beam=board(face,0,s===1?h-.155:.155,z+.075,a+(side%2?0:.292),.30,.15,0,true)
      board(face,s*(a/2-.142),h/2,z+.075,h-.62,.282,.15,Math.PI/2,true)
      for(const u of [-1,1]){
        const plate=new T.Mesh(new RoundedBoxGeometry(.34,.305,.027,1,.012),steel)
        plate.position.set(u*((a+(side%2?0:.292))/2-.17),0,.081)
        beam.add(plate)
        for(const v of [-1,1]) {
          const nail=new T.Mesh(bolts,rivet)
          nail.rotation.x=Math.PI/2;nail.position.set(-u*.077,v*.078,.014)
          plate.add(nail)
        }
      }
    }
    const dx=a-.69,dy=h-.72
    board(face,0,h/2,z+.072,Math.hypot(dx,dy),.288,.142,Math.atan2(dy,dx)*(side%2?-1:1),true)
    face.updateMatrixWorld()
    for(const child of [...face.children]) {
      child.applyMatrix4(face.matrix)
      face.remove(child);add(child,'wood')
    }
  }
  const lid=new T.Group()
  for(let i=0;i<6;i++){
    const m=board(lid,0,h-.058,(i-2.5)*(d-.28)/6,w-.29,(d-.28)/6-.009,.12,0)
    m.rotation.x=-Math.PI/2;lid.remove(m);add(m,'wood')
  }
}
