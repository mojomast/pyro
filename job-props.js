import * as T from 'three/webgpu'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {canvas,mapOf,seeded,weather,noise} from './surfaces.js'

const {PI,sin,cos}=Math, sides=[-1,1]
const black=0x151a22, steel=0x636f7a, red=0xff2617, yellow=0xffc525
const gold=new T.Color(2.25,1.12,.12)
const paint=[518,902,500,116], wrap=[1,1,1022,510], boards=[4,516,504,504]
const caution=[516,516,504,120], seal=[516,644,248,248], cloth=[772,644,248,248]

// The labels are printed into the same atlas as the paint, wood and canvas.
function finish(){
  const c=canvas(1024,1024),r=seeded(711)
  const ink='#161b23',cream='#fff6d9'
  function rect(color,...bounds){
    c.fillStyle=color;c.fillRect(...bounds)
  }
  function text(label,x,y,size,width,color=cream){
    c.fillStyle=color;c.font=`900 ${size}px Arial`;c.textAlign='center'
    c.fillText(label,x,y,width)
  }
  function stripe(x,y,w,h,step){
    c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
    rect('#ffcf1c',x,y,w,h)
    c.transform(1,0,-.64,1,x,y)
    for(let i=0;i<w+h;i+=step)rect(ink,i,0,step*.47,h)
    c.restore()
  }
  function flame(x,y,scale){
    c.save();c.translate(x,y);c.scale(scale,scale)
    c.save();c.rotate(PI/4)
    rect(cream,-75,-75,150,150);rect(ink,-68,-68,136,136)
    rect('#ef3218',-64,-64,128,128);c.restore()
    c.fillStyle=cream;c.beginPath();c.moveTo(-5,39)
    c.bezierCurveTo(-55,27,-34,-6,-32,-21)
    c.quadraticCurveTo(-27,-9,-20,-7)
    c.bezierCurveTo(-19,-26,5,-38,-7,-63)
    c.quadraticCurveTo(23,-46,16,-15)
    c.quadraticCurveTo(27,-22,27,-32)
    c.bezierCurveTo(42,-1,49,28,9,39)
    c.quadraticCurveTo(21,25,0,1)
    c.quadraticCurveTo(-16,25,-5,39);c.fill()
    rect(cream,-35,42,70,5);c.restore()
  }
  rect('#edeae2',0,0,1024,1024)
  rect('#ff2115',0,0,1024,512)
  stripe(0,16,1024,62,64);stripe(0,433,1024,35,64)
  for(const x of [0,512,1024]){
    flame(x,193,.94)
    text('LPG',x,351,85,205)
    text('FLAMMABLE GAS',x,386,25,213)
  }
  for(const x of [256,768]){
    rect(ink,x-92,180,184,108)
    text('UN 1075',x,227,41,161);text('2.1   /   26 BAR',x,266,24,163)
    for(let i=-8;i<=8;i++)rect(cream,x+i*10,298,4,i%4?10:21)
  }
  for(let j=0;j<6;j++){
    const y=512+j*85
    rect(`hsl(31 56% ${52+r()*13}%)`,0,y,512,86)
    for(let i=0;i<260;i++)rect(r()<.5?'#44220d33':'#ffe3ac30',r()*512,y+r()*84,r()**2*125,1+r())
    rect('#542d18',0,y,512,4);rect('#ffda95',0,y+4,512,2)
  }
  flame(256,737,1.28)
  rect(ink,119,875,274,47);text('FLAMMABLE',256,911,38,249)
  stripe(512,512,512,128,128)
  rect('#222730',512,640,256,256)
  for(const radius of [114,99]){
    c.beginPath();c.arc(640,768,radius,0,2*PI)
    c.strokeStyle='#ffcc4a';c.lineWidth=radius===114?10:3;c.stroke()
  }
  text('$',640,826,166,145,'#ffdc63')
  rect('#e7cb92',768,640,256,256)
  for(let i=0;i<256;i+=4){
    rect('#65472242',768+i,640,1,256);rect('#79553047',768,640+i,256,2)
  }
  for(const x of [808,962]){
    rect('#464836',x,640,18,256);rect('#9c4426',x+22,640,5,256)
  }
  for(let i=0;i<3400;i++){
    rect(r()<.5?'#31251744':'#fff5cb66',r()*1024,r()*1024,1+14*r()**5,r()*2)
  }
  weather(c,.42)
  return mapOf(c)
}

