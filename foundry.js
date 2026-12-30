import * as T from 'three/webgpu'
import {canvas, mapOf, weather, seeded} from './surfaces.js'

const r=seeded(81)
const tau=Math.PI*2
const trenchLights=[-4.28,-1.52,1.52,4.28]
function floorMap(){
  const c=canvas(2048,2048)
  const emission=canvas(1024,1024)
  emission.fillStyle='#000';emission.fillRect(0,0,1024,1024)
  emission.translate(512,512);emission.scale(.5,.5)
  c.fillStyle='#3f464b';c.fillRect(0,0,2048,2048)
  for(let x=0;x<2048;x+=128)for(let y=0;y<2048;y+=128){
    c.fillStyle=`rgba(8,9,13,${r()*.34})`;c.fillRect(x,y,128,128)
    c.strokeStyle='#191b1c';c.lineWidth=2;c.strokeRect(x,y,128,128)
    c.strokeStyle='#626466';c.lineWidth=.75;c.strokeRect(x+2,y+2,124,124)
    for(let i=0;i<4;i++){
      c.fillStyle='#17171b';c.fillRect(x+(i%2?6:120),y+(i<2?6:120),3,3)
    }
  }
  for(let i=0;i<11000;i++){
    c.strokeStyle=r()>.4?'#11121749':'#d5e1ec36';c.lineWidth=r()*1.5
    const x=r()*2048,y=r()*2048
    c.beginPath();c.moveTo(x,y);c.lineTo(x+r()*45,y+r()*30-15);c.stroke()
  }
  c.translate(1024,1024)
  // Recessed drainage channels, painted exclusion lines and forklift wear.
  for(let i=0;i<4;i++){
    c.rotate(Math.PI/2)
    c.fillStyle='#b97624';c.fillRect(450,-459,10,918);c.fillRect(444,-446,3,892)
    c.fillStyle='#111418';c.fillRect(477,-502,26,1004)
    for(let j=-498;j<502;j+=6){
      c.fillStyle='#565653';c.fillRect(479,j,22,2)
      c.fillStyle='#33383a';c.fillRect(479,j+2,22,1)
    }
    emission.rotate(Math.PI/2)
    for(const x of trenchLights){
      const y=x*2048/27
      c.fillStyle='#151617';c.fillRect(480,y-35,18,70)
      c.fillStyle='#858179';c.fillRect(486,y-22,6,44)
      emission.fillStyle='#fff';emission.fillRect(487,y-22,4,44)
    }
    c.fillStyle='#c4873e'
    for(let j=-800;j<800;j+=53)c.fillRect(800,j,6,32)
    c.save();c.translate(767,0);c.rotate(Math.PI/2)
    c.font='900 24px Arial';c.textAlign='center'
    c.fillStyle='#bc904699';c.fillText('K E E P   C L E A R',0,0)
    for(const s of [-1,1])for(let j=0;j<8;j++){
      c.save();c.translate(s*(125+j*17),-10);c.transform(1,0,s*.65,1,0,0)
      c.fillRect(-4,-10,9,20);c.restore()
    }
    c.restore()
    for(let j=0;j<5;j++){
      const x=590+r()*160
      c.fillStyle='#0b0f1318'
      for(let y=-780;y<780;y+=6)c.fillRect(x,y,13,5)
    }
    for(let j=-3;j<=3;j++){
      c.fillStyle='#1b1d1f';c.fillRect(850,j*224-84,158,168)
      c.strokeStyle='#9b6325';c.lineWidth=4;c.strokeRect(851,j*224-84,156,168)
    }
    const ao=c.createLinearGradient(775,0,1010,0)
    ao.addColorStop(0,'#090a0d00');ao.addColorStop(.6,'#090a0db0');ao.addColorStop(1,'#090a0df0')
    c.fillStyle=ao;c.fillRect(775,-1024,249,2048)
  }
  c.strokeStyle='#b8833e';c.lineWidth=3;c.setLineDash([24,12])
  c.beginPath();c.arc(0,0,294,0,tau);c.stroke()
  c.setLineDash([]);c.strokeStyle='#101318';c.lineWidth=10
  c.beginPath();c.arc(0,0,270,0,tau);c.stroke()
  weather(c,2.5)
  return {map:mapOf(c),emissiveMap:mapOf(emission)}
}

