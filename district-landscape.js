import * as T from 'three/webgpu'

const tau = 2 * Math.PI
const signs = [-1, 1]
const clamp = x => Math.min(1, Math.max(0, x))
const mix = (a, b, t) => a + (b - a) * t
const smooth = t => t * t * (3 - 2 * t)

function random(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
}

// Periodic value noise for seamless maps, including the seam behind the sun.
function noiseField() {
  const values = Float32Array.from({length: 256 * 256}, random(7831))
  return (x, y, mask = 255) => {
    const i = Math.floor(x), j = Math.floor(y)
    const a = i & mask, b = (i + 1) & mask
    const c = (j & mask) << 8, d = ((j + 1) & mask) << 8
    const u = smooth(x - i), v = smooth(y - j)
    return mix(mix(values[c + a], values[c + b], u), mix(values[d + a], values[d + b], u), v)
  }
}

function texture(bytes, width, height, color = false) {
  const map = new T.DataTexture(new Uint8Array(bytes.buffer), width, height)
  if (color) map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

// Project the upper hemisphere onto a low bank of clouds. Each cloud has
// a copper edge towards the clear sky, then a much cooler, dense underside.
function evening(noise) {
  const w = 1536, h = w / 2
  const pixels = new Uint8ClampedArray(w * h * 4)
  const rand = random(197)
  for (let i = 0; i < w; i++) {
    const theta = (i / w - .5) * tau
    const dx = Math.cos(theta), dz = Math.sin(theta)
    const facing = .625 * dx - .780625 * dz
    for (let j = h/2; j < h; j++) {
      const elevation = (j / h - .5) * Math.PI
      const y = Math.sin(elevation), r = Math.cos(elevation)
      const dist = Math.max(0, 1 - (facing * r * .97237 + y * .23345))
      const gold = Math.exp(-dist * 3.6)
      const halo = 108 * Math.exp(-dist * 37) + 120 * Math.exp(-dist * 470)
      const sun = 225 * clamp((.00047 - dist) * 6200)
      const falloff = Math.exp(-y * 3.5), haze = Math.exp(-y * 7)
      const x = dx * r / (.1 + y), z = dz * r / (.1 + y)
      const warp = noise(x * 1.4, z * 1.4)
      const u = x * 1.34 + warp, v = z * 2.6 + warp
      let f = 0, scale = 1, weight = .53
      for (let k = 0; k < 6; k++, scale *= 2, weight *= .5) {
        f += weight * noise(u * scale, v * scale)
      }
      const density = f - .47 + .14 * y - .13 * gold
      const cloud = smooth(clamp(density * 8)) * smooth(clamp(y * 11))
      const edge = Math.exp(-Math.abs(density) * 14) * (.2 + gold) * (1 - y)
      const scatter = halo + sun * (1 - cloud)
      const tint = 33 * falloff + 14 * warp - 36 * density
      const grain = (rand() - .5) * 2
      const p = 4 * (j * w + i)
      pixels[p] = mix(19 + 127 * falloff + 46 * haze + 105 * gold, 30 + tint + 63 * edge, cloud) + scatter + grain
      pixels[p+1] = mix(42 + 99 * falloff + 16 * haze + 47 * gold, 42 + tint + 30 * edge, cloud) + .81 * scatter + grain
      pixels[p+2] = mix(76 + 112 * falloff - 47 * haze - 29 * gold, 67 + tint + 17 * edge, cloud) + .49 * scatter + grain
      pixels[p+3] = 255
    }
  }
  // The ground hides the lower half. Extend the horizon to avoid a hard
  // seam in filtered samples when looking through gaps in the skyline.
  for (let j = 0; j < h/2; j++) pixels.copyWithin(j*w*4, h*w*2, h*w*2+w*4)
  const sky = texture(pixels, w, h, true)
  sky.mapping = T.EquirectangularReflectionMapping
  sky.wrapT = T.ClampToEdgeWrapping
  return sky
}

// One aggregate field at three scales: coarse, crazed asphalt, sawn paving,
// and much fainter vertical rain streaks on painted metal.
function surfaces(noise) {
  const rand = random(388)
  const n = 512
  const asphalt = new Uint8ClampedArray(n * n * 4)
  const rough = new Uint8ClampedArray(asphalt.length)
  const stone = new Uint8ClampedArray(asphalt.length)
  const steel = new Uint8ClampedArray(asphalt.length)
  for (let i = 0; i < n * n; i++) {
    const x = (i % n) / n, y = (i >> 9) / n
    const a = noise(4*x, 4*y, 3), b = noise(16*x, 16*y, 15)
    const c = noise(64*x, 64*y, 63), grit = rand() - .5
    const seam = Math.abs(noise(x*4 + c*.065 + b*.18, y*4 + c*.04, 3) - .47)
    const cracks = clamp(1 - seam * 63) * clamp((.64 - b) * 6)
    const grain = 61 * grit + 32 * c + (rand() > .986 ? 57 : 0)
    const p = 4 * i
    asphalt.fill(102 + grain + a * 73 + b * 43 - cracks * 115, p, p+3)
    rough.fill(121 + a*58 + b*41 + grain*.61, p, p+3)
    stone.fill(149 + grain * .57 + a * 45 + b * 30 - cracks * 32, p, p+3)
    steel.fill(175 + grain * .4 + noise(128*x, 8*y, 127) * 37 + b * 33, p, p+3)
    rough[p+3] = asphalt[p+3] = stone[p+3] = steel[p+3] = 255
  }
  const road = texture(asphalt, n, n, true)
  const roughnessMap = texture(rough, n, n)
  const slab = texture(stone, n, n, true)
  const paint = texture(steel, n, n, true)
  road.anisotropy = slab.anisotropy = 4
  road.repeat.set(32, 32)
  roughnessMap.repeat.copy(road.repeat)
  return {road, roughnessMap, slab, paint}
}

function mask(fn, n = 128) {
  const data = new Uint8ClampedArray(n*n*4).fill(255)
  for (let i = 0; i < n*n; i++) {
    data[4*i+3] = 255 * fn(2*((i%n)+.5)/n-1, 2*(Math.floor(i/n)+.5)/n-1)
  }
  return texture(data, n, n)
}

function roadMask(noise) {
  const rand = random(603)
  return mask((x,y) => noise(15*x,36*y)*.46 + rand()*.65 + .18 -
    .33 * Math.max(Math.abs(x),Math.abs(y))**8)
}

// Small directed brush strokes on an alpha-tested card. Transparent texels
// keep white RGB so distant foliage has no dark fringe at the mip boundary.
function foliage(grass) {
  const rand = random(grass ? 208 : 651)
  const n = 128
  const data = new Uint8ClampedArray(n*n*4).fill(255)
  for (let j=3; j<data.length; j+=4) data[j] = 0
  function stroke(x,y,u,v,w,tone) {
    const steps = Math.ceil(Math.hypot(u,v)*1.5)
    for (let i=0; i<steps; i++) {
      const t = i/steps, r = w * (grass ? 1-t : Math.sin(t*Math.PI))
      const a = Math.round(x+u*t*t), b = Math.round(y+v*t)
      for (let j=b; j<=b+1; j++) for (let k=Math.round(a-r); k<=a+r; k++) {
        if (k<1 || j<0 || k>=n-1 || j>=n-1) continue
        const p = (j*n+k)*4
        data[p] = data[p+1] = data[p+2] = tone
        data[p+3] = 255
      }
    }
  }
  if (grass) {
    for (let i=0;i<80;i++) {
      const d = rand()-.5
      stroke(64+76*d,0,41*d+rand()*14-7,24+rand()**2*99,1+rand()*2,112+rand()*143)
    }
  } else {
    for (let i=0;i<49;i++) {
      const angle = tau*rand(), dist = 47*Math.sqrt(rand())
      const x = 64+Math.sin(angle)*dist, y = 64+Math.cos(angle)*dist
      for (let j=0;j<15;j++) {
        stroke(x+rand()*21-11,y+rand()*17-8,rand()*13-6,5+rand()*8,1+2*rand(),90+rand()*165)
      }
    }
  }
  return new T.MeshStandardMaterial({map:texture(data,n,n,true), alphaTest:.41, side:T.DoubleSide, roughness:1})
}

// Keep matrix construction off the animation path. Instance colours are
// linear, so the same batches can also carry HDR bulbs and window lights.
function batches(root) {
  const entries = []
  const temp = new T.Object3D()
  const up = new T.Vector3(0, 1, 0)
  function batch(name, geometry, material, cast = false, order = 0) {
    const items = []
    entries.push({name, geometry, material, cast, items, order})
    return (x, y, z, w, h, d, color, yaw = 0, pitch = 0) => {
      temp.position.set(x, y, z)
      temp.scale.set(w, h, d)
      if (yaw.isVector3) temp.quaternion.setFromUnitVectors(up, yaw)
      else temp.rotation.set(pitch, yaw, 0, 'YXZ')
      temp.updateMatrix()
      items.push([temp.matrix.clone(), new T.Color(color)])
    }
  }
  function finish() {
    for (const {name, geometry, material, cast, items, order} of entries) {
      if (!items.length) continue
      const mesh = new T.InstancedMesh(geometry, material, items.length)
      mesh.name = name
      mesh.castShadow = cast
      mesh.receiveShadow = material.isMeshStandardMaterial === true
      mesh.renderOrder = order
      items.forEach(([matrix, color], i) => {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, color)
      })
      mesh.computeBoundingSphere()
      root.add(mesh)
    }
  }
  return {batch, finish}
}

