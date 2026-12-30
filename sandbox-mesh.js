import * as T from 'three/webgpu'
import {attribute, bumpMap, mix, normalView, positionViewDirection, smoothstep, texture, vec3, uniform} from 'three/tsl'
import {noise, seeded} from './surfaces.js'

const {sin, cos, PI, abs, hypot, min, max} = Math
const capacity = 21 * 15 * 6
const clamp = T.MathUtils.clamp
const [PLAIN, WOOD, CUT, BARK, HAY, FELT, CORK, COAL, ROCK, EARTH, METAL, ICE, WATER, PAGES, LEAF, GRIT] =
  Array.from({length:16}, (_, i) => i)

// Distance to the boundary between the two closest grains. Used for crushed
// cork, fracture lines in ice and glowing edges on pieces of charcoal.
function fracture(x, y) {
  let a = 9, b = 9
  for (let j = Math.floor(y)-1; j <= Math.floor(y)+1; ++j) {
    for (let i = Math.floor(x)-1; i <= Math.floor(x)+1; ++i) {
      const d = (x-i-noise(i,j))**2 + (y-j-noise(j+31,i))**2
      if (d < a) { b = a; a = d }
      else if (d < b) b = d
    }
  }
  return Math.sqrt(b) - Math.sqrt(a)
}