function turntable(){
  const c=canvas(1536,1536)
  c.translate(768,768)
  function ring(rad,width,col,from=0,to=tau){
    c.beginPath();c.arc(0,0,rad,from,to);c.lineWidth=width;c.strokeStyle=col;c.stroke()
  }
  c.fillStyle='#303337';c.fillRect(-768,-768,1536,1536)
  for(let i=0;i<110;i++)ring(r()*761,r()*5,'#1311123d',r()*tau,r()*tau)
  for(let i=0;i<28000;i++){
    c.fillStyle=r()>.5?'#1514157d':'#7976704d'
    c.fillRect(r()*1536-768,r()*1536-768,2+r()**5*45,r()*2.4)
  }
  for(let i=0;i<40;i++){
    c.rotate(tau/40)
    c.fillStyle='#111315';c.fillRect(-1.5,498,3,282)
    c.fillStyle='#515151';c.fillRect(2,500,2,268)
    c.fillStyle='#171719';c.fillRect(-1,0,2,505)
    c.fillStyle=i%5===0?'#bb742a':'#7b7871'
    c.fillRect(-2,513,4,i%5===0?41:20)
  }
  for(const [rad,w,col] of [[504,8,'#131313'],[498,2,'#888178'],[568,15,'#121212'],[561,3,'#918377'],[643,6,'#101113'],[696,5,'#0d1012'],[725,48,'#181919'],[760,4,'#716353']]) ring(rad,w,col)
  for(let j=0;j<8;j++){
    c.rotate(tau/8)
    for(let i=0;i<12;i++){
      c.save();c.rotate((i-5.5)*.036);c.transform(1,0,-.65,1,0,0)
      c.fillStyle='#d08630';c.fillRect(429,652,14,34);c.restore()
    }
    c.fillStyle='#151617';c.fillRect(-208,587,416,38)
    for(let i=0;i<35;i++){
      c.fillStyle='#404043';c.fillRect(-204+12*i,589,5,35)
    }
  }
  weather(c,2)
  return mapOf(c)
}

// Backlit wired glass above smoke-stained brick and green enamel dado.
function warehouse(){
  const c=canvas(2304,768)
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
  rect(0,0,2304,768,'#1a2129')
  for(let i=0;i<9;i++){
    const x=i*256
    for(let k=0;k<32;k++){
      rect(x+8*k,0,3,768,'#0a0d13');rect(x+8*k+4,0,2,768,'#29333b')
    }
    rect(x,50,256,45,'#0b1014')
    rect(x,90,256,314,'#090d13')
    for(let j=0;j<6;j++)for(let k=0;k<6;k++){
      const u=x+9+40*j,v=98+50*k
      rect(u,v,37,47,r()>.08?'#94baca':'#283239')
      rect(u,v,37,47,`rgba(13,24,32,${r()*.35+k*.05})`)
      rect(u,v,37,4,'#1b2a3270')
      for(let b=0;b<22;b++)rect(u+r()*32,v,1+r()*2,r()*48,'#18273323')
    }
    for(let j=0;j<3;j++){
      rect(x,405+j*15,256,12,'#0c1117');rect(x,405+j*15,256,3,'#34424c')
    }
    rect(x,450,256,318,'#262428')
    for(let j=0;j<26;j++)for(let k=0;k<9;k++){
      const u=x+32*k-16*(j%2),v=454+j*12
      rect(u,v,30,11,j<16?'#51403a':'#2c4344')
      rect(u,v,30,11,`rgba(15,16,18,${r()*.49})`)
      rect(u,v,30,1,'#c3c8bc24')
    }
    rect(x,642,256,6,'#9b7741');rect(x,732,256,36,'#131617')
    for(let j=0;j<55;j++)rect(x+r()*256,450,2+r()*8,20+r()**3*260,'#0a0d1425')
    rect(x-7,0,15,768,'#0c0f14')
  }
  weather(c,.87)
  return mapOf(c)
}

function millScale(){
  const c=canvas(256,256)
  c.fillStyle='#c4c2bf';c.fillRect(0,0,256,256)
  for(let i=0;i<1500;i++){
    c.fillStyle=r()<.8?'#3f231621':'#f0ece852'
    c.fillRect(r()*256,r()*256,r()*3,1+r()**4*54)
  }
  c.strokeStyle='#f8e3c37f';c.lineWidth=2;c.strokeRect(1,1,254,254)
  weather(c,1.05)
  return mapOf(c)
}

function roofGlass(){
  const c=canvas(1536,160)
  c.fillStyle='#1b2731';c.fillRect(0,0,1536,160)
  for(let j=0;j<32;j++)for(let i=0;i<3;i++){
    const x=j*48+2,y=53*i+3
    c.fillStyle=r()>.04?'#b3d7eb':'#394957';c.fillRect(x,y,44,49)
    c.fillStyle=`rgba(18,30,40,${.06+r()*.32})`;c.fillRect(x,y,44,49)
    c.fillStyle='#1f303e27'
    for(let k=0;k<13;k++)c.fillRect(x+42*r(),y,r()*4,47*r())
  }
  weather(c,.67)
  return mapOf(c)
}

function shaftMap(){
  const c=canvas(256,256)
  // Soft falloff on all edges avoids a visible cut when walking through light.
  for(let x=0;x<256;x++){
    c.fillStyle=`rgba(215,236,255,${Math.sin(x*Math.PI/256)**2*(.9+r()*.1)})`
    c.fillRect(x,0,1,256)
  }
  const fade=c.createLinearGradient(0,0,0,256)
  for(const [k,a] of [[0,0],[.14,.96],[.52,.58],[.84,.15],[1,0]])fade.addColorStop(k,`rgba(255,255,255,${a})`)
  c.globalCompositeOperation='destination-in';c.fillStyle=fade;c.fillRect(0,0,256,256)
  return mapOf(c)
}