// Bake local transforms, colours and atlas coordinates once per shape.
function assembly(){
  const parts=[]
  function add(g,color,x,y,z,[u,v,w,h]=paint){
    const {uv}=g.attributes,tint=new T.Color(color)
    const colors=new T.BufferAttribute(new Float32Array(uv.count*3),3)
    for(let i=0;i<uv.count;i++){
      colors.setXYZ(i,tint.r,tint.g,tint.b)
      uv.setXY(i,(u+w*uv.getX(i))/1024,1-(v+h*(1-uv.getY(i)))/1024)
    }
    if(!g.index)g.setIndex(Array.from({length:uv.count},(_,i)=>i))
    g.setAttribute('color',colors)
    parts.push(g.translate(x,y,z))
  }
  function box(color,x,y,z,w,h,d,radius=0){
    add(radius?new RoundedBoxGeometry(w,h,d,1,radius):new T.BoxGeometry(w,h,d),color,x,y,z)
  }
  function tube(color,x,y,z,r,h,n=16,front=false){
    const g=new T.CylinderGeometry(r,r,h,n)
    if(front)g.rotateX(PI/2)
    add(g,color,x,y,z)
  }
  return {add,box,tube,merge:()=>mergeGeometries(parts)}
}

function tank(){
  const {add,tube,box,merge}=assembly()
  const shell=new T.CylinderGeometry(.395,.395,1.18,40,1,true,-PI)
  add(shell,new T.Color(1.65,1,1),0,-.155,0,wrap)
  const profile=[[0,-.9],[.28,-.9],[.362,-.844],[.391,-.802],[.395,-.745],
    [.395,.435],[.387,.488],[.357,.542],[.3,.582],[.21,.62],[.126,.632],[0,.632]]
  for(const points of [profile.slice(0,5),profile.slice(5)]){
    add(new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),40),new T.Color(1.64,.022,.008),0,0,0)
  }
  tube(black,0,-.892,0,.374,.096,32)
  tube(steel,0,-.858,0,.38,.021,32)
  for(const y of [-.744,.433]){
    tube(0x9d100d,0,y,0,.405,.029,40)
    tube(red,0,y+.009,0,.409,.013,40)
  }
  // Brass valve, protective roll hoop, handwheel and forward pressure dial.
  tube(black,0,.642,0,.15,.048)
  tube(0xd18b36,0,.727,0,.075,.143,8)
  tube(steel,0,.833,0,.03,.09)
  for(const s of sides){
    box(red,s*.276,.711,-.067,.051,.31,.099,.014)
    add(new T.CylinderGeometry(.044,.044,.14,8).rotateZ(PI/2),yellow,s*.126,.735,0)
  }
  add(new T.TorusGeometry(.286,.026,7,32).rotateX(PI/2),red,0,.86,-.067)
  add(new T.TorusGeometry(.112,.017,6,20).rotateX(PI/2),black,0,.914,0)
  box(steel,0,.909,0,.227,.028,.026);box(steel,0,.909,0,.026,.029,.227)
  tube(yellow,0,.909,0,.033,.056,6)
  tube(steel,0,.746,.104,.037,.13,8,true)
  tube(black,0,.746,.194,.103,.071,24,true)
  tube(0xfff6df,0,.746,.231,.088,.009,24,true)
  for(let i=-4;i<=4;i++){
    const a=i*.52
    add(new T.BoxGeometry(.006,.018,.004).rotateZ(a),i<-2?red:black,-sin(a)*.071,.746+cos(a)*.071,.237)
  }
  add(new T.BoxGeometry(.012,.085,.006).rotateZ(-.83),red,.017,.762,.241)
  tube(black,0,.746,.246,.015,.008,8,true)
  return merge()
}

