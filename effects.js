import * as THREE from 'three/webgpu'
import {
  atan, attribute, cameraViewMatrix, cameraWorldMatrix, exp, float, mix, smoothstep,
  texture, uniform, uv, vec2, vec3, vec4,
} from 'three/tsl'
import { createFlow } from './flow.js'
import {debrisKind} from './workshop.js'

const TAU = Math.PI * 2
const random = (a, b) => a + Math.random() * (b - a)
const jitter = radius => random(-radius, radius)
const count = n => Math.floor(n + Math.random())
const clamp = THREE.MathUtils.clamp
const lerp = THREE.MathUtils.lerp
const MAX_SOURCES = 25

// Tileable flow vectors (RG), coarse and fine turbulence (BA). Build once,
// then scroll the octaves at different speeds entirely on the GPU.
function makeNoise() {
  const size = 256
  const data = new Uint8Array(size * size * 4)
  const grid = Float32Array.from({ length: 128 * 128 }, Math.random)
  function noise(x, y, cells, seed) {
    x *= cells
    y *= cells
    const i = Math.floor(x), j = Math.floor(y)
    const a = (i + seed) & 127, b = ((i + 1) % cells + seed) & 127
    const c = j * 128, d = ((j + 1) % cells) * 128
    x -= i
    y -= j
    x *= x * (3 - 2 * x)
    y *= y * (3 - 2 * y)
    return lerp(lerp(grid[c + a], grid[c + b], x), lerp(grid[d + a], grid[d + b], x), y)
  }
  for (let k = 0; k < size * size; k++) {
    const x = (k % size) / size, y = Math.floor(k / size) / size
    data[4 * k] = 255 * noise(x, y, 6, 0)
    data[4 * k + 1] = 255 * noise(x, y, 6, 11)
    const fine = 0.55 * noise(x, y, 16, 34) + 0.28 * noise(x, y, 32, 66)
      + 0.12 * noise(x, y, 64, 4) + 0.05 * noise(x, y, 128, 0)
    data[4 * k + 2] = 255 * (noise(x, y, 8, 21) * 0.58 + fine * 0.42)
    data[4 * k + 3] = 255 * fine
  }
  const map = new THREE.DataTexture(data, size, size)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.magFilter = THREE.LinearFilter
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

function flame(map, clock, seed, tint) {
  const y = uv().y
  const x = uv().x.mul(2).sub(1)
  const p = uv().mul(vec2(0.61, 0.52)).add(seed)
  const flow = texture(map, p.add(vec2(clock.mul(0.09), clock.mul(-0.68)))).rg.sub(0.5)
  const eddy = texture(map, p.add(flow.mul(0.16)).sub(vec2(0, clock.mul(0.9))))
  const detail = texture(map, p.mul(vec2(2.1, 1.35)).add(eddy.rg.mul(0.16)).sub(vec2(0, clock.mul(1.13))))
  // Bend the axis more strongly towards the tip. Advecting the threshold as
  // well as the contours lets tongues pinch off and burn out above the fuel.
  const bend = flow.x.mul(y.mul(0.98).add(0.08)).add(eddy.r.sub(0.5).mul(0.23))
  const edge = x.add(bend).abs().mul(1.59)
  const noise = eddy.b.sub(0.5).mul(y.mul(0.68).add(0.9)).add(detail.a.sub(0.5).mul(0.49))
  const root = smoothstep(0, 0.155, y).oneMinus()
  const heat = float(1.16).sub(y.mul(1.25)).sub(edge).add(noise).sub(root.mul(0.87))
  const mask = smoothstep(0, 0.12, y).mul(smoothstep(0.87, 1, y).oneMinus())
    .mul(smoothstep(0.77, 1, x.abs()).oneMinus())
  const alpha = smoothstep(-0.09, 0.125, heat).mul(mask).mul(tint.a)
  const fuel = tint.rgb
  const rim = fuel.mul(fuel).mul(1.1)
  const body = mix(rim, fuel.mul(1.9), smoothstep(-0.04, 0.38, heat))
  const gold = fuel.sqrt().mul(fuel.sqrt().sqrt()).mul(4)
  const hot = mix(body, gold, smoothstep(0.27, 0.68, heat))
  const core = mix(hot, fuel.add(0.44).mul(5), smoothstep(0.62, 1, heat))
  return vec4(core, alpha)
}

function smoke(map, clock, seed, tint) {
  const local = uv().sub(0.5).mul(2)
  const p = uv().mul(0.55).add(seed)
  const wind = texture(map, p.sub(vec2(0, clock.mul(0.105)))).rg.sub(0.5)
  const volume = texture(map, p.add(wind.mul(0.24)).add(vec2(clock.mul(0.044), 0)))
  const detail = texture(map, p.mul(1.95).add(volume.rg.mul(0.19)).sub(vec2(0, clock.mul(0.18))))
  const radius = local.add(wind.mul(0.41)).length()
  const billow = volume.b.mul(0.87).add(detail.b.mul(0.39)).sub(radius)
  const soft = smoothstep(0.72, 1, local.length()).oneMinus()
  const depth = smoothstep(-0.22, 0.63, billow)
  const alpha = depth.mul(-2.1).exp().oneMinus().mul(soft).mul(tint.a)
  // Thick knots absorb light; the face towards the fire catches its color.
  const light = volume.g.mul(0.64).add(detail.b.mul(0.82)).add(0.46).sub(depth.mul(0.61))
  const underside = smoothstep(0.15, 0.74, uv().y).oneMinus()
  const shadow = mix(vec3(0.018, 0.021, 0.029), tint.rgb, underside.mul(0.85).add(0.15))
  return vec4(shadow.mul(light.mul(light)), alpha)
}

function halo(tint) {
  const d = uv().sub(0.5).mul(2)
  const falloff = d.dot(d).mul(-5.8).exp().mul(d.dot(d).oneMinus().saturate())
  return vec4(tint.rgb, tint.a.mul(falloff))
}

function streak(tint) {
  const d = uv().sub(0.5).mul(2)
  const r2 = d.dot(d)
  const glow = exp(r2.mul(-4)).mul(0.3)
  const hot = exp(d.x.mul(d.x).mul(uv().y.mul(31).sub(54)).sub(d.y.mul(d.y).mul(5)))
  const head = uv().y.mul(1.6).add(0.32)
  return vec4(tint.rgb.add(hot.mul(0.36)), glow.add(hot).mul(head).mul(tint.a))
}

function buffer(capacity, width) {
  return new THREE.InstancedBufferAttribute(new Float32Array(capacity * width), width)
    .setUsage(THREE.DynamicDrawUsage)
}

// One draw per effect. The streak batch packs velocity into the last three
// shape components so its length and orientation track the active camera.
function billboards(scene, name, capacity, order, shade, additive = false, pivot = 0.5) {
  const plane = new THREE.PlaneGeometry()
  if (pivot !== 0.5) plane.translate(0, 0.5 - pivot, 0)
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.setIndex(plane.index)
  geometry.setAttribute('position', plane.attributes.position)
  geometry.setAttribute('uv', plane.attributes.uv)
  const centers = buffer(capacity, 3), shapes = buffer(capacity, 4), colors = buffer(capacity, 4)
  geometry.setAttribute('fxCenter', centers)
  geometry.setAttribute('fxShape', shapes)
  geometry.setAttribute('fxTint', colors)
  geometry.instanceCount = 0
  const shape = attribute('fxShape', 'vec4')
  const tint = attribute('fxTint', 'vec4')
  const material = new THREE.SpriteNodeMaterial({
    depthWrite: false, fog: false, transparent: true,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  })
  material.positionNode = attribute('fxCenter', 'vec3')
  if (shade === streak) {
    const velocity = cameraViewMatrix.mul(vec4(shape.yzw, 0)).xy
    material.rotationNode = atan(velocity.x.negate(), velocity.y.add(0.00001))
    material.scaleNode = vec2(shape.x, shape.x.add(velocity.length().mul(0.033)))
  } else if (pivot !== 0.5) {
    // Face the active camera horizontally, but rise mostly in world Y so the
    // tip does not sink into a vertical wall above the point of ignition.
    const rise = uv().y.sub(pivot).mul(shape.y).mul(0.82)
    const front = cameraWorldMatrix.mul(vec4(0, 0, shape.x.mul(0.08), 0)).xyz
    material.positionNode = material.positionNode.add(vec3(0, rise, 0)).add(front)
    material.scaleNode = vec2(shape.x, shape.y.mul(0.18))
  } else {
    material.scaleNode = shape.xy
    material.rotationNode = shape.z
  }
  material.colorNode = shade(tint, shape.w)
  const mesh = new THREE.Mesh(geometry, material)
  mesh.name = name
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.renderOrder = order
  scene.add(mesh)
  let used = 0
  return {
    add(x, y, z, w, h, angle, seed, color, alpha) {
      if (used >= capacity || alpha <= 0) return
      centers.setXYZ(used, x, y, z)
      shapes.setXYZW(used, w, h, angle, seed)
      colors.setXYZW(used++, color.r, color.g, color.b, alpha)
    },
    flush() {
      geometry.instanceCount = used
      mesh.visible = used > 0
      if (used) centers.needsUpdate = shapes.needsUpdate = colors.needsUpdate = true
      used = 0
    },
  }
}

// Dimensions are relative to the length of a fragment. Soft materials
// flutter; the bounce coefficient applies to the normal impact speed.
const fuels = {
  wood:    { shape: 'splinter', tint: 0x97512b, dims: [1, 0.22, 0.19], bounce: 0.29, soot: 1, sparks: 14 },
  paper:   { shape: 'sheet', tint: 0xd6ab72, dims: [1, 0.78, 1], bounce: 0.06, soot: 0.65, sparks: 18 },
  fabric:  { shape: 'sheet', tint: 0x743d36, dims: [1, 0.46, 1], bounce: 0.09, soot: 1.2, sparks: 10 },
  rubber:  { shape: 'lump', tint: 0x29272c, dims: [1, 0.65, 0.72], bounce: 0.72, soot: 1.95, sparks: 5 },
  glass:   { shape: 'shard', tint: 0xc1eeff, dims: [1, 0.64, 0.09], bounce: 0.38, soot: 0.23, sparks: 6 },
  metal:   { shape: 'steel', tint: 0x949393, dims: [1, 0.53, 0.3], bounce: 0.53, soot: 0.44, sparks: 38 },
  crystal: { shape: 'shard', tint: 0xc7abff, dims: [1, 0.44, 0.37], bounce: 0.44, soot: 0.32, sparks: 24 },
  stone:   { shape: 'lump', tint: 0x80776f, dims: [1, 0.78, 0.87], bounce: 0.23, soot: 0.82, sparks: 7 },
}

const MAX_DEBRIS = 192

function fragmentMesh(scene, shape) {
  const shiny = shape === 'steel' || shape === 'shard'
  let geometry
  if (shape === 'sheet') {
    geometry = new THREE.PlaneGeometry(1, 1, 3, 2)
    const pos = geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      pos.setZ(i, pos.getX(i) ** 2 * 0.74 + pos.getY(i) * pos.getX(i) * 0.5)
    }
  } else if (shape === 'shard') {
    geometry = new THREE.OctahedronGeometry(0.5)
    geometry.translate(0.12, 0, 0)
    const pos = geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      pos.setX(i, pos.getX(i) + pos.getY(i) * 0.57 - Math.abs(pos.getZ(i)) * 0.45)
    }
  } else if (shape === 'lump') {
    geometry = new THREE.DodecahedronGeometry(0.55)
    const pos = geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, pos.getY(i) + Math.sin(pos.getX(i) * 9 + pos.getZ(i) * 5) * 0.13)
    }
  } else {
    geometry = new THREE.BoxGeometry()
    if (shape === 'splinter') {
      const pos = geometry.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const tip = pos.getX(i) > 0
        pos.setX(i, pos.getX(i) + pos.getZ(i) * (tip ? 0.54 : -0.22))
        if (tip) pos.setY(i, pos.getY(i) * 0.23)
      }
    }
  }
  geometry.computeVertexNormals()
  const heat = buffer(MAX_DEBRIS, 3)
  geometry.setAttribute('fxHeat', heat)
  const material = new THREE.MeshStandardNodeMaterial({
    flatShading: true, roughness: shiny ? 0.21 : 0.88,
    metalness: shape === 'steel' ? 0.73 : 0.04,
    side: shape === 'sheet' ? THREE.DoubleSide : THREE.FrontSide,
  })
  material.emissiveNode = attribute('fxHeat', 'vec3')
  const mesh = new THREE.InstancedMesh(geometry, material, MAX_DEBRIS)
  mesh.name = `Debris: ${shape}`
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  mesh.setColorAt(0, new THREE.Color())
  mesh.instanceColor.setUsage(THREE.DynamicDrawUsage)
  mesh.frustumCulled = false
  mesh.count = 0
  mesh.visible = false
  scene.add(mesh)
  return mesh
}