// A single atlas and mesh for all baked enamel plates, including the small warnings.
function placards(){
  const c=canvas(1024,1024),positions=[],uv=[],index=[]
  const place=(frame,x,y,z,w,label,code,background)=>{
    const n=positions.length/12,ox=(n%2)*512,oy=Math.floor(n/2)*128
    c.save();c.translate(ox,oy)
    c.fillStyle=background;c.fillRect(0,0,512,128)
    c.strokeStyle=c.fillStyle='#ddcfaa';c.lineWidth=3;c.strokeRect(9,9,494,110)
    c.fillRect(15,15,102,98)
    c.font='900 65px Arial';c.textAlign='center'
    c.fillText(label,310,87,345)
    c.fillStyle=background;c.font='bold 68px monospace';c.fillText(code,66,86,95)
    for(let j=0;j<820;j++){
      c.fillStyle=j%2?'#2619148f':'#a552232e'
      c.fillRect(512*r(),j%3?128*r():r()**4*74,r()*9,1+r()*4)
    }
    for(const a of [16,496])for(const b of [16,112]){
      c.fillStyle='#161718';c.beginPath();c.arc(a,b,4,0,tau);c.fill()
    }
    c.restore()
    for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]]){
      const p=new T.Vector3(x+(a-.5)*w,y+(b-.5)*w/4,z).applyMatrix4(frame)
      positions.push(p.x,p.y,p.z)
      uv.push((ox+3+506*a)/1024,1-(oy+3+122*(1-b))/1024)
    }
    const i=n*4
    index.push(i,i+1,i+2,i+1,i+3,i+2)
  }
  function mesh(){
    weather(c,.92)
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(index)
    return new T.Mesh(geo,new T.MeshBasicMaterial({color:0xbfbab0,map:mapOf(c)}))
  }
  return {place,mesh}
}