function crate(){
  const {add,box,tube,merge}=assembly()
  add(new T.BoxGeometry(.78,.86,.78),0xffffff,0,0,0,boards)
  for(const s of sides){
    box(0xd39452,0,.415*s,0,.836,.086,.836,.009)
    box(0x41403e,.253*s,0,0,.043,.92,.801)
    box(0x41403e,0,0,.253*s,.801,.919,.043)
    for(const k of sides){
      box(0xb9763d,.355*s,0,.355*k,.125,.76,.125,.008)
      for(const y of [-.413,.413])tube(steel,.337*s,y,.419*k,.018,.012,6,true)
    }
  }
  return merge()
}

function sandbags(){
  const {add,merge}=assembly()
  const power=(x,n)=>Math.sign(x)*Math.abs(x)**n
  for(let layer=0;layer<4;layer++)for(const s of sides){
    const g=new T.SphereGeometry(1,24,12),p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const x=power(p.getX(i),.49),y=power(p.getY(i),.62),z=power(p.getZ(i),.57)
      const pleats=.009*sin(x*21+s*layer)*cos(z*9)
      p.setXYZ(i,.425*x,.129*y*(1-.43*x**6)+pleats,
        (.211-.022*x**4+pleats)*z+s*.202)
    }
    g.computeVertexNormals()
    g.rotateY(layer*PI/2+.055*sin(layer+s))
    add(g,s>0?0xfff5d7:0xdec89e,0,-.33+.22*layer,0,cloth)
  }
  return merge()
}

function safe(open){
  const {add,box,merge}=assembly()
  for(const s of sides){
    box(black,.368*s,0,-.042,.096,1.09,.742,.018)
    box(black,0,.49*s,-.042,.672,.116,.74)
    box(gold,0,.479*s,-.038,.847,.052,.768,.009)
    box(gold,.345*s,0,.328,.054,.937,.035)
    box(black,.293*s,-.551,-.05,.16,.058,.642)
    add(new T.PlaneGeometry(.409,.409).rotateY(s*PI/2),gold,.418*s,0,-.028,seal)
  }
  box(0x0d1014,0,0,-.362,.66,.89,.102)
  add(new T.PlaneGeometry(.36,.36).rotateX(-PI/2),gold,0,.55,-.04,seal)
  if(open){
    box(steel,0,0,-.036,.646,.036,.708)
    for(const y of [-.37,.085])for(let j=0;j<3;j++)for(let i=0;i<3-j;i++){
      const bar=new RoundedBoxGeometry(.183,.105,.403,1,.014)
      const p=bar.attributes.position
      for(let k=0;k<p.count;k++)p.setX(k,p.getX(k)*(1-p.getY(k)*2.7))
      bar.computeVertexNormals()
      add(bar,new T.Color(4,1.94,.085),.199*(i-1+j/2),y+.108*j,.115+.015*sin(i+j))
    }
  }
  const door=assembly()
  door.box(0x262d39,0,0,.372,.649,.856,.095,.023)
  for(const s of sides){
    door.box(gold,0,s*.383,.421,.592,.021,.016)
    door.box(gold,s*.289,0,.421,.02,.745,.016)
    door.tube(gold,.333,.262*s,.393,.037,.145,10)
    door.tube(steel,.234*s,.328,.426,.015,.017,8,true)
    if(open)door.add(new T.CylinderGeometry(.034,.034,.11,10).rotateZ(PI/2),steel,-.334,s*.239,.361)
  }
  door.add(new T.PlaneGeometry(.278,.278),gold,0,.2,.424,seal)
  door.tube(black,0,-.123,.423,.178,.035,24,true)
  door.add(new T.TorusGeometry(.143,.018,7,24),gold,0,-.123,.473)
  for(let i=0;i<3;i++){
    const a=i*PI/3
    door.add(new T.BoxGeometry(.28,.021,.024).rotateZ(a),gold,0,-.123,.47)
  }
  door.tube(gold,0,-.123,.465,.057,.077,12,true)
  door.tube(black,0,-.123,.505,.023,.008,8,true)
  const panel=door.merge()
  if(open)panel.translate(-.333,0,-.393).rotateY(1.84).translate(.333,0,.393)
  return mergeGeometries([merge(),panel])
}