// Dense live prefix, with recycled records after it. At capacity a new
// explosion can still displace older particles without growing the pool.
function pool(capacity) {
  const items = []
  let active = 0, cursor = 0
  return {
    spawn(origin, color, life, size, kind) {
      const index = active < capacity ? active++ : cursor++ % capacity
      const p = items[index] ??= {
        pos: new THREE.Vector3(), v: new THREE.Vector3(), color: new THREE.Color(),
      }
      p.pos.copy(origin)
      p.color.set(color)
      p.life = life
      p.age = 0
      p.size = size
      p.kind = kind
      p.seed = random(0, TAU)
      p.spin = jitter(1)
      p.v.set(0, 0, 0)
      return p
    },
    step(dt, draw) {
      for (let i = active - 1; i >= 0; i--) {
        const p = items[i]
        p.age += dt
        if (p.age >= p.life) {
          items[i] = items[--active]
          items[active] = p
        } else {
          draw(p, p.age / p.life, dt)
        }
      }
    },
    clear() { active = cursor = 0 },
  }
}

function scatter(p, speed, up) {
  const azimuth = random(0, TAU)
  const y = random(-0.58, 1)
  const radius = Math.sqrt(1 - y * y) * speed
  p.v.set(Math.cos(azimuth) * radius, speed * y + up, Math.sin(azimuth) * radius)
}