function buildHall(group,fadeMap){
  const iron=0x252b32,steel=0x505963,black=0x12161a,nickel=0x999789
  const ochre=0xc17b31,rust=0x8f4024,teal=0x356367,hot=0xffcc74
  const metal=new T.MeshStandardMaterial({roughness:.65,metalness:.31,map:millScale(),emissive:0x080b10})
  const lamp=new T.MeshBasicMaterial({fog:false})
  const additive={transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending}
  const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry()
  const batch=(geo,mat)=>({geo,mat,items:[]})
  const beams=batch(cube,metal),pipes=batch(new T.CylinderGeometry(.5,.5,1,12),metal)
  const rims=batch(new T.TorusGeometry(.46,.04,6,24),metal)
  const signs=placards()
  const lights=batch(cube,lamp),halos=batch(plane,new T.MeshBasicMaterial({...additive,map:fadeMap}))
  const walls=batch(plane,new T.MeshBasicMaterial({map:warehouse()}))
  const skylights=batch(plane,new T.MeshBasicMaterial({map:roofGlass()}))
  const shafts=batch(plane,new T.MeshBasicMaterial({...additive,map:shaftMap(),side:T.DoubleSide,forceSinglePass:true}))
  const frame=new T.Matrix4()
  const axis=new T.Vector3(0,1,0)
  // Build each elevation facing +Z, then bake the quarter turn into its instances.
  function place(set,x,y,z,w,h,d,color,rotation=new T.Quaternion(),gain=1){
    const m=new T.Matrix4().compose(new T.Vector3(x,y,z),rotation,new T.Vector3(w,h,d))
    set.items.push([m.premultiply(frame),new T.Color(color).multiplyScalar(gain)])
  }
  function box(x,y,z,w,h,d,color,roll=0,pitch=0){
    place(beams,x,y,z,w,h,d,color,new T.Quaternion().setFromEuler(new T.Euler(pitch,0,roll)))
  }
  function light(x,y,z,w,h,d,color=hot){
    place(lights,x,y,z,w,h,d,color)
  }
  function sign(x,y,z,w,label,code,background='#20353a'){
    box(x,y,z-.03,w+.05,w*.25+.05,.055,iron)
    signs.place(frame,x,y,z,w,label,code,background)
  }
  function line(set,x,y,z,u,v,s,width,color){
    const dir=new T.Vector3(u-x,v-y,s-z),length=dir.length()
    const q=new T.Quaternion().setFromUnitVectors(axis,dir.normalize())
    place(set,(x+u)/2,(y+v)/2,(z+s)/2,width,length,width,color,q)
  }
  const pipe=(...args)=>line(pipes,...args)
  const brace=(...args)=>line(beams,...args)
  function haze(x,y,z,w,h,color,opacity,flat=false,roll=0){
    const q=new T.Quaternion().setFromEuler(new T.Euler(flat?-Math.PI/2:0,0,roll))
    place(halos,x,y,z,w,h,1,color,q,opacity)
  }
  for(let i=0;i<12;i++){
    const a=i*tau/12
    haze(Math.cos(a)*3.34,.026,Math.sin(a)*3.34,2,1.4,0xff4407,.42,true,Math.PI/2-a)
  }

  function gallery(side,access){
    const front=side===0,span=side%2?20.6:27
    const offset=side===1?-.95:side===3?.95:0
    const edge=front?-9.35:-11.25
    place(walls,0,3.91,-13.5,27,8.64,1,front?0xeefaff:0xb8c4cb)
    box(0,9.44,-13.58,27.3,2.55,.2,iron)
    box(offset,3.07,(edge-13.5)/2,span,.18,13.5+edge,iron)
    box(offset,2.96,edge,span,.27,.18,black)
    for(const y of [2.82,3.14])box(offset,y,edge,span,.05,.28,steel)
    const left=offset-span/2,right=offset+span/2
    for(const [a,b] of front?[[left,right]]:[[left,access-.36],[access+.36,right]]){
      const n=Math.ceil((b-a)/1.45)
      for(const y of [3.53,4.07])box((a+b)/2,y,edge,b-a,.05,.06,y===4.07?ochre:steel)
      for(let j=0;j<=n;j++)box(a+(b-a)*j/n,3.58,edge,.055,1.04,.06,steel)
    }
    for(let x=-10.5;x<=10.5;x+=3){
      box(x,3.93,-12.68,.19,8.64,.43,iron)
      for(const s of [-1,1])box(x,3.93,-12.68+.22*s,.4,8.64,.065,steel)
      box(x,-.04,-12.68,.54,.7,.6,steel)
      box(x,2.85,(edge-12.7)/2,.17,.2,12.7+edge,iron)
      if(side!==2||Math.abs(x)>3)brace(x,1.55,-12.5,x,2.86,Math.min(-11.2,edge),.13,steel)
      brace(x,5.8,-12.7,x-Math.sign(x)*1.9,8,-12.7,.16,iron)
      if(front)box(x,5.57,edge-.07,.095,5.22,.11,iron)
      if(Math.abs(x)>9||(!front&&x===1.5))continue
      const cold=side===3||side===2&&x<0
      const tint=cold?0x90dfff:0xff6a21
      box(x,2.72,edge,1.32,.16,.32,black)
      light(x,2.665,edge+.17,.94,.06,.055,cold?0xbfeaff:hot)
      haze(x,2.66,edge+.23,4.9,2.3,tint,front?.94:.59)
      haze(x,2.66,edge+.24,2.7,.48,tint,.94)
      haze(x,1.38,-11.14,2.98,4.8,tint,.13)
      haze(x,-.375,edge+1.25,1.8,6.4,tint,.57,true)
    }
    for(let i=0;i<3;i++){
      const y=4.4+i*.22
      pipe(-13,y,-13,13,y,-13,i===1?.16:.1,i===1?rust:steel)
    }
    for(let x=-9;x<=9;x+=3){
      box(x,5.85,-13.36,.07,3.53,.1,iron)
      box(x,5.57,-13.32,3,.08,.08,iron)
      haze(x,5.24,front?-8.9:-12.25,8.8,8,0x84b7d9,front?.36:.24)
    }
    if(front)haze(-.5,4.82,-5.6,12,9,0x97cfff,.49)
  }

  function daylight(x,z,width){
    const ray=new T.Vector3(-3.7,9.8,-3.3)
    const tilt=new T.Quaternion().setFromUnitVectors(axis,ray.clone().normalize())
    for(let j=0;j<3;j++){
      const q=tilt.clone().multiply(new T.Quaternion().setFromAxisAngle(axis,j*Math.PI/3))
      place(shafts,x+1.85,4.51,z+1.65,width,ray.length(),1,0x96d3ff,q,.046)
    }
    haze(x+3.7,-.382,z+3.3,width*1.4,width*2,0x9ddfff,.14,true,.8)
  }
  function roof(){
    // Four north-light bays: long steel slopes, steep glazed returns and open web trusses.
    for(let i=0;i<4;i++){
      const z=-13.5+i*6.75
      const pitch=-Math.atan2(2.4,5.62)
      box(0,9.45,z+2.81,27,.17,6.24,iron,0,pitch)
      const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI-Math.atan2(1.13,2.4))
      place(skylights,0,9.4,z+6.185,27,2.7,1,0xffffff,q)
      for(let j=0;j<=5;j++)box(0,8.08+j*.48,z+j*1.124,27,.13,.13,steel)
      for(let x=-12;x<=12;x+=3){
        brace(x,8.07,z,x,10.46,z+5.62,.18,iron)
        brace(x,10.55,z+5.57,x,8.1,z+6.72,.11,black)
        brace(x,8.05,z,x,8.05,z+6.75,.15,steel)
        brace(x,8.05,z+2.25,x,10.45,z+5.62,.11,steel)
        brace(x,8.05,z+5.62,x,10.45,z+5.62,.11,iron)
      }
      const truss=z+6.75
      for(const y of [6.93,8.08]){
        box(0,y,truss,27,.2,.15,iron)
        box(0,y-.105,truss,27,.04,.34,steel)
      }
      for(let j=0;j<18;j++){
        const x=-13.5+j*1.5
        brace(x,j%2?8.08:6.93,truss,x+1.5,j%2?6.93:8.08,truss,.106,steel)
        if(j%2===0)box(x,6.98,truss,.37,.32,.18,iron)
      }
      if(i<3){
        daylight(-8.4+i*.54,truss-.56,2.55)
        daylight(-6.95+i*.54,truss-.56,.74)
        daylight(4.7,truss-.56,1.88)
      }
      for(const x of [-8.5,8.5]){
        pipe(x,6.16,truss,x,7,truss,.025,black)
        pipe(x,6.04,truss,x,6.22,truss,.26,iron)
        pipe(x,5.95,truss,x,6.06,truss,.59,steel)
        light(x,5.94,truss,.4,.05,.35,0xffe1a9)
        haze(x,5.91,truss,2.1,1.5,0xffb967,.55,true)
      }
    }
    // Overhead travelling crane, with the hoist parked off the central sight line.
    for(const s of [-1,1]){
      box(s*10.1,5.96,0,.3,.47,27,iron)
      box(s*10.1,6.21,0,.54,.08,27,steel)
      for(let z=-10.5;z<=10.5;z+=3)brace(s*12.6,4.68,z,s*10.1,5.85,z,.16,steel)
      const z=5+s*.61
      box(0,6.48,z,20.9,.46,.26,ochre)
      for(const y of [6.22,6.74])box(0,y,z,21,.08,.43,iron)
      for(let x=-10;x<=10;x+=1.25)box(x,6.48,z,.06,.46,.36,rust)
      pipe(6.4+s*.34,6.15,5,6.4+s*.14,3.97,5,.031,black)
    }
    box(6.4,6.34,5,1.74,.85,1.87,iron)
    box(6.4,5.94,5,1.4,.35,1.45,ochre)
    box(6.4,3.98,5,.59,.5,.38,ochre)
    for(let i=-1;i<=1;i++)box(6.4+i*.18,3.98,5,.1,.48,.39,black,.38)
    const hook=new T.Mesh(new T.TorusGeometry(.19,.065,7,20,4.78),metal)
    hook.rotation.z=1.61;hook.position.set(6.4,3.52,5);group.add(hook)
    // Flexible power lines sag below the bus rails.
    for(const s of [-1,1])for(let i=0;i<3;i++){
      const x=s*(6.18+i*.23)
      const color=i===2?rust:steel
      pipe(x,5.6,-6.75,x,5.6,13.4,.14,color)
      pipe(x,5.6,-6.75,x,2.93,-6.75,.16,color)
      pipe(x,2.93,-6.75,x,2.93,-13.4,.16,color)
      for(const y of [3.16,4.44,5.45])pipe(x,y-.05,-6.75,x,y+.05,-6.75,.22,iron)
      for(let j=-1;j<=2;j++){
        const z=j*6.75
        box(x,6.24,z,.05,1.4,.05,iron)
        pipe(x,5.6,z-.06,x,5.6,z+.06,.21,black)
      }
      for(let k=0;k<12;k++){
        const point=j=>[s*(3+j*.68),6.83-(2.6+i*.33)*Math.sin(Math.PI*j/12),-6.73+i*.07]
        brace(...point(k),...point(k+1),.028,black)
      }
    }
  }
  // Service equipment is confined to the strip behind z = -11 in each wall frame.
  function risers(x){
    for(let j=0;j<4;j++){
      const a=x+.32*(j-1.5),diameter=j===0?.32:.21
      pipe(a,-.39,-11.91,a,6.18,-11.91,diameter,j===1?rust:steel)
      pipe(a,6.18,-11.91,a,6.18,-13.5,diameter,iron)
      for(const y of [.14,1.83,3.48,5.9])pipe(a,y-.055,-11.91,a,y+.055,-11.91,diameter+.07,iron)
    }
    for(const y of [.14,1.83,3.48])box(x,y,-11.72,1.42,.09,.09,iron)
  }
  function extractor(x){
    const y=5.56
    box(x,y,-12.33,2.76,2.79,.68,iron)
    pipe(x,y,-12.04,x,y,-11.96,2.55,black)
    place(rims,x,y,-11.87,2.53,2.53,1.5,steel)
    for(let j=0;j<8;j++){
      const a=j*tau/8
      box(x+.66*Math.cos(a),y+.66*Math.sin(a),-11.84,1,.31,.055,steel,a+.28)
    }
    pipe(x,y,-11.9,x,y,-11.66,.49,iron)
    pipe(x,y,-11.7,x,y,-11.63,.29,nickel)
    for(let j=-5;j<=5;j++)box(x,y+j*.22,-11.57,2.57,.03,.04,black)
    for(const s of [-1,1])box(x+s*1.26,y,-11.63,.08,2.52,.19,steel)
  }
  function shutter(x,w){
    box(x,1.08,-12.5,w,2.94,.33,black)
    for(let i=0;i<23;i++)box(x,-.29+i*.119,-12.32,w-.17,.109,.07,steel,0,.12)
    for(const s of [-1,1]){
      box(x+s*w/2,1.06,-12.24,.19,2.89,.37,iron)
      const a=x+s*(w/2+.31)
      pipe(a,-.39,-11.73,a,.67,-11.73,.16,ochre)
      for(const y of [.18,.46])pipe(a,y,-11.73,a,y+.13,-11.73,.17,black)
      box(a,-.33,-11.73,.33,.11,.33,iron)
    }
    box(x,2.47,-12.24,w+.46,.35,.52,iron)
    box(x,-.31,-12.27,w,.13,.22,black)
  }
  function furnace(x,id){
    box(x,1.04,-12.23,2.52,2.86,1.36,iron)
    box(x,1.21,-11.53,2.1,1.99,.23,black)
    light(x,.73,-11.4,1.57,.42,.04,0xff5715)
    for(let j=-3;j<=3;j++)box(x+.226*j,.71,-11.33,.06,.46,.17,iron)
    box(x,1.35,-11.34,1.84,1.09,.15,steel)
    for(let j=-2;j<=2;j++)box(x+j*.34,1.36,-11.24,.1,1.05,.11,iron)
    for(const s of [-1,1]){
      const a=x+s*1.14
      box(a,.87,-11.43,.18,2.5,.29,steel)
      pipe(a,.22,-11.25,a,1.98,-11.25,.105,nickel)
      for(const y of [.22,1.94])pipe(a,y,-11.25,a,y+.29,-11.25,.19,iron)
    }
    box(x,.44,-11.34,2.14,.13,.59,iron)
    for(let j=0;j<4;j++)box(x,-.24+j*.14,-11.5,1.86,.07,.19,black)
    sign(x,2.19,-11.38,1.32,'HOT METAL',id,'#702815')
    haze(x,.67,-11,4.85,2.85,0xff4812,.97)
    haze(x,.67,-10.99,4.91,.89,0xff9a29,.56)
    haze(x,-.379,-9.77,2.7,7.5,0xff5318,.85,true)
  }
  function bank(x){
    for(let j=-1;j<=1;j++){
      const a=x+j*.78
      box(a,.78,-12.07,.75,2.34,.84,iron)
      box(a,.8,-11.63,.69,2.2,.07,teal)
      box(a,1.55,-11.57,.57,.43,.08,black)
      for(let k=0;k<4;k++){
        box(a,.01+.09*k,-11.58,.48,.043,.05,iron)
        light(a-.18+.12*k,1.43,-11.517,.045,.037,.05,r()<.3?0xff872f:0x60d5ba)
      }
      box(a,1.61,-11.515,.41,.115,.04,nickel)
      box(a+.235,.78,-11.54,.038,.38,.12,black)
      pipe(a,1.97,-12,a,2.98,-12,.095,steel)
    }
    box(x,1.98,-12.03,2.48,.095,1.06,black)
    sign(x,1.06,-11.508,.84,'415 VOLTS','!','#7a371a')
  }
  function tank(x,color){
    const z=-12.2
    pipe(x,-.11,z,x,2.24,z,1.22,color)
    pipe(x,2.24,z,x,2.42,z,.94,iron)
    pipe(x,2.39,z,x,2.99,z,.26,steel)
    pipe(x,-.39,z,x,-.09,z,1.04,iron)
    for(const y of [-.09,.19,1.83,2.21])pipe(x,y-.045,z,x,y+.045,z,1.29,steel)
    pipe(x,.73,z,x,.73,-11.27,.18,iron)
    place(rims,x,.73,-11.22,.53,.53,.5,rust)
    for(let i=0;i<3;i++)box(x,.73,-11.22,.51,.035,.045,rust,i*Math.PI/3)
    pipe(x,1.4,z,x,1.4,-11.46,.37,black)
    pipe(x,1.4,-11.48,x,1.4,-11.44,.29,nickel)
    box(x,1.43,-11.424,.014,.13,.016,black,r()-.5)
    for(let j=-3;j<=3;j++){
      const a=j*.56
      box(x+.115*Math.sin(a),1.4+.115*Math.cos(a),-11.425,.015,.038,.012,iron,-a)
    }
  }
  function ladder(x){
    for(const s of [-1,1]){
      box(x+s*.29,1.83,-11.02,.055,4.43,.078,ochre)
      for(const y of [.21,2.91])box(x+s*.29,y,-11.29,.063,.06,.56,steel)
    }
    for(let j=0;j<12;j++)pipe(x-.28,-.1+j*.29,-11.02,x+.28,-.1+j*.29,-11.02,.036,steel)
  }
  function drums(x){
    for(let i=0;i<3;i++){
      const a=x+(i-1)*.7,z=-11.88+r()*.29
      pipe(a,-.39,z,a,.57,z,.62,i===1?teal:rust)
      for(const y of [-.37,-.08,.25,.55])pipe(a,y-.02,z,a,y+.02,z,.645,iron)
      pipe(a+.16,.57,z,a+.16,.6,z,.081,nickel)
      box(a,.11,z+.302,.18,.12,.025,ochre)
    }
  }
  function rack(x){
    for(const s of [-1,1]){
      for(const z of [-12.53,-11.53])box(x+1.22*s,1.02,z,.08,2.82,.08,teal)
      brace(x+1.22*s,-.22,-12.5,x+1.22*s,2.28,-11.56,.054,steel)
      brace(x+1.22*s,-.22,-11.56,x+1.22*s,2.28,-12.5,.054,steel)
    }
    for(let j=0;j<4;j++){
      const y=-.25+j*.68
      box(x,y,-12.03,2.45,.065,1.04,iron)
      box(x,y,-11.5,2.47,.095,.078,ochre)
      const count=3+j
      for(let k=0;k<count;k++){
        if(j>0&&r()<.22)continue
        const w=2.3/count,a=x+(k-(count-1)/2)*w
        const z=-11.61-r()*.23,h=.22+r()*.33
        const tint=[teal,rust,steel,0x897657,iron][Math.floor(r()*5)]
        box(a,y+h/2+.04,z-.31,w-.06,h,.62,tint)
        box(a,y+h+.04,z-.31,w-.048,.046,.64,steel)
        box(a,y+h*.68,z+.006,w*.39,.071,.018,nickel)
        if(!j)for(const s of [-1,1])box(a+s*w*.31,y+h*.5+.04,z-.307,.041,h+.04,.64,iron)
      }
    }
  }
  function machineShop(){
    // Roll cabinets, overhead strip light, hanging spanners and bench drill.
    box(0,.54,-12.03,2.96,.13,1.21,0x906345)
    box(0,1.37,-12.52,2.9,1.57,.11,iron)
    box(0,2.16,-12.11,3,.09,.94,steel)
    light(0,2.09,-11.85,2.4,.04,.08,0xb7e6fd)
    haze(0,2.05,-11.69,4.1,1.81,0x73caff,.48)
    for(const a of [-1.03,.95]){
      box(a,.04,-12.08,.87,.85,1.06,black)
      for(let j=0;j<5;j++){
        box(a,-.25+j*.156,-11.53,.82,.139,.065,teal)
        box(a,-.21+j*.156,-11.48,.66,.034,.034,nickel)
      }
    }
    for(let i=0;i<7;i++){
      const x=-.49+i*.16,len=.62-i*.046
      box(x,1.76-len*.5,-12.39,.043,len,.04,nickel)
      place(rims,x,1.76,-12.39,.115,.115,.29,nickel)
      for(const s of [-1,1])box(x+.035*s,1.76-len,-12.39,.027,.095,.04,nickel,.43*s)
    }
    for(let j=0;j<3;j++)place(rims,-1.02,1.39,-12.33+j*.06,.65,.65,.62,black)
    box(-1.02,1.74,-12.3,.075,.09,.41,ochre)
    box(-.96,.69,-11.81,.58,.15,.44,rust)
    for(const a of [-1.17,-.83])box(a,.8,-11.81,.09,.18,.4,steel)
    pipe(-1.37,.72,-11.81,-.57,.72,-11.81,.052,nickel)
    box(.96,.65,-11.92,.58,.09,.69,iron)
    pipe(.96,.65,-12.16,.96,1.68,-12.16,.105,nickel)
    box(.96,1.64,-11.96,.34,.29,.8,teal)
    box(.96,1.82,-11.96,.39,.12,.84,steel)
    pipe(.96,1.34,-11.71,.96,1.53,-11.71,.138,iron)
    pipe(.96,1.14,-11.71,.96,1.34,-11.71,.024,nickel)
    box(.96,.99,-11.92,.46,.056,.61,steel)
    for(let j=0;j<3;j++){
      const a=j*tau/3
      pipe(1.13,1.63,-11.82,1.32,1.63+.21*Math.sin(a),-11.82+.21*Math.cos(a),.027,ochre)
    }
  }
  for(let side=0;side<4;side++){
    frame.makeRotationY(side*Math.PI/2)
    const access=[null,-8.96,4.45,-9][side]
    gallery(side,access)
    if(access!==null)ladder(access)
    risers(-10.68);risers(10.68)
    for(const x of trenchLights){
      haze(x,-.373,-6.45,1.94,.91,0xff5017,.78,true)
      haze(x,-.372,-5.64,1.08,5.85,0xff5415,.49,true)
    }
    if(side===0){
      shutter(0,2.13)
      for(const s of [-1,1]){
        furnace(s*6,s<0?'01':'02')
        bank(s*3)
        risers(s*8.85)
        extractor(s*9)
      }
    }else if(side===1){
      extractor(3);extractor(-3)
      for(const x of [-.68,.68,2.33,3.67])tank(x,x<2?teal:rust)
      sign(1.5,3.58,-11.18,2.8,'AIR PLANT','B')
      bank(-3);bank(6);risers(-6)
      drums(8.85)
    }else if(side===2){
      shutter(0,5.54)
      sign(0,1.39,-12.2,2.98,'RECEIVING','03')
      bank(-6);risers(6)
      rack(8.86);drums(-8.8)
      sign(-6.4,6.48,-4,1.45,'SWL  10 T','!','#66351d')
    }else{
      sign(0,3.58,-11.18,2.7,'TOOL ROOM','C')
      bank(9);extractor(-6);risers(6)
      machineShop();rack(3);rack(-3);drums(-6)
    }
  }
  frame.identity()
  roof()
  group.add(signs.mesh())
  for(const {geo,mat,items} of [beams,pipes,rims,walls,lights,halos,skylights,shafts]){
    const o=new T.InstancedMesh(geo,mat,items.length)
    items.forEach(([m,c],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,c)})
    group.add(o)
  }
}