// Shared linear data atlas: surface relief/albedo, oxidation mask, mineral
// inclusions. Inset the UVs to leave a gutter for mip filtering.
function makeAtlas() {
  const size = 512, data = new Uint8Array(size*size*4), random = seeded(274)
  for (let y = 0, p = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const tile = (x>>7) + (y>>7)*4
    const u = clamp(((x&127)-5)/117,0,1), v = clamp(((y&127)-5)/117,0,1)
    const grain = random()-.5, n = noise(u*5,v*5)-.5, f = noise(u*29,v*29)-.5
    let h = .69 + grain*.04 + n*.04, white = 0, seam = 0
    switch (tile) {
      case WOOD: {
        const d = hypot((u-.68)*2,v-.42)
        const t = v + n*.07 - (v-.42)*max(0,1-d*3)**2
        h += (noise(7*u,t*110)-.5)*.38 - .24*abs(sin(t*43+n))**12 - .4*max(0,1-d*12)
        break
      }
      case CUT: {
        const r = hypot(u-.48,v-.53) + n*.049 + f*.009
        const angle = Math.atan2(v-.53,u-.48) + f*.09
        h += .13*sin(47*r) - .32*abs(cos(48*r))**8 + grain*.14
        if (r>.25 && abs(sin(angle*1.5+1))<.046) h *= .44
        break
      }
      case BARK: {
        const ridge = noise((u+n*.046)*27, v*4)
        h += .78*(ridge-.5) + .32*f + .25*grain - (ridge<.23 ? .21 : 0)
        break
      }
      case HAY:
        h += .56*(noise(u*7,v*95+n*3)-.5)+grain*.2
        break
      case FELT:
        h += grain*.29+n*.18 + .1*sin(72*u+f*5)*sin(v*92+n*6)
        break
      case CORK:
        h += (noise(u*19,v*19)-.5)*.47 + grain*.29 - (fracture(u*13,v*13)<.08 ? .21 : 0)
        break
      case COAL:
        seam = max(0, 1-fracture(u*5+n*.6,v*7+f*.34)*9)
        h += n*.51 + f*.42 + grain*.28 - seam*.53
        break
      case ROCK:
        h += n*.36 + f*.3 + grain*.32 + .13*sin(v*34+n*9+f)
        break
      case EARTH:
        h += n*.21+f*.21+grain*.32-(grain<-.46 ? .27 : 0)
        break
      case METAL:
        h += (noise(u*2,v*110)-.5)*.19 + .075*f + .08*n
        break
      case ICE: {
        const d = fracture(u*2+n*.4,v*3+n*.25+f*.065)
        white = max(0,1-d*31)*.9 + max(0,f+n-.25)*.65
        h += white*.25 + n*.22
        break
      }
      case WATER:
        h += .069*sin(u*15+v*28+n*4) + .12*n
        white = max(0,1-fracture(3*u+n*.85,4*v+n*.89+f*.12)*16)*max(0,.15+n)
        break
      case PAGES:
        h += (noise(1,v*54)-.5)*.4 - .19*max(0,cos(113*v+n))**6
        break
      case LEAF:
        white = abs(v-.5)<.018 ? .36 : .12*max(0,cos(u*39-abs(v-.5)*12))**8
        h += n*.33 + f*.21
        break
      case GRIT:
        h += grain*.49 + n*.19 + .08*sin(u*12+v*28+n*4)
        break
    }
    data[p++] = clamp(h*255,0,255)
    const oxidation = tile===COAL ? .24+n*.55+f*.28+seam*.84 : .46+n*.58+f*.36
    data[p++] = clamp((oxidation+grain*.1)*255,0,255)
    data[p++] = white*255
    data[p++] = 255
  }
  const map = new T.DataTexture(data,size,size)
  map.generateMipmaps = true
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

function finish(map, transparent, viewer) {
  const mat = new T.MeshStandardNodeMaterial({transparent, depthWrite:!transparent})
  const state = attribute('sampleState','vec4') // heat emission, water, char, brightness
  const surface = attribute('finish','vec3') // roughness, metalness, opacity
  const ink = texture(map)
  const shade = attribute('color','vec3').mul(state.w).mul(ink.r.mul(1.47))
  const tint = mix(shade,vec3(.86,.96,1),ink.b)
  const carbon = smoothstep(.52,1.03,state.z.mul(1.1).add(ink.g.mul(.51)))
  const dry = mix(tint,vec3(.026,.021,.018).mul(ink.r),carbon)
  mat.colorNode = dry.mul(state.y.mul(.48).oneMinus())
  mat.roughnessNode = mix(surface.x,state.y.mul(.09).add(.08),state.y)
  mat.metalnessNode = surface.y
  mat.normalNode = bumpMap(ink, surface.x.mul(.95))
  const hot = state.x.mul(ink.g.pow(4).mul(3.7).add(.021))
  mat.emissiveNode = vec3(2.9,.33,.012).mul(hot).add(vec3(.63,.43,.09).mul(hot.pow(2)))
  const facing = normalView.dot(positionViewDirection).abs()
  if (transparent) {
    const rim = facing.oneMinus().pow(3)
    mat.opacityNode = surface.z.add(rim.mul(.33)).add(ink.b.mul(.42)).min(1)
    mat.emissiveNode = mat.emissiveNode.add(vec3(.29,.55,.64).mul(rim.add(ink.b.mul(.55))))
  } else {
    // Soft strip reflection along the pipes, also visible without an environment map.
    const strip = smoothstep(.01,.09,facing.sub(.82).abs()).oneMinus()
    mat.emissiveNode = mat.emissiveNode.add(tint.mul(surface.y).mul(strip.mul(.68).add(.12)))
  }
  // Inspect mode uses normalized sample heat, independent of how brightly
  // a material glows in visible light. Keep the surface texture legible.
  const warm=mix(vec3(.02,.065,.24),vec3(.82,.035,.009),smoothstep(.01,.48,state.x))
  const thermal=mix(warm,vec3(1,.94,.4),smoothstep(.45,1,state.x))
  mat.colorNode=mat.colorNode.mul(viewer.mul(.93).oneMinus())
  mat.emissiveNode=mix(mat.emissiveNode,thermal.mul(ink.r.add(.45)),viewer)
  if(transparent)mat.opacityNode=mix(mat.opacityNode,1,viewer)
  return mat
}

// Move the outer two rings of a subdivided cuboid onto a fillet. Shared
// positions on adjacent faces get identical normals, including at the corners.
function block(w,h,d,r,steps=3) {
  if (!r) return new T.BoxGeometry(w,h,d)
  const g = new T.BoxGeometry(1,1,1,steps,steps,steps)
  const {position,normal,uv} = g.attributes
  const p = new T.Vector3(), n = new T.Vector3(), size = [w,h,d]
  for (let i=0; i<position.count; ++i) {
    p.fromBufferAttribute(position,i)
    n.fromBufferAttribute(normal,i)
    const axis = n.x ? 0 : n.y ? 1 : 2
    for (let a=0; a<3; ++a) {
      const value = p.getComponent(a)
      const outer = abs(value)>.499
      const t = outer ? Math.sign(value) : value*2*steps/(steps-2)
      p.setComponent(a, t*(size[a]/2-r))
      n.setComponent(a, outer ? Math.sign(t) : 0)
    }
    n.normalize()
    p.addScaledVector(n,r)
    position.setXYZ(i,p.x,p.y,p.z)
    normal.setXYZ(i,n.x,n.y,n.z)
    uv.setXY(i,(axis===0?p.z/d:p.x/w)+.5,(axis===1?p.z/d:p.y/h)+.5)
  }
  return g
}

function deform(g, warp) {
  const a = g.attributes.position, p = new T.Vector3()
  for (let i=0; i<a.count; ++i) {
    warp(p.fromBufferAttribute(a,i))
    a.setXYZ(i,p.x,p.y,p.z)
  }
  g.computeVertexNormals()
  return g
}

function lathe(profile, segments=24) {
  return new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)), segments)
}