export function createEffects(scene) {
  const map = makeNoise()
  const clock = uniform(0)
  const wind = uniform(new THREE.Vector3())
  const flow = createFlow(MAX_SOURCES, map, clock, wind)
  const haze = billboards(scene, 'Smoke', 224, 1, (c, s) => smoke(map, clock, s, c))
  const sheets = billboards(scene, 'Fire', MAX_SOURCES, 2, flow.shade, false, flow.pivot)
  const firelight = billboards(scene, 'Flame wisps', 160, 2, (c, s) => flame(map, clock, s, c))
  const glow = billboards(scene, 'Radiance', 200, 3, halo, true)
  const trails = billboards(scene, 'Embers', 768, 4, streak, true)
  const clouds = pool(224), flames = pool(160), sparks = pool(768), debris = pool(MAX_DEBRIS)
  const fragments = new Map()
  const transform = new THREE.Object3D()
  const tint = new THREE.Color()
  const white = new THREE.Color(1, 1, 1)
  const sources = Array.from({ length: MAX_SOURCES }, () => ({
    pos: new THREE.Vector3(), color: new THREE.Color(),
  }))
  let queued = 0

  // Take a snapshot, since callers often reuse a scratch world position.
  function fire(position, size, color, material) {
    if (queued === MAX_SOURCES || size <= 0) return
    const source = sources[queued++]
    source.pos.copy(position)
    source.color.set(color)
    source.size = size
    source.kind = debrisKind(material)
    source.soot = (fuels[source.kind] || fuels.wood).soot
  }

  function puff(pos, color, kind, size, blast) {
    const p = clouds.spawn(pos, color, random(1.5, 2.7), size, kind)
    p.blast = blast
    const speed = Math.sqrt(size)
    if (blast) scatter(p, random(1.2, 4) * speed, 0.48)
    else p.v.set(jitter(0.31), random(0.65, 1.32), jitter(0.3)).multiplyScalar(speed)
    return p
  }

  function spark(pos, color, kind, speed, up, airborne) {
    const metal = kind === 'metal'
    const p = sparks.spawn(pos, color, random(0.42, 1.28), random(0.021, 0.051), kind)
    p.airborne = airborne && !metal
    if (metal) p.color.lerp(white, 0.18)
    if (kind === 'glass') p.color.setHex(0xabecff)
    if (kind === 'crystal') p.color.lerp(white, Math.random() * 0.32)
    scatter(p, speed, up)
    return p
  }

  function emit(source, dt, time, density) {
    const { pos, color, size, kind } = source
    const fuel = fuels[kind] || fuels.wood
    const { x, y, z } = pos
    const seed = x * 0.81 + y * 0.46 + z * 0.72
    const phase = seed * 11 + time * 8
    const pulse = Math.sin(phase) * 0.074 + Math.sin(phase * 2.21) * 0.043
    const height = size * (1.28 + pulse)
    glow.add(x, y + height * 0.27, z, size * 1.87, height * 1.61, 0, 0, color, (0.32 + pulse) * density)

    const rate = dt * density
    for (let i = count(rate * fuel.soot * 6); i > 0; i--) {
      const p = puff(pos, color, kind, size * random(0.76, 1.17), false)
      p.pos.x += jitter(0.14) * size
      p.pos.z += jitter(0.14) * size
      p.pos.y += random(0.55, 0.98) * size
    }
    for (let i = count(rate * 9); i > 0; i--) {
      const p = flames.spawn(pos, color, random(0.18, 0.45), size * random(0.18, 0.4), 'wisp')
      p.pos.y += random(0.2, 0.52) * size
      p.pos.x += jitter(size * 0.2)
      p.pos.z += jitter(size * 0.2)
      p.v.set(jitter(0.34), random(1, 1.84), jitter(0.27)).multiplyScalar(size)
    }
    for (let i = count(rate * fuel.sparks); i > 0; i--) {
      const p = spark(pos, color, kind, kind === 'metal' ? random(2, 5) : random(0.35, 1.4),
        random(0.65, 1.73) * Math.sqrt(size), true)
      p.pos.y += random(0.03, 0.43) * size
      p.pos.x += jitter(size * 0.18)
      p.size *= clamp(Math.sqrt(size), 0.6, 1.2)
    }
  }

  const dust=new THREE.Color(0x8b8279),mist=new THREE.Color(0xdde9ee)
  function vapor(pos,dt,amount,steam=false){
    for(let i=count(dt*amount*9);i>0;i--)
      puff(pos,steam?mist:dust,steam?'steam':'wood',random(.47,.95),false)
  }
  function dustWave(center,amount){
    for(let i=0;i<amount;i++){
      const angle=i*2.4,dx=Math.cos(angle),dz=Math.sin(angle)
      const p=puff(center,dust,'dust',random(1.1,2.5),false)
      p.pos.set(center.x+dx*random(2,6),.18,center.z+dz*random(2,5))
      p.v.set(dx*9,random(.3,1.5),dz*9)
    }
  }
  // The pressure front expands along the floor. Ejecta travel ahead of
  // the slower, rising dust rather than filling the centre of the blast.
  function pressure(pos,radius,steam,quality){
    const n=quality?42:18
    for(let i=0;i<n;i++){
      const angle=TAU*(i+Math.random())/n,x=Math.cos(angle),z=Math.sin(angle)
      const p=puff(pos,steam?mist:dust,steam?'steam':'dust',random(.56,1.21),false)
      const speed=radius*random(2.1,2.85)
      p.pos.y=.08
      p.v.set(x*speed,random(.08,.8),z*speed)
      p.life=random(.48,.98)
      if(steam)continue
      const c=spark(pos,0xff9b36,'metal',0,0,false)
      c.v.set(x*speed,random(.2,6),z*speed)
      c.size*=1.45
    }
  }
  const normal=new THREE.Vector3()
  function impact(point,material,power,hot){
    normal.set(point.nx,point.ny,point.nz)
    const kind=debrisKind(material),metal=kind==='metal',glass=kind==='glass'
    const size=.26+power*.8
    for(let i=count(2+4*power);i>0;i--){
      const p=puff(point,dust,'dust',random(.36,1.18)*size,true)
      p.life=random(.46,1.15)
      p.v.addScaledVector(normal,random(1.6,4)*size)
    }
    if(metal||glass||hot){
      for(let i=count((metal?27:12)*size);i>0;i--){
        const p=spark(point,hot||metal?0xff9a37:0xcceeff,kind,random(.85,5)*size,.7,false)
        p.v.addScaledVector(normal,random(1.4,4)*size-p.v.dot(normal))
      }
    }
    chips(point,kind,hot?0xff6611:dust,size*.86,hot,normal)
  }
  function work(pos,tool,kind,dt){
    if(tool.hot)fire(pos,.33,tool.color,'metal')
    if(kind==='metal'&&tool.mode!=='heat'){
      tint.setHex(0xffac48)
      for(let i=count(dt*(tool.mode==='strike'?8:74));i>0;i--)
        spark(pos,tint,kind,random(1.2,5),.7,false)
    }else if(!tool.hot&&['stone','brick','wood'].includes(kind)){
      if(count(dt*7))puff(pos,dust,'stone',.28,true).life=.5
    }
  }
  function burst(position, material, color, power = 1, hot=false) {
    material=debrisKind(material)
    const fuel = fuels[material] || fuels.wood
    const speed = Math.sqrt(power)
    if(!hot)color=dust
    if(hot)flames.spawn(position, color, 0.22, power, 'flash')
    for (let i = hot?count(7 * speed):0; i > 0; i--) {
      const p = flames.spawn(position, color, random(0.31, 0.67), power * random(0.62, 1.25), 'blast')
      scatter(p, random(2.4, 6.3) * speed, 0.77)
    }
    for (let i = count((3 + 7 * fuel.soot) * speed); i > 0; i--) {
      puff(position, color, material, random(0.68, 1.32) * power, true)
    }
    for (let i = hot?count((20 + fuel.sparks * 1.65) * speed):0; i > 0; i--) {
      spark(position, color, material, random(1.4, 7.8) * speed, 0.78, i % 4 === 0)
    }
    chips(position,material,color,speed,hot)
  }
  function chips(position,material,color,speed,hot,direction){
    const fuel=fuels[material]||fuels.wood
    if (!fragments.has(fuel.shape)) fragments.set(fuel.shape, fragmentMesh(scene, fuel.shape))
    const pieces = direction ? 9 : fuel.shape === 'shard' ? 26 : 15
    for (let i = count(pieces * speed); i > 0; i--) {
      const p = debris.spawn(position, color, random(1.64, 3.2), random(0.05, 0.21) * speed, material)
      p.fuel = fuel
      p.hot = hot
      p.base ??= new THREE.Color()
      p.base.setHex(fuel.tint).multiplyScalar(random(0.43, 1.24))
      if (material === 'crystal') p.base.lerp(p.color, 0.54)
      p.spin *= 17
      p.angle = p.seed
      p.hits = 0
      scatter(p, random(1.2, 5.7) * speed, 1.03)
      if(direction)p.v.addScaledVector(direction,random(.7,3.4)*speed-p.v.dot(direction))
    }
  }

  function drawCloud(p, age, dt) {
    const { pos, v, kind, size, seed, blast } = p
    const eddy = Math.sin(clock.value * 1.4 + pos.y * 1.7)
    const drag = 1 - Math.exp(-dt * (blast ? 3.3 : 1.65))
    v.x = lerp(v.x, wind.value.x + eddy * 0.37 + Math.cos(seed) * 0.29, drag)
    v.y = lerp(v.y, 0.51 + Math.sqrt(size) * 0.42, drag)
    v.z = lerp(v.z, wind.value.z + Math.sin(seed + age * 6) * 0.32, drag)
    pos.addScaledVector(v, dt)
    pos.y = Math.max(0.04, pos.y)
    const width = size * (0.42 + 1.46 * Math.sqrt(age)) + 0.08
    const opacity = Math.min(1, age * (blast ? 14 : 7)) * (1 - age) ** 1.65
    const soot = kind === 'rubber' ? 0.009 : kind === 'stone' ? 0.085 : 0.032
    const lit = (1 - age) ** 5 * (blast ? 0.48 : 0.35)
    tint.copy(p.color).multiplyScalar(lit).addScalar(soot)
    if(kind==='steam')tint.copy(mist).multiplyScalar(.64)
    if(kind==='dust')tint.copy(dust).multiplyScalar(.86)
    if (kind === 'glass' || kind === 'paper') tint.addScalar(0.058)
    haze.add(pos.x, pos.y, pos.z, width, width * 1.08, p.spin * (0.15 + age * 0.57),
      seed, tint, opacity * (kind === 'rubber' ? 0.96 : 0.72))
  }

  function drawFlame(p, age, dt) {
    const { pos, v, size, kind, seed, color } = p
    if (kind === 'flash') {
      tint.copy(color).lerp(white, 0.42 * (1 - age))
      const radius = size * (2.1 + 2.6 * Math.sqrt(age))
      glow.add(pos.x, pos.y, pos.z, radius, radius, 0, 0, tint, (1 - age) ** 3 * 5.4)
      return
    }
    const blast = kind === 'blast'
    if (blast) {
      v.multiplyScalar(Math.exp(-dt * 4.25))
      v.y += 5 * dt
    } else {
      v.x += Math.sin(seed + p.age * 17) * dt * 2.1
      v.addScaledVector(wind.value, dt * 2.9)
    }
    pos.addScaledVector(v, dt)
    pos.y = Math.max(0.035, pos.y)
    const width = size * (blast ? 0.5 + Math.sin(age * Math.PI) * 0.62 : 0.72 - age * 0.57)
    const alpha = (1 - age) * (blast ? 1 : Math.min(0.86, age * 6))
    const angle = p.spin * (blast ? 1.7 * (1 - age) : 0.36)
    firelight.add(pos.x, pos.y, pos.z, width, width * (blast ? 1.26 : 2.16), angle, seed, color, alpha)
    if (blast) glow.add(pos.x, pos.y, pos.z, width * 2, width * 2, 0, 0, color, alpha * 0.29)
  }

  function drawSpark(p, age, dt) {
    const { pos, v, seed, kind } = p
    if (p.airborne) {
      v.addScaledVector(wind.value, dt * 1.65)
      v.x += dt * Math.sin(pos.y * 6 + seed + clock.value * 4) * 2
      v.z += dt * Math.cos(seed + p.age * 8) * 1.9
      v.y += dt * 1.62
      v.multiplyScalar(Math.exp(-dt * 1.07))
    } else {
      v.y -= dt * 8.4
      v.multiplyScalar(Math.exp(-dt * 0.75))
    }
    pos.addScaledVector(v, dt)
    if (pos.y < 0.009) {
      pos.y = 0.009
      v.y = Math.abs(v.y) * (kind === 'metal' ? 0.51 : 0.29)
      v.x *= 0.71
      v.z *= 0.71
    }
    const glint = Math.sin(seed + p.age * 25) ** 8
    const flash = kind === 'glass' || kind === 'crystal'
    const fade = (1 - age * age) * (0.76 + glint * (flash ? 2 : 0.36))
    tint.copy(p.color).multiplyScalar(3.6 - age * 2.8)
    const width = p.size * (1 - age * 0.49)
    trails.add(pos.x, pos.y, pos.z, width, v.x, v.y, v.z, tint, fade)
    if (flash && glint > 0.73) {
      glow.add(pos.x, pos.y, pos.z, 0.22, 0.028, seed, 0, tint, fade * 0.36)
      glow.add(pos.x, pos.y, pos.z, 0.031, 0.17, seed, 0, tint, fade * 0.32)
    }
  }

  function drawDebris(p, age, dt) {
    const { pos, v, fuel, kind, size, seed } = p
    const { shape, dims } = fuel
    const sheet = shape === 'sheet'
    const scale = size * Math.min(1, (1 - age) * 4.5)
    const ground = scale * (sheet ? 0.15 : dims[2] * 0.45)
    if (sheet && !p.hits) {
      v.x += Math.sin(seed + p.age * 8) * dt * 4.2
      v.z += Math.cos(seed + p.age * 6) * dt * 3.8
    }
    v.multiplyScalar(Math.exp(-dt * (sheet ? 1.86 : 0.33)))
    v.y -= dt * (sheet ? 3.4 : 10.7)
    pos.addScaledVector(v, dt)
    p.angle += dt * p.spin
    if (pos.y <= ground && v.y <= 0) {
      pos.y = ground
      if (!p.hits && v.y < -1.3) {
        if (kind === 'metal' || shape === 'shard') {
          for (let i = 0; i < 3; i++) spark(pos, p.color, kind, random(0.6, 1.8), 0.6, false)
        } else if (kind === 'stone') {
          puff(pos, p.color, kind, 0.28, true).life = 0.56
        }
      }
      p.hits++
      v.y = -v.y * fuel.bounce
      if (v.y < 0.34) v.y = 0
      v.x *= 0.64
      v.z *= 0.64
      p.spin *= 0.56
    }
    transform.position.copy(pos)
    transform.rotation.set(p.angle, seed + p.angle * 0.56, p.angle * 0.33)
    if (p.hits && v.y < 0.34) transform.rotation.set(-Math.PI / 2, 0, p.angle)
    transform.scale.set(scale * dims[0], scale * dims[1], scale * dims[2])
    transform.updateMatrix()
    const mesh = fragments.get(shape)
    const i = mesh.count++
    mesh.setMatrixAt(i, transform.matrix)
    mesh.setColorAt(i, p.base)
    const heat = p.hot?Math.exp(-p.age * (kind === 'metal' ? 2.9 : 6.2)):0
    tint.copy(p.color).multiplyScalar(heat * (0.82 + 0.73 * Math.cos(seed)))
    if (shape === 'shard') {
      const glint = Math.abs(Math.cos(p.angle * 2)) ** 16
      tint.addScalar(glint * (1 - age) * 1.4)
      if (kind === 'crystal') tint.lerp(p.color, 0.34 * (1 - age))
    }
    mesh.geometry.attributes.fxHeat.setXYZ(i, tint.r, tint.g, tint.b)
  }

  function update(dt, time, breeze) {
    dt = clamp(dt, 0, 0.1)
    clock.value = time
    wind.value.set(0.21 + Math.sin(time * 1.27) * 0.33 + Math.sin(time * 3.28) * 0.17,
      0, Math.cos(time * 1.94) * 0.27)
    if(breeze)wind.value.set(breeze.x*1.65,0,breeze.z*1.65)
    const density = Math.min(1, 10 / Math.max(queued, 1))
    flow.update(sources, queued, dt, sheets)
    for (let i = 0; i < queued; i++) emit(sources[i], dt, time, density)
    queued = 0
    for (const mesh of fragments.values()) mesh.count = 0
    debris.step(dt, drawDebris)
    for (const mesh of fragments.values()) {
      mesh.visible = mesh.count > 0
      if (!mesh.visible) continue
      mesh.instanceMatrix.needsUpdate = true
      mesh.instanceColor.needsUpdate = true
      mesh.geometry.attributes.fxHeat.needsUpdate = true
    }
    clouds.step(dt, drawCloud)
    flames.step(dt, drawFlame)
    sparks.step(dt, drawSpark)
    haze.flush()
    sheets.flush()
    firelight.flush()
    glow.flush()
    trails.flush()
  }

  function clear() {
    queued = 0
    flow.clear()
    clouds.clear()
    flames.clear()
    sparks.clear()
    debris.clear()
    update(0, 0)
  }

  return { update, fire, burst, clear, vapor, dustWave, work, pressure, impact }
}