function bands(){
  const {add,box,merge}=assembly()
  for(const s of sides){
    box(yellow,0,.266*s,0,1.05,.06,1.05)
    box(black,0,.174*s,0,1.065,.063,1.065)
    add(new T.PlaneGeometry(1.06,.288).rotateY(s*PI/2),gold,.53*s,0,0,caution)
    add(new T.PlaneGeometry(1.06,.288).rotateY(s>0?0:PI),gold,0,0,.53*s,caution)
  }
  return merge()
}

function extraction(map){
  const {add,merge}=assembly()
  const teal=new T.Color(.018,1.35,1.09)
  for(let i=0;i<4;i++){
    const a=i*PI/2,span=i%2?7.25:8.2,edge=i%2?8.2:7.25
    function mark(g,x,z){
      add(g.rotateX(-PI/2).translate(x,0,z).rotateY(a),teal,0,0,0)
    }
    mark(new T.PlaneGeometry(2*span+(i%2?-.13:.13),.13),0,edge)
    for(let k=-3;k<=3;k++){
      const x=k*span/3.6
      mark(new T.PlaneGeometry(1.25,.046),x,edge-.15)
      for(const s of sides)for(const offset of [.31,.61]){
        const g=new T.PlaneGeometry(.422,.139)
        const p=g.attributes.position
        for(let j=0;j<p.count;j++)p.setY(j,p.getY(j)+p.getX(j)*.52*s)
        mark(g,.211*s+x,edge+offset)
      }
    }
  }
  const mesh=new T.Mesh(merge(),new T.MeshStandardMaterial({
    map,vertexColors:true,roughness:.94,emissive:0x05665e,polygonOffset:true,polygonOffsetFactor:-1
  }))
  mesh.receiveShadow=true
  return mesh
}

// Two instanced layers: soot stays at the detonation site, soft shadows
// track the projected footprint of cargo even as it tumbles.
function footprints(scene,soot,capacity){
  const ctx=canvas(128,128),img=ctx.createImageData(128,128)
  for(let i=0;i<128*128;i++){
    const x=i%128-64,y=(i>>7)-64,r=Math.hypot(x,y)/64
    const grain=noise(x*.09,y*.09)*.6+noise(x*.38,y*.38)*.4
    const edge=soot?r+.43*(grain-.5):(Math.abs(x/64)**4+Math.abs(y/64)**4)**.25
    const a=T.MathUtils.smoothstep(1-edge,0,soot ? .84 : .53)
    img.data.set([255,255,255,255*a*(soot ? .96-.43*grain : .76)],4*i)
  }
  ctx.putImageData(img,0,0)
  const mesh=new T.InstancedMesh(new T.PlaneGeometry().rotateX(-PI/2),
    new T.MeshBasicMaterial({map:mapOf(ctx),color:soot?0x140e0a:0x060916,transparent:true,depthWrite:false}),capacity)
  mesh.name=soot?'Blast residue':'Cargo occlusion'
  mesh.count=0;mesh.frustumCulled=false
  scene.add(mesh)
  return mesh
}