// Merge all parts of a model once. Their transforms, grain direction, cavity
// shading, palette and roughness are baked into a single indexed mesh.
function sample(kind, palette) {
  const random = seeded(517 + kind.length*7), jitter = (s=1) => (random()-.5)*s
  const vertices = [], normals = [], colors = [], uvs = [], indices = [], finishes = []
  const rgb = new T.Color(), p = new T.Vector3(), n = new T.Vector3()
  const tint = (hex,amount=.25) => new T.Color(hex).lerp(new T.Color(palette ?? hex),amount)
  let rough = .79, metal = 0, alpha = 1

  function add(g, x,y,z, color, tile=PLAIN, rotation, detail) {
    const {position,normal,uv} = g.attributes
    const start = vertices.length/3
    const q = rotation ? new T.Quaternion().setFromEuler(new T.Euler(...rotation)) : null
    const value = .98+jitter(.16), flip = (start%7)<3
    for (let i=0; i<position.count; ++i) {
      p.fromBufferAttribute(position,i)
      n.fromBufferAttribute(normal,i)
      rgb.set(color)
      const u=flip?1-uv.getX(i):uv.getX(i), v=uv.getY(i)
      const face = detail ? detail(p,n,rgb,i) ?? tile : tile
      if (q) { p.applyQuaternion(q); n.applyQuaternion(q) }
      const px=x+p.x, py=y+p.y, pz=z+p.z
      const depth = max(abs(px),abs(pz),py)
      const ao = (.69+.31*clamp(.5+py,0,1)) * (.62+.38*clamp(depth*2.45,0,1))
      rgb.multiplyScalar(value*ao)
      vertices.push(px,py,pz)
      normals.push(n.x,n.y,n.z)
      colors.push(rgb.r,rgb.g,rgb.b)
      uvs.push(((face%4)*128+5.5+117*clamp(u,0,1))/512,
        (Math.floor(face/4)*128+5.5+117*clamp(v,0,1))/512)
      finishes.push(rough,metal,alpha)
    }
    if (g.index) for (const i of g.index.array) indices.push(start+i)
    else for (let i=0; i<position.count; ++i) indices.push(start+i)
  }

  function lump(x,y,z,w,h,d,color,tile,level=0) {
    const g=new T.IcosahedronGeometry(1,level)
    const seed = random()*50
    deform(g,p=>p.multiplyScalar(.84+noise(seed+p.x*2+p.y,p.z*2)*.27))
    g.scale(w,h,d)
    add(g,x,y,z,color,tile,[jitter(.3),jitter(PI),jitter(.3)])
  }

  function band(z, color, width=.035, cross=false) {
    const g=block(.973,.978,width,.009)
    add(g,cross?z:0,0,cross?0:z,color,HAY,cross?[0,PI/2,0]:null)
  }

  switch (kind) {
    case 'pine': {
      const honey = tint(0xffc580)
      for (let i=0; i<9; ++i) {
        const row = Math.floor(i/3), r=.163+jitter(.022)
        const log = new T.CylinderGeometry(r*.94,r,.91+jitter(.075),13,1)
        const seed = random()*12
        deform(log,p=> {
          const k=.92+noise(seed+p.x*13,p.z*13)*.15
          p.x*=k; p.z*=k
        })
        add(log,(i%3-1)*.314+jitter(.021),(row-1)*.31,jitter(.046),
          tint(i%2?0x854726:0x99552c,.2),BARK,[PI/2+jitter(.044),random()*PI,jitter(.034)],
          (p,n,c)=>{
            if (abs(n.y)>.9) {
              c.copy(honey)
              if (hypot(p.x,p.z)>r*.78) c.multiplyScalar(.72)
              return CUT
            }
          })
      }
      break
    }
    case 'oak':
      for (let i=0; i<6; ++i) {
        const g=block(.954+jitter(.033),.31,.463,.026)
        add(g,jitter(.016),(Math.floor(i/2)-1)*.32,(i%2-.5)*.475,
          tint(i%3?0xb26b38:0xda904c),WOOD,[0,jitter(.028),0],
          (p,n,c,i)=>{
            if (i<32) { c.multiplyScalar(.8); return CUT }
          })
      }
      break
    case 'bark':
      for (let i=0; i<5; ++i) {
        const slab = deform(block(.91,.17,.88,.035,6),p=>{
          p.y+=.13*p.x*p.x+.066*(noise(p.z*5+i,p.x*9)-.5)
          p.z+=.064*(noise(p.x*15,i)-.5)
        })
        add(slab,jitter(.038),(i-2)*.179,jitter(.036),tint(i%2?0x683b23:0x875234),BARK,
          [jitter(.04),jitter(.09),0],(p,n,c)=>{ if(n.y<.3) c.multiplyScalar(.55) })
      }
      for(let i=0;i<9;i++)
        add(block(.08,.051,.53+random()*.31,.021),(i-4)*.099,.456,jitter(.082),
          i%2?0x48291a:0x633a23,BARK,[0,jitter(.07),jitter(.4)])
      break
    case 'twigs': {
      for(let i=0;i<39;i++) {
        const a=i*2.4, r=.066*Math.sqrt(i), radius=.057+jitter(.028)
        add(new T.CylinderGeometry(radius*.78,radius,.91+jitter(.13),7),
          r*cos(a),r*sin(a),jitter(.042),tint(i%3?0x734124:0xac703b),BARK,
          [PI/2+jitter(.16),jitter(PI),jitter(.17)],
          (p,n,c)=>{ if(abs(n.y)>.9) { c.set(0xe6ab68); return CUT } })
      }
      for(const z of [-.26,.23]) for(const offset of [-.02,.016])
        add(new T.TorusGeometry(.45,.021,5,21),0,0,z+offset,0xd9ad71,HAY,[0,.064,.1])
      break
    }
    case 'leaves': {
      const foliage = [0x758635,0x94a640,0x4d702c,0xb9a33b,0x607d2d].map(c=>tint(c))
      add(block(.79,.78,.8,.18),0,-.03,0,tint(0x394c21),LEAF)
      // Folded blades with a raised midrib, distributed over the five exposed faces.
      for(let i=0;i<96;i++) {
        const blade = deform(new T.PlaneGeometry(.36+jitter(.13),.174+jitter(.065),4,2),p=>{
          p.y*=max(.04,1-(p.x/.175)**2)
          p.z=.026-abs(p.y)*.55-p.x*p.x*.93
        })
        const face=i%6, a=face*PI/2, t=jitter(.73)
        const top=face>=4
        const rotation = top ? [-PI/2+jitter(.5),jitter(.48),random()*PI]
          : [jitter(.49),a+jitter(.53),random()*PI]
        const r=.409+jitter(.084)
        add(blade,top?t:r*sin(a)+t*cos(a),top?r:jitter(.78),top?jitter(.72):r*cos(a)-t*sin(a),
          foliage[i%5],LEAF,rotation)
      }
      break
    }
    case 'straw':
      add(block(.89,.91,.92,.081),0,0,0,tint(0xd4a334),HAY,[0,PI/2,0])
      for (let i=0;i<84;i++) {
        const a=i%4, t=jitter(.89), r=.45+jitter(.029)
        const x=a<2?t:(a===2?r:-r), y=a<2?(a===0?r:-r):t
        add(new T.CylinderGeometry(.015,.021,.905+jitter(.097),5),x,y,jitter(.026),
          tint([0xffdb73,0xdca235,0x9a6427][i%3]),HAY,[PI/2+jitter(.04),0,jitter(.085)])
      }
      band(-.26,0x7b4829,.045); band(.26,0x7b4829,.045)
      break
    case 'paper':
      for (let i=0; i<15; ++i) {
        const sheets=deform(new T.BoxGeometry(.915,.058,.92,8,1,6),p=>{
          p.y+=.018*sin(p.x*6+i*.34)+.014*sin(p.z*7+i*.21)+.035*(p.x+p.z)**4
        })
        add(sheets,jitter(.031),(i-7)*.062,jitter(.035),tint(i%3?0xfff8e2:0xdbccb0,.19),
          PAGES,[0,jitter(.062),0],(p,n,c,j)=>j>=28 && j<154?PLAIN:PAGES)
      }
      band(-.085,0x9d6136,.024); band(.074,0xb77942,.024,true)
      break
    case 'cardboard':
      add(block(.946,.909,.946,.024),0,-.018,0,tint(0xbe824a),EARTH)
      for (const side of [-1,1])
        add(block(.466,.038,.947,.009),side*.24,.46,0,tint(0xd19b59),EARTH,[0,0,side*.009])
      add(block(.151,.989,.958,.008),0,0,0,0x9d6433,PLAIN)
      add(block(.26,.168,.008,0),-.222,.16,.477,0xe7d4aa)
      for (let i=0;i<12;i++)
        add(block(.005+random()*.008,.087,.004,0),-.322+i*.018,.158,.483,0x453b30)
      break
    case 'cotton':
      add(block(.84,.85,.84,.21),0,0,0,tint(0xe8decd),FELT)
      for(let i=0;i<27;i++) {
        const a=(i%3-1)*.292, b=(Math.floor(i/3)%3-1)*.29, c=(Math.floor(i/9)-1)*.296
        const g=new T.SphereGeometry(.222+jitter(.058),8,6)
        add(g,a+jitter(.072),b+jitter(.08),c+jitter(.06),tint(0xfffcf1),FELT)
      }
      break
    case 'wool':
      for(let i=0;i<4;i++) {
        const y=(Math.floor(i/2)-.5)*.45,x=(i%2-.5)*.465
        const fleece=tint(i%2?0xb69a81:0xcfc4a8)
        const roll=new T.CapsuleGeometry(.223,.484,3,14)
        add(roll,x,y,0,fleece,FELT,[PI/2,0,0])
        for(let j=-4;j<=4;j++) {
          const radius=.224-max(0,abs(j)-3)*.024
          add(new T.TorusGeometry(radius,.016,4,14),x,y,j*.078,
            fleece,FELT,[jitter(.3),.066,0])
        }
      }
      break
    case 'cork':
      for(let i=0;i<9;i++)
        add(lathe([[0,-.47],[.132,-.47],[.146,-.45],[.155,.446],[.14,.47],[0,.47]],14),
          (i%3-1)*.315,jitter(.021),(Math.floor(i/3)-1)*.315,tint(i%2?0xbe8652:0xd89857),CORK)
      break
    case 'charcoal':
      rough=.96
      for(let i=0;i<27;i++)
        lump((i%3-1)*.277+jitter(.07),(Math.floor(i/3)%3-1)*.278+jitter(.058),
          (Math.floor(i/9)-1)*.284+jitter(.048),.219,.196,.223,tint(i%3?0x2e2c2b:0x464140),COAL,0)
      break
    case 'beeswax':
      rough=.49
      for(let i=0;i<3;i++)
        add(block(.944,.309,.936,.053),jitter(.014),(i-1)*.317,0,tint(i===1?0xe69017:0xffbf31),
          PLAIN,[0,jitter(.045),0])
      for(let i=-2;i<=2;i++) for(let j=-2;j<=2;j++) {
        const side=.103
        add(lathe([[0,0],[side*.78,0],[side*.82,.017],[side,.017],[side,0]],6),
          i*.18+(j%2)*.087,.474,j*.156,0xffdb66,PLAIN)
      }
      break
    case 'clay':
      add(lathe([[0,-.48],[.29,-.48],[.31,-.46],[.415,.22],[.47,.235],[.48,.25],
        [.48,.44],[.459,.47],[.402,.47],[.38,.44],[.37,.24],[.256,-.389],[0,-.389]],28),
        0,0,0,tint(0xc86d45),EARTH,null,(p,n,c,i)=>{ if(i%13>9) c.multiplyScalar(.56) })
      break
    case 'brick':
      for(let i=0;i<6;i++) {
        const row=Math.floor(i/2), odd=row===1, t=(i%2-.5)*.484
        const g=deform(block(.951,.303,.468,.022,4),p=>p.multiplyScalar(.99+noise(p.x*8+i,p.y*13+p.z*6)*.02))
        add(g,odd?t:0,(row-1)*.318,odd?0:t,tint([0xb64b2c,0xcc6239,0x983625][i%3]),
          EARTH,[0,odd?PI/2:0,0])
      }
      break
    case 'ceramic':
      rough=.21
      for(let i=0;i<4;i++) {
        const y=-.484+i*.186
        add(lathe([[0,0],[.226,0],[.234,.052],[.328,.096],[.426,.223],[.47,.36],
          [.475,.39],[.466,.405],[.449,.405],[.434,.36],[.378,.233],[.29,.144],[.18,.095],[0,.095]]),
          0,y,0,tint(0xfffaea,.14),PLAIN,null,(p,n,c,j)=>{
            const k=j%14
            if (k===5 || k===6 || k===8) c.set(0x21598a)
          })
      }
      break
    case 'glass':
      rough=.078; alpha=.36
      for(let i=-2;i<=2;i++)
        add(block(.955,.174,.955,.021),0,i*.194,0,tint(0x98e4dc),PLAIN,[0,jitter(.03),0],
          (p,n,c)=>{ if(abs(n.y)<.3) c.set(0x339d99) })
      break
    case 'steel':
    case 'copper': {
      const copper=kind==='copper', across=copper?3:2, r=.466/across
      rough=copper?.26:.32; metal=.74
      for(let i=0;i<across**2;i++) {
        const profile=[[r*.78,-.45],[r*.81,-.47],[r*.95,-.47],[r,-.46],[r,.46],
          [r*.95,.47],[r*.81,.47],[r*.78,.45],[r*.78,0],[r*.78,-.45]]
        add(lathe(profile,copper?16:22),(i%across-(across-1)/2)*r*2.04,
          (Math.floor(i/across)-(across-1)/2)*r*2.04,jitter(.03),
          tint(copper?0xef8949:0xb8c3cf),METAL,[PI/2,0,0],(p,n,c,j)=>{
            const k=j%profile.length
            if (k===8) c.multiplyScalar(.025)
            else if(k===0 || k>=7) c.multiplyScalar(.24)
            else if(k!==3 && k!==4) c.multiplyScalar(1.32)
          })
      }
      break
    }
    case 'stone': {
      const g=deform(block(.938,.94,.95,.146,6),p=>{
        p.multiplyScalar(.91+noise(p.x*5+p.z*3,p.y*5)*.16)
      })
      add(g,0,0,0,tint(0x817e77),ROCK)
      break
    }
    case 'ice': {
      rough=.155; alpha=.69
      const g=deform(block(.946,.95,.95,.091,7),p=>{
        p.multiplyScalar(.966+.068*noise(p.x*4,p.y*3+p.z*4))
      })
      add(g,0,0,0,tint(0x77cef3),ICE,null,(p,n,c)=>{
        c.lerp(new T.Color(0xe8fcff),clamp((p.y+.24)*.76,0,.58))
      })
      for(let i=0;i<18;i++)
        add(new T.SphereGeometry(.011+random()**2*.038,6,4),jitter(.77),jitter(.83),jitter(.77),0xeafdff)
      break
    }
    case 'moltenWax':
    case 'water': {
      const wax=kind==='moltenWax'
      rough=wax ? .21 : .083
      alpha=wax ? 1 : .64
      const pool=deform(block(.985,.913,.985,.039,9),p=>{
        if(p.y>0) p.y+=.023*sin(p.x*8+p.z*4)+.017*cos(p.z*13-p.x*5)
      })
      const crest=new T.Color(0x63dcf5)
      add(pool,0,0,0,tint(wax?0xffac23:0x208bba),PLAIN,null,(p,n,c,i)=>{
        if (wax) return PLAIN
        if (i>=200 && i<300) { c.lerp(crest,.44); return WATER }
        c.multiplyScalar(.84+.58*p.y)
      })
      break
    }
    case 'sand':
    case 'snow':
    default: {
      const snow=kind==='snow', sand=kind==='sand'
      const color=tint(snow?0xedf6ff:sand?0xe6bc7b:0x76706c,.4)
      const mound=deform(block(.942,.861,.942,.098,7),p=>{
        p.x*=1-p.y*.17; p.z*=1-p.y*.17
        if(p.y>0) p.y+=.09*noise(p.x*6,p.z*6)-.27*(p.x*p.x+p.z*p.z)
      })
      add(mound,0,0,0,color,GRIT)
      for(let i=0;i<23;i++) {
        const x=jitter(.826),z=jitter(.826), r=snow?.093+random()*.07:.025+random()*.04
        lump(x,.477-.27*(x*x+z*z)-r*.41,z,r,r*.7,r,color,GRIT,snow?1:0)
      }
    }
  }

  const g = new T.BufferGeometry()
  for(const [name,values] of Object.entries({position:vertices,normal:normals,color:colors,uv:uvs,finish:finishes}))
    g.setAttribute(name,new T.Float32BufferAttribute(values,name==='uv'?2:3))
  g.setIndex(indices)
  g.center()
  const size=g.boundingBox.getSize(new T.Vector3())
  g.scale(.97/size.x,.97/size.y,.97/size.z)
  return g
}