export function buildFoundry(scene){
  const group=new T.Group()
  group.rotation.y=.455
  scene.add(group)
  const basic=(color,extra={})=>new T.MeshBasicMaterial({color,...extra})
  const metal=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.53,metalness:.41,...extra})
  const mesh=(g,m,x,y,z)=>{
    const o=new T.Mesh(g,m);o.position.set(x,y,z);group.add(o);return o
  }
  const steel=metal(0x343940),dark=metal(0x17181a)
  const silver=metal(0x807c77), orange=basic(0xff7926)
  const glow=canvas(256,256),g=glow.createRadialGradient(128,128,0,128,128,128)
  for(const [n,a] of [[0,1],[.075,.73],[.24,.26],[.55,.06],[1,0]])g.addColorStop(n,`rgba(255,255,255,${a})`)
  glow.fillStyle=g;glow.fillRect(0,0,256,256)
  const fadeMap=mapOf(glow)
  const {map,emissiveMap}=floorMap()
  const floor=mesh(new T.PlaneGeometry(27,27),metal(0x596168,{
    map,bumpMap:map,bumpScale:.16,roughness:.57,emissiveMap,emissive:0xff9a40
  }),0,-.39,0)
  floor.rotation.x=-Math.PI/2
  const tile=turntable()
  mesh(new T.CylinderGeometry(3.51,3.57,.334,128),steel,0,-.207,0)
  mesh(new T.CylinderGeometry(3.536,3.536,.04,128),orange,0,-.236,0)
  mesh(new T.CylinderGeometry(3.52,3.52,.074,128),dark,0,-.046,0)
  const plate=mesh(new T.CircleGeometry(3.51,128),metal(0xd3d9dd,{map:tile,bumpMap:tile,bumpScale:.048,metalness:.38}),0,0,0)
  plate.rotation.x=-Math.PI/2
  plate.receiveShadow=true
  const bolts=new T.InstancedMesh(new T.CylinderGeometry(.043,.052,.036,6),silver,48)
  group.add(bolts)
  for(let i=0;i<48;i++){
    const a=i*tau/48
    bolts.setMatrixAt(i,new T.Matrix4().makeTranslation(3.186*Math.cos(a),.008,3.186*Math.sin(a)))
  }
  for(const [radius,thick,span] of [[3.31,.041,.41],[2.58,.011,.49]]){
    const ring=new T.InstancedMesh(new T.RingGeometry(radius,radius+thick,40,1,-span/2,span),orange,12)
    ring.position.y=.008;ring.rotation.x=-Math.PI/2
    for(let i=0;i<12;i++)ring.setMatrixAt(i,new T.Matrix4().makeRotationZ(i*tau/12))
    group.add(ring)
  }
  const ao=canvas(256,256)
  ao.filter='blur(8px)';ao.fillRect(36,36,184,184)
  const shadow=mesh(new T.PlaneGeometry(4.64,4.1),basic(0x020101,{transparent:true,depthWrite:false,opacity:.97,map:mapOf(ao)}),0,.018,0)
  shadow.rotation.x=-Math.PI/2
  buildHall(group,fadeMap)
  const spark=canvas(64,128)
  spark.scale(.5,1);spark.drawImage(glow.canvas,0,0,128,128)
  spark.fillStyle='#ffb445';spark.beginPath();spark.ellipse(64,64,9,22,0,0,tau);spark.fill()
  const motes=new T.InstancedMesh(new T.PlaneGeometry(1,1),basic(0xffffff,{map:mapOf(spark),transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending}),245)
  motes.frustumCulled=false
  group.add(motes)
  const sparks=Array.from({length:motes.count},(_,i)=>{
    motes.setColorAt(i,new T.Color(i%4?0xff5410:0xffad53).multiplyScalar(.24+r()*2.1))
    return {x:(r()-.5)*14,y:r()*6,z:r()*10-5,v:.18+r()*.6,s:.024+r()**3*.156}
  })
  const dummy=new T.Object3D()
  return (t,progress,angle)=>{
    shadow.rotation.z=angle-group.rotation.y
    shadow.material.opacity=.97*(1-progress**4)
    sparks.forEach(({x,y,z,v,s},i)=>{
      dummy.position.set(x+.35*Math.sin(t*v+i), (y+t*v)%6-.12,z)
      dummy.scale.set(s*.76,s*1.45,s)
      dummy.rotation.set(0,i*2.4,.51*Math.cos(t*v+i)+.4*Math.sin(t*2+i),'YXZ')
      dummy.updateMatrix();motes.setMatrixAt(i,dummy.matrix)
    })
    motes.instanceMatrix.needsUpdate=true
  }
}