const roadY = -.078, walkY = -.012
const iron = 0x333d48, black = 0x19232e, zinc = 0x899498
const ochre = 0xe3a747, chalk = 0xd8d1b7, rust = 0xa34e30
const amber = new T.Color(3.8, 1.58, .49)
const ice = new T.Color(1.32, 1.82, 2.35)

export function buildLandscape(scene, sites) {
  const root = new T.Group()
  root.name = 'Docklands'
  const rand = random(4510)
  const noise = noiseField()
  scene.background = evening(noise)
  const {road, roughnessMap, slab, paint} = surfaces(noise)
  const {batch, finish} = batches(root)
  const colliders = []
  const block = (x, z, w, d) => colliders.push({minX:x-w/2, maxX:x+w/2, minZ:z-d/2, maxZ:z+d/2})
  const metal = new T.MeshStandardMaterial({map:paint, roughness:.76, metalness:.16})
  const unlit = new T.MeshBasicMaterial()
  const cube = new T.BoxGeometry()
  const sheet = new T.PlaneGeometry()
  const flat = new T.PlaneGeometry().rotateX(-Math.PI/2)
  const pipe = new T.CylinderGeometry(.5, .5, 1, 10)
  const box = batch('Street furniture', cube, metal, true)
  const cylinder = batch('Standpipes and columns', pipe, metal, true)
  const lights = batch('Practical lights', cube, unlit)
  const small = batch('Trim and inlays', cube, metal)
  const wires = batch('Wire and rods', new T.CylinderGeometry(.5,.5,1,5,1,true), metal)
  const concrete = new T.MeshStandardMaterial({map:slab,roughness:.92,bumpMap:slab,bumpScale:.018})
  const paving = batch('Concrete', cube, concrete)
  const ao = batch('Contact shadows', flat, new T.MeshBasicMaterial({
    map:mask((x,y) => .72 * (1 - smooth(clamp((Math.hypot(x,y)-.23)/.77)))),
    transparent:true, depthWrite:false, fog:false
  }), false, 1)
  const shadow = (x,z,w,d,y=walkY) => ao(x,y+.003,z,w,1,d,0x0c111a)
  const flare = mask((x,y) => (1-clamp(Math.hypot(x,y)))**3)
  const glow = new T.MeshBasicMaterial({
    map:flare, transparent:true, blending:T.AdditiveBlending, depthWrite:false,
    side:T.DoubleSide, forceSinglePass:true, fog:false
  })
  const halo = batch('Sodium haze', sheet, glow, false, 3)
  const pool = batch('Street light pools', flat, new T.MeshBasicMaterial({
    map:mask((x,y) => (1-clamp(x*x+y*y))**2), transparent:true,
    blending:T.AdditiveBlending, depthWrite:false, fog:false
  }), false, 2)
  function rod(x,y,z, a,b,c, diameter,color, draw=wires) {
    const dir = new T.Vector3(a-x,b-y,c-z)
    draw((x+a)/2,(y+b)/2,(z+c)/2,diameter,dir.length(),diameter,color,dir.normalize())
  }
  const street = new T.Mesh(new T.PlaneGeometry(176,176).rotateX(-Math.PI/2),
    new T.MeshStandardMaterial({map:road, color:0x777d85, bumpMap:road, bumpScale:.018, roughnessMap, roughness:1}))
  street.name = 'Asphalt'
  street.position.y = roadY
  street.receiveShadow = true
  root.add(street)

  // Paving joints are open to a charcoal substrate. The shallow curbs and
  // dropped pedestrian crossing all sit below the shared level floor datum.
  function island(x,z,w,d,cols,rows,stone=0xb4b1a6) {
    small(x,walkY-.037,z,w,.06,d,iron)
    for (let i=0; i<cols; i++) for (let j=0; j<rows; j++) {
      const color = new T.Color(stone).multiplyScalar(.8+rand()*.26)
      paving(x+w*((i+.5)/cols-.5),walkY-.032,z+d*((j+.5)/rows-.5),w/cols-.018,.064,d/rows-.018,color)
    }
  }
  const mark = batch('Road paint', flat, new T.MeshStandardMaterial({
    map:roadMask(noise), roughness:.95, alphaTest:.35
  }))
  const line = (x,z,w,d,color=chalk,y=roadY,angle=0) => mark(x,y+.004,z,w,1,d,color,angle)
  for (const s of signs) {
    for (const x of [-30,0,30]) {
      island(x,s*15.25,22,21.5,10,10)
      for (const side of signs) {
        for (let i=-5;i<=5;i++) {
          const edge = i%2===0 ? 0xb6b4a9 : 0xa7a89f
          small(x+i*2,-.043,s*15.25+side*10.65,1.984,.082,.2,edge)
          small(x+side*10.9,-.043,s*15.25+i*1.93,.2,.082,1.914,edge)
        }
        line(x+side*11.29,s*15.25,.1,21,ochre)
        line(x,s*15.25+side*11.03,21.6,.1,ochre)
      }
      for (const side of signs) for (const i of [-8,-3,3,8]) {
        shadow(x+side*7,s*17+i*.65,2.1,6.6)
        shadow(x+Math.sign(i)*(1.82+Math.abs(i)*.52),s*17+side*6,5.36,1.7)
      }
    }
    island(0,s*37,100,6,40,3,0x95958b)
    island(s*48,0,4,68,2,32,0x929390)
    for (const side of signs) for (let j=-2;j<=3;j++) {
      line(side*15,s*(j*3+15),.14,1.52)
      line(side*43.5,s*(j*3+15),.14,1.52)
    }
    for (let j=-12;j<=12;j++) line(j*3.55,s*30,1.74,.12)
    for (const x of [-43.5,-15,15,43.5]) {
      const lanes = Math.abs(x)>40 ? 2 : 3
      for (let i=-lanes;i<=lanes;i++) line(x+i*.88,s*5.8,.47,1.65)
      line(x,s*7.13,lanes*1.76+.82,.22)
    }
    for (let j=0;j<6;j++) {
      const x=s*(20.6+j*3.57)
      for (const side of signs) line(x,.11*side,1.95,.085,ochre)
    }
    for (let i=0;i<2;i++) line(s*(6.96+i*2.5),0,1.53,.14,ochre)
    for (const x of [-30,0,30]) {
      for (const offset of [-5,5]) drain(x+offset,s*4.13)
    }
  }
  island(0,0,10.2,9,6,6,0x8d8b85)
  for (const s of signs) {
    line(s*4.8,0,.12,8.9,ochre,walkY)
    line(s*4.59,0,.04,8.9,ochre,walkY)
    for (let i=-5;i<=5;i++) line(s*5.54,i*.78,.72,.23,chalk,roadY,-.56*s)
    // Inlaid brick bands and bronze studs along the shared forecourt.
    for (let i=-12;i<=12;i++) {
      small(s*3.2,walkY+.003,i*.36,.51,.006,.345,i%3 ? 0x925e43 : 0x795442)
      for (const k of signs) small(s*2.76,walkY+.005,i*.36+k*.076,.065,.01,.06,ochre)
    }
  }
  function drain(x,z) {
    small(x,roadY+.003,z,1.03,.01,.51,black)
    for (let i=-7;i<=7;i++) small(x+i*.067,roadY+.011,z,.031,.015,.47,iron)
    for (const s of signs) small(x,roadY+.011,z+s*.235,1.04,.019,.032,zinc)
    shadow(x,z,2.5,1.14,roadY)
  }
  for (const [x,z] of [[-3.95,-1.9],[7.5,6.2],[-24,-6.7],[33,7.1],[17.5,-30.7],[-14.5,19.6]]) {
    const y = Math.abs(x)>11 && Math.abs(x)<19 ? roadY : walkY
    cylinder(x,y+.005,z,1.04,.014,1.04,black)
    cylinder(x,y+.014,z,.89,.012,.89,iron)
    for (let i=-4;i<=4;i++) small(x,y+.024,z+i*.08,.73-i*i*.024,.01,.027,zinc)
  }

  // Warm sodium lamps on the main walk; cooler loading yard lights behind.
  function lamp(x,z,dir,cool) {
    const arm = z + dir*1.44, y = cool ? 5.7 : 4.82
    const color = cool ? ice : amber
    cylinder(x,.16,z,.36,.36,.36,black)
    cylinder(x,.55,z,.235,.64,.235,iron)
    cylinder(x,y/2,z,.133,y,.133,iron)
    for (const h of [.28,.82,.91]) cylinder(x,h,z,.25,.052,.25,h===.82 ? ochre : zinc)
    rod(x,y-.13,z,x,y+.24,arm,.115,iron,cylinder)
    rod(x,y-.72,z,x,y+.11,z+dir*.98,.058,iron)
    box(x,y+.17,arm,.44,.15,.89,black)
    small(x,y+.08,arm,.41,.06,.79,zinc)
    lights(x,y+.025,arm,.37,.08,.75,color)
    for (const angle of [0,Math.PI/2]) halo(x,y-.06,arm,2.3,1.84,1,color.clone().multiplyScalar(.15),angle)
    const lit = color.clone().multiplyScalar(.053)
    pool(x,roadY+.015,arm+dir*.56,6.1,1,6.5,lit)
    pool(x,walkY+.013,z-dir*.85,4.7,1,2.78,lit.clone().multiplyScalar(.5))
    if (Math.abs(x)<5.1) pool(x,walkY+.014,arm+dir*.8,3.9,1,5.36,lit)
    shadow(x,z,1.55,1.6)
    block(x,z,.36,.36)
  }

  const leaf = batch('Plane trees', sheet, foliage(false), true)
  const weed = batch('Fescue', sheet, foliage(true))
  function grass(x,y,z,h) {
    for (let i=0;i<3;i++) {
      const color = [0x949746,0xa8a15a,0x747b40][i]
      weed(x,y+h*.48,z,h*1.6,h,1,color,Math.PI*i/3+rand()*.3)
    }
  }
  function tree(x,z,fall) {
    const bark = 0x635143
    const colors = fall ? [0xce7130,0xdf9133,0xa5471b] : [0x657738,0x99a242,0x788e43]
    paving(x,.135,z,2.15,.3,1.66,0xa29883)
    small(x,.298,z,1.97,.05,1.49,0x44332b)
    for (const s of signs) {
      small(x,.32,z+s*.78,2.15,.12,.119,0xc7bba1)
      small(x+s*1.02,.32,z,.11,.12,1.5,0xc7bba1)
    }
    for (let i=0;i<18;i++) grass(x+rand()*1.75-.875,.32,z+rand()*1.2-.6,.24+rand()*.34)
    const h = 3.9+rand()*.85
    rod(x,.2,z,x+.12,h*.61,z,.24,bark,cylinder)
    rod(x+.12,h*.61,z,x-.16,h,z+.13,.135,bark,cylinder)
    for (let i=0;i<10;i++) {
      const angle = i*2.4, scale = 1-i*.077
      const a = x+Math.cos(angle)*1.32*scale, b = z+Math.sin(angle)*1.2*scale
      const y = h-1.34+.227*i
      rod(x+.09,y-1.08,z,a,y,b,.081,bark)
      for (let j=0;j<8;j++) {
        const size = .96+rand()*.86
        leaf(a+rand()*.74-.37,y+rand()*1.05,b+rand()*.68-.34,size,size*.88,1,
          colors[Math.floor(rand()*3)],tau*rand(),rand()*1.9-.95)
      }
    }
    for (let i=0;i<26;i++) {
      const a = tau*rand(), r = 1.21+rand()*.93
      small(x+Math.cos(a)*r,walkY+.002,z+Math.sin(a)*r,.089,.003,.055,colors[i%3],a*2)
    }
    shadow(x,z,4.26,3.04)
    block(x,z,2.15,1.66)
  }
  function bench(x,z,s) {
    const wood = 0xb36d3c
    for (const k of signs) {
      box(x+k*.84,.198,z,.11,.44,.45,iron)
      box(x+k*.84,.57,z+s*.29,.086,.75,.073,black)
    }
    for (let i=-2;i<=2;i++) box(x,.452,z+i*.119,2.25,.08,.098,wood)
    for (let i=0;i<2;i++) box(x,.73+i*.158,z+s*.21,2.25,.131,.082,wood)
    block(x,z,2.25,.66)
    shadow(x,z,3.72,1.55)
  }
  function hydrant(x,z) {
    const red = 0xc74022
    cylinder(x,.46,z,.25,.89,.25,red)
    for (const y of [.08,.27,.81]) cylinder(x,y,z,.326,.07,.326,y===.27 ? chalk : red)
    cylinder(x,.94,z,.105,.125,.105,iron)
    rod(x-.26,.62,z,x+.26,.62,z,.146,red,cylinder)
    for (const s of signs) rod(x+s*.21,.62,z,x+s*.28,.62,z,.183,zinc,cylinder)
    shadow(x,z,1.6,1.21)
    block(x,z,.48,.34)
  }
  function cabinet(x,z,s) {
    box(x,.11,z,1.53,.26,.85,iron)
    box(x,.86,z,1.36,1.28,.74,0x748580)
    box(x,1.54,z,1.45,.08,.83,0x394a45)
    for (const k of signs) {
      small(x+k*.325,.86,z+s*.382,.626,1.16,.039,0x8e9c91)
      for (let i=0;i<5;i++) small(x+k*.325,.46+i*.051,z+s*.409,.46,.022,.029,iron)
      small(x+k*.092,1.06,z+s*.419,.041,.16,.053,black)
    }
    small(x-.39,1.17,z+s*.413,.29,.19,.026,ochre)
    shadow(x,z,3.1,1.84)
    block(x,z,1.53,.85)
  }
  function skip(x,z,side) {
    const green = 0x39716a
    box(x,.76,z,1.19,1.03,2.17,green)
    box(x,1.27,z,1.27,.12,2.28,iron)
    for (const k of signs) {
      box(x,1.39,z+k*.54,1.25,.114,1.03,black)
      small(x+side*.61,.8,z+k*.91,.08,.91,.093,iron)
      small(x+side*.65,.91,z+k*.91,.023,.28,.11,ochre)
      for (const t of signs) {
        const a=x+t*.47, b=z+k*.86
        rod(a-.06,.135,b,a+.06,.135,b,.282,black,cylinder)
      }
    }
    for (let i=-5;i<=5;i++) small(x,1.445,z+i*.18,1.14,.047,.056,iron)
    small(x+side*.602,.94,z,.038,.3,.49,chalk)
    small(x+side*.625,.94,z,.025,.13,.32,green)
    block(x,z,1.31,2.28)
    shadow(x,z,2.48,4.07)
  }
  for (const {x,z,style} of sites) {
    const s = Math.sign(z), side = x===0 ? -s : s
    lamp(x-side*4.3,s*5.48,-s,false)
    lamp(x+side*6.04,s*25.3,s,true)
    tree(x+side*6.1,s*7.12,style==='market'||z<0)
    bench(x-side*5.37,s*8.12,s)
    hydrant(x+side*9.92,s*5.32)
    cabinet(x-side*5.57,s*24.48,s)
    if (style==='garage'||style==='warehouse') skip(x+side*8.63,z+s*2,side)
    for (const k of signs) {
      const a = x+3.34*k, b = s*24.84
      cylinder(a,.41,b,.17,.87,.17,ochre)
      for (const h of [.58,.73]) cylinder(a,h,b,.178,.081,.178,black)
      block(a,b,.18,.18)
      shadow(a,b,.96,.96)
    }
  }

  // Pole-top porcelain insulators and three hanging conductors. Keep runs
  // parallel to the facades, well clear of roofs and the playable doorways.
  function service(x,z,next) {
    cylinder(x,4.13,z,.224,8.36,.224,0x654535)
    cylinder(x,.43,z,.31,.92,.31,iron)
    box(x,7.67,z,.14,.17,1.95,0x946644)
    for (const s of signs) {
      rod(x,7.02,z,x,7.66,z+s*.72,.049,black)
      cylinder(x,.61+s*.14,z,.32,.096,.32,ochre)
    }
    if (x<0) {
      cylinder(x+.34,6.04,z,.56,1.04,.56,0x7c9296)
      for (const h of [5.51,6.58]) cylinder(x+.34,h,z,.61,.07,.61,iron)
      for (const s of signs) rod(x+.34,6.61,z+s*.17,x,7.68,z+s*.63,.045,black)
    }
    for (const k of [-1,0,1]) {
      const y = k===0 ? 8.39 : 7.77, a = z+k*.8
      for (let i=0;i<3;i++) cylinder(x,y+i*.064,a,.145,.046,.145,0x8ea3a3)
      if (next===undefined) continue
      const height = t => y+.15-4*t*(1-t)*(.79+k*.111)
      for (let i=0;i<12;i++) {
        const t = i/12, u = (i+1)/12
        rod(mix(x,next,t),height(t),a,mix(x,next,u),height(u),a,.029,black)
      }
    }
    block(x,z,.32,.32)
    shadow(x,z,1.6,1.6)
    grass(x-.21,walkY,z-.13,.45)
  }
  for (const s of signs) {
    const poles = [-47.36,-20.54,9.66,39.38]
    poles.forEach((x,i) => service(s*x,s<0 ? -9.38 : 24.63,poles[i+1]===undefined ? undefined : s*poles[i+1]))
  }

  // Ribbed cargo boxes, locking bars, twist locks and identification plates.
  function container(x,z,y,color) {
    box(x,y+1.26,z,6.03,2.55,2.42,color)
    const side = new T.Color(color).multiplyScalar(.63)
    for (const s of signs) {
      for (let i=-12;i<=12;i++) small(x+i*.228,y+1.26,z+s*1.236,.083,2.36,.064,side)
      for (const h of [.06,2.47]) {
        small(x,y+h,z+s*1.24,6.08,.109,.09,iron)
        for (const k of signs) small(x+k*2.96,y+h,z+s*1.24,.16,.16,.13,zinc)
      }
      for (const k of signs) {
        small(x+s*3.036,y+1.28,z+k*.59,.1,2.33,1.12,side)
        for (const t of signs) small(x+s*3.105,y+1.28,z+k*.59+t*.33,.051,2.37,.053,zinc)
        small(x+s*3.13,y+.86,z+k*.59,.062,.059,.77,zinc)
      }
      small(x-2.06,y+1.98,z+s*1.28,.92,.34,.043,chalk)
      small(x-2.06,y+1.95,z+s*1.31,.7,.07,.028,iron)
    }
    if (!y) {
      block(x,z,6.25,2.56)
      shadow(x,z,9.6,4.7)
    }
  }
  for (const [x,s,col,top] of [[-40,-1,0x944a2f],[-22,-1,0x3e6369,0xba632c],[10,-1,0x4e667b],
    [37,1,0xa93729,0x44525d],[20,1,0x7d9991],[-10,1,0xa65a2c]]) {
    container(x,s*36.45,0,col)
    if (top) container(x,s*36.45,2.55,top)
  }

  // A continuous concrete kick wall supports the mesh fence. At street ends
  // the chain-link is reinforced with a striped gate and marker lights.
  const diamond = mask((x,y) => {
    const a = 8*x, b = 4*y
    return Math.min(Math.abs(a+b-Math.round(a+b)),Math.abs(a-b-Math.round(a-b))) < .064 ? 1 : 0
  },256)
  const fence = batch('Chain link',sheet,new T.MeshBasicMaterial({map:diamond,alphaTest:.28,side:T.DoubleSide}))
  for (const s of signs) for (const east of [false,true]) {
    const end = east ? 40 : 50, edge = s*(east ? 49.8 : 39.8)
    const angle = east ? Math.PI/2 : 0
    const X = (p,inset=0) => east ? edge-s*inset : p
    const Z = (p,inset=0) => east ? p : edge-s*inset
    block(X(0),Z(0),east ? .4 : end*2,east ? end*2 : .4)
    for (let p=-end;p<end;p+=5) {
      const x = X(p+2.5), z = Z(p+2.5)
      paving(x,.29,z,4.98,.62,.4,0x878780,angle)
      box(X(p),1.51,Z(p),.116,3.09,.116,iron)
      fence(x,1.74,z,5,2.27,1,black,angle)
      for (const h of [.62,2.88,3.03]) small(x,h,z,5,h>3 ? .029 : .074,.067,iron,angle)
      const gate = east ? Math.abs(p+2.5)<5 : Math.abs(Math.abs(p+2.5)-15)<5
      if (gate) {
        box(x,1.32,z,5,.35,.122,ochre,angle)
        for (let i=0;i<9;i++) {
          const a = p+.22+i*.55
          rod(X(a,.079),1.16,Z(a,.079),X(a+.2,.079),1.48,Z(a+.2,.079),.166,black,small)
        }
        lights(x,2.91,z,.18,.2,.18,0xff4025)
      } else {
        for (let i=0;i<5;i++) {
          const a = p+rand()*4.85, d = .34+rand()*.45
          grass(X(a,d),walkY,Z(a,d),.22+rand()**2*.73)
        }
      }
      shadow(X(p+2.5,.17),Z(p+2.5,.17),east ? 1.63 : 8.8,east ? 8.8 : 1.63)
    }
  }

  // Distant port. Window strips are single two-sided cutouts with uneven
  // panes; massing and parapets share one non-shadow-casting box batch.
  const skyline = batch('Dockside silhouettes',cube,new T.MeshStandardMaterial({roughness:.96}))
  const glass = batch('Mill windows',sheet,new T.MeshBasicMaterial({map:millWindows(),side:T.DoubleSide,alphaTest:.36}))
  for (const s of signs) for (const east of [false,true]) {
    const yaw = east ? Math.PI/2 : 0
    for (let i=-4;i<=4;i++) {
      const p = i*17, d = s*(67+rand()*16)
      const x = east ? d : p, z = east ? p : d
      const h = 6+Math.floor(rand()**1.5*6)*3, w = 10+rand()*6.8
      const tint = [0x4b4b51,0x6a554e,0x485763,0x575754][(i+4)%4]
      skyline(x,h/2-.4,z,w,h+1,13,tint,yaw)
      skyline(x,h+.23,z,w+.54,.38,13.5,black,yaw)
      skyline(x-1,h+.88,z+1,4,1.45,3,iron,yaw)
      for (let j=3;j<h;j+=3) {
        const a = s*6.522
        glass(x-(east?a:0),j,z-(east?0:a),w*.94,1.74,1,
          rand()>.34 ? 0xffb569 : 0xaccde9,yaw)
      }
    }
  }
  const tank = batch('Refinery', new T.CylinderGeometry(.5,.5,1,18),metal)
  for (const [x,z] of [[-39,-51],[57,13],[5,50],[-62,26]]) {
    const east = Math.abs(x)>50
    const yaw = east ? Math.PI/2 : 0
    const front = -Math.sign(east ? x : z)*2.73
    for (let i=-1;i<=1;i++) {
      const a = x+(east?0:i*5.64), b = z+(east?i*5.64:0), h = 10+rand()*6
      tank(a,h/2,b,5.3,h,5.3,0xc1b7a1)
      for (const y of [2,h-3,h-.5,h]) tank(a,y,b,5.49,.19,5.49,iron)
      tank(a,h-1.75,b,5.34,1.66,5.34,rust)
      tank(a,(h+16.9)/2,b,.81,16.9-h,.81,iron)
      const u = a+(east?front:0), v = b+(east?0:front)
      for (const k of signs) skyline(u+(east?0:k*.32),h/2+.45,v+(east?k*.32:0),.065,h+.91,.065,iron)
      for (let j=0;j<h;j+=.52) skyline(u,j,v,.68,.043,.057,iron,yaw)
    }
    skyline(x,16.9,z,18.1,.41,.91,iron,yaw)
    for (const k of signs) skyline(x+(east?0:k*8.8),8.36,z+(east?k*8.8:0),.32,16.94,.41,iron)
  }

  const beacon = new T.MeshBasicMaterial({color:0xff3720})
  const flash = batch('Obstruction lights',cube,beacon)
  for (const [x,z,h] of [[-21,-56,27],[-15,-56,24],[62,-25,32],[27,55,21],[-59,-18,29]]) {
    tank(x,h/2,z,2.64,h,2.64,0x844536)
    for (let i=0;i<3;i++) tank(x,h-1.86-i*4,z,2.66,2,2.66,0xd0bda5)
    for (const y of [h-11,h-3,h]) {
      tank(x,y,z,3.42,.21,3.42,black)
      tank(x,y+.88,z,2.71,.1,2.71,iron)
      for (let j=0;j<8;j++) {
        const a = x+1.66*Math.cos(j*tau/8), b = z+1.66*Math.sin(j*tau/8)
        rod(a,y,b,a,y+.91,b,.056,iron)
      }
    }
    flash(x,h+1.14,z,.47,.42,.47,0xffffff)
  }

  function crane(x,z,h,s) {
    const color = 0xb75a29
    for (const side of signs) {
      skyline(x+side*1.15,h/2,z,.31,h,.38,color)
      skyline(x+s*6,h+side*.8,z,34,.27,.39,color)
      rod(x+side*1.15,h,z,x,h+5,z,.31,color)
      rod(x,h+5,z,x+side*10,h+.9,z,.084,black)
    }
    for (let i=0;i<h-2;i+=2) {
      for (const k of signs) rod(x+k*1.15,i,z,x-k*1.15,i+2,z,.143,color)
    }
    for (let i=0;i<17;i++) {
      const a = x+s*(i*2-11), y = i%2 ? -.8 : .8
      rod(a,h+y,z,a+s*2,h-y,z,.16,color)
    }
    skyline(x-s*9,h,z,3.35,2.42,2.3,iron)
    skyline(x+s*2,h-1.76,z,1.9,1.91,1.76,ochre)
    lights(x+s*2,h-1.54,z,1.74,.74,1.83,0xffcb88)
    rod(x,h+5,z,x+s*19,h+.88,z,.095,black)
    for (const k of signs) rod(x+s*15+k*.24,h,z,x+s*15,h-6,z,.055,black)
    skyline(x+s*15,h-6.36,z,.66,.94,.75,iron)
    flash(x,h+5.18,z,.49,.39,.48,0xffffff)
  }
  crane(15,-52,20,1)
  crane(-27,54,22,-1)

  finish()
  scene.add(root)
  return {
    colliders,
    rain(wet){
      concrete.roughness=wet ? .29 : .92
      concrete.color.setScalar(wet ? .56 : 1)
      street.material.roughness=wet ? .42 : 1
      street.material.color.setHex(wet?0x535d6b:0x777d85)
    },
    update(time) {
      const pulse = Math.max(0, Math.cos(time*3.36))**5
      beacon.color.setRGB(.28+2.5*pulse,.015+.066*pulse,.009)
    }
  }
}

function millWindows() {
  const rand = random(131)
  const data = new Uint8ClampedArray(256*32*4)
  for (let j=0;j<3;j++) for (let i=0;i<20;i++) {
    const value = rand()<.32 ? 27 : 126+rand()*129
    for (let y=0;y<8;y++) for (let x=0;x<10;x++) {
      const p = ((j*10+1+y)*256 + 8+i*12+x)*4
      data.fill(value,p,p+3)
      data[p+3] = 255
    }
  }
  return texture(data,256,32,true)
}