export function jobProps(scene){
  const map=finish(),geometry={cell:tank(),fuel:crate(),sand:sandbags(),safe:safe(false),open:safe(true)}
  const material=(roughness,metalness)=>new T.MeshStandardMaterial({map,vertexColors:true,roughness,metalness})
  const floor=extraction(map),trim=bands(),bandMaterial=material(.56,.12)
  const hardware=material(.36,.34),fabric=material(.97,0)
  const pickables=[],pool=[],posts=[],yaw=new T.Quaternion(),up=new T.Vector3(0,1,0)
  const temp=new T.Object3D(),tint=new T.Color()
  const shadows=footprints(scene,false,128),marks=footprints(scene,true,24)
  function scorch(position,radius){
    if(marks.count>=marks.instanceMatrix.count||position.y>radius)return
    temp.position.set(position.x,-.008,position.z)
    temp.rotation.set(0,marks.count*2.4,0)
    temp.scale.set(radius*1.5,1,radius*1.35)
    temp.updateMatrix()
    marks.setMatrixAt(marks.count++,temp.matrix)
    marks.instanceMatrix.needsUpdate=true
  }
  let markers
  scene.add(floor)

  function reset(job){
    const {site}=job
    marks.count=0
    yaw.setFromAxisAngle(up,site.yaw||0)
    floor.position.set(site.x,-.005,site.z)
    floor.quaternion.copy(yaw)
    pickables.length=posts.length=0
    for(const mesh of pool){
      mesh.visible=false
      mesh.userData.part=null
    }
    for(const p of job.parts){
      if(p.role==='support')posts.push(p)
      if(!p.extra)continue
      let mesh=pool.find(m=>!m.visible&&m.name===p.role)
      if(!mesh){
        const mat=p.role==='cell'?material(.32,.18):p.role==='fuel'?material(.86,.04):p.role==='safe'?hardware:fabric
        mesh=new T.Mesh(geometry[p.role],mat)
        mesh.name=p.role
        mesh.castShadow=mesh.receiveShadow=true
        pool.push(mesh);scene.add(mesh)
      }
      mesh.visible=true
      mesh.userData.part=p
      pickables.push(mesh)
    }
    if(!markers||markers.instanceMatrix.count<posts.length){
      if(markers){scene.remove(markers);markers.dispose()}
      markers=new T.InstancedMesh(trim,bandMaterial,Math.max(8,posts.length))
      markers.receiveShadow=true;markers.frustumCulled=false
      scene.add(markers)
    }
    update(job)
  }

  function place(mesh,p){
    mesh.position.copy(p.loose?p.body.interpolatedPosition:p)
    // Cannon exposes public components; Three's multiply expects a Three quaternion.
    if(p.loose)mesh.quaternion.copy(p.body.interpolatedQuaternion).multiply(yaw)
    else mesh.quaternion.copy(yaw)
  }
  function update(job){
    shadows.count=0
    for(const p of job.parts){
      if(p.dead||(!p.extra&&!p.loose&&p.minY>.18)||shadows.count>=128)continue
      const bounds=p.loose?p.body.aabb:p
      const height=p.loose?bounds.lowerBound.y:p.minY
      if(height>.95)continue
      const w=p.loose?bounds.upperBound.x-bounds.lowerBound.x:p.maxX-p.minX
      const d=p.loose?bounds.upperBound.z-bounds.lowerBound.z:p.maxZ-p.minZ
      const pos=p.loose?p.body.interpolatedPosition:p
      temp.position.set(pos.x,-.007,pos.z)
      temp.rotation.set(0,0,0)
      const spread=.63*(1-Math.max(0,height))
      temp.scale.set(w+spread,1,d+spread)
      temp.updateMatrix()
      shadows.setMatrixAt(shadows.count++,temp.matrix)
    }
    shadows.instanceMatrix.needsUpdate=true
    for(const mesh of pickables){
      const p=mesh.userData.part
      mesh.visible=!p.dead
      if(p.dead)continue
      place(mesh,p)
      mesh.updateMatrixWorld()
      if(p.role==='safe')mesh.geometry=p.cracked?geometry.open:geometry.safe
      if(p.role==='cell'||p.role==='fuel'){
        const mat=mesh.material
        mat.color.setScalar((1-.86*p.consumed)*(1-.27*p.wet))
        const heat=p.vent ? .8+.48*sin(job.s.time*22) : p.heat*.39
        mat.emissive.setRGB(heat,.063*heat,.004*heat)
      }
    }
    markers.count=0
    for(const p of posts){
      if(p.dead)continue
      place(temp,p)
      temp.translateY(p.minY-p.y+1.36)
      temp.scale.set(p.maxX-p.minX,1,p.maxZ-p.minZ)
      temp.updateMatrix()
      const i=markers.count++
      markers.setMatrixAt(i,temp.matrix)
      markers.setColorAt(i,tint.setRGB(1,1-.79*p.cut,1-.91*p.cut))
    }
    if(markers.count)markers.instanceMatrix.needsUpdate=markers.instanceColor.needsUpdate=true
  }
  return {reset,update,pickables,scorch}
}