// Broad contact penumbra remains visible even with renderer shadows disabled.
function contact() {
  const data = new Uint8Array(64*64*4)
  for (let y=0; y<64; ++y) for (let x=0; x<64; ++x) {
    const d=hypot(max(0,abs(x-31.5)-12),max(0,abs(y-31.5)-12))
    data[4*(y*64+x)+3] = 178*Math.exp(-d*d/73)
  }
  const map = new T.DataTexture(data,64,64)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate=true
  return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false})
}

function instances(scene,name,geometry,material) {
  const mesh=new T.InstancedMesh(geometry,material,capacity)
  mesh.name=name
  mesh.frustumCulled=false
  mesh.count=0
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  return mesh
}

function upload(buffer,count) {
  buffer.clearUpdateRanges()
  buffer.addUpdateRange(0,count*buffer.itemSize)
  buffer.needsUpdate=true
}

export function buildSamples(scene,MATERIALS) {
  const viewer=uniform(0)
  const map=makeAtlas(), solid=finish(map,false,viewer), clear=finish(map,true,viewer)
  const heights=new WeakMap()
  const batches=new Map(), matrix=new T.Matrix4()
  const shade=instances(scene,'Contact shadows',new T.PlaneGeometry(1.65,1.65).rotateX(-PI/2),contact())
  shade.renderOrder=-1
  const current=[]
  function batch(kind) {
    const geometry=sample(kind,MATERIALS[kind]?.color)
    const state=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
    geometry.setAttribute('sampleState',state.setUsage(T.DynamicDrawUsage))
    const transparent=kind==='water' || kind==='glass' || kind==='ice'
    const mesh=instances(scene,kind,geometry,transparent?clear:solid)
    mesh.castShadow=!transparent
    mesh.receiveShadow=true
    batches.set(kind,mesh)
    return mesh
  }

  function update(cells,time=0,inspect=false) {
    viewer.value=Number(inspect)
    current.length=0
    shade.count=0
    for(const mesh of batches.values()) mesh.count=0
    for(const c of cells) {
      const {x,y,z,kind,heat=0,wet=0,consumed=0}=c
      current.push(c)
      const model=c.molten ? 'moltenWax' : kind
      const mesh=batches.get(model) ?? batch(model), i=mesh.count++
      const key=x+y*315+z*21
      const variation=noise(x+31*y,z+19)
      const yaw=(key*13+Math.floor(variation*7))%4*PI/2
      const water=kind==='water', coals=kind==='charcoal'
      const height=water ? (.95+.018*sin(time*2+key))*(1-.87*consumed) : c.molten ? .61 : 1-consumed**2*.24
      let fall=heights.get(c)
      if(!fall||fall.y!==y){
        fall={y,from:fall?.y??y,at:time}
        heights.set(c,fall)
      }
      const drawY=Math.max(y,fall.from-32*(time-fall.at)**2)
      matrix.makeRotationY(yaw).scale(scale.set(1,height,1)).setPosition(x-10,drawY+height*.5,z-7)
      mesh.setMatrixAt(i,matrix)
      const glow=coals ? heat**1.6*1.04 : c.burning || c.smolder ? .13+heat**2*.36 : heat**4*.19
      const flicker=c.burning || c.smolder ? 1+.081*sin(time*7+key) : 1
      mesh.geometry.attributes.sampleState.setXYZW(i,inspect?heat:water?0:glow*flicker,water?0:wet,
        water?0:consumed,.87+variation*.26)
      if (y===0) shade.setMatrixAt(shade.count++,matrix.makeTranslation(x-10,.005,z-7))
    }
    shade.visible=shade.count>0
    if(shade.visible) upload(shade.instanceMatrix,shade.count)
    for(const mesh of batches.values()) {
      mesh.visible=mesh.count>0
      if(!mesh.visible) continue
      upload(mesh.instanceMatrix,mesh.count)
      upload(mesh.geometry.attributes.sampleState,mesh.count)
    }
  }

  const scale=new T.Vector3(), box=new T.Box3(), hit=new T.Vector3()
  function pick({ray,near=0,far=Infinity}) {
    let nearest=far, cell=null
    const normal=new T.Vector3()
    for(const c of current) {
      box.min.set(c.x-10.5,c.y,c.z-7.5)
      box.max.copy(box.min).addScalar(1)
      if(!ray.intersectBox(box,hit)) continue
      const distance=hit.distanceTo(ray.origin)
      if(distance<near || distance>nearest) continue
      nearest=distance
      cell=c
      hit.sub(box.min).subScalar(.5)
      const axis=abs(hit.x)>abs(hit.y) ? 0 : 1
      const face=abs(hit.z)>abs(hit.getComponent(axis)) ? 2 : axis
      normal.set(0,0,0).setComponent(face,Math.sign(hit.getComponent(face)))
    }
    return cell ? {cell,normal} : null
  }
  return {update,pick}
}
