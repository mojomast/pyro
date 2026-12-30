import {TOOLS,gear as POWERS,SKILLS,MATERIALS,workProfile,damageRate} from './workshop.js'
export {TOOLS,POWERS,SKILLS,MATERIALS}
export const CONTRACTS = [
  { name: 'First Spark', target: 'Wooden crate', description: 'Destroy the wooden crate.', xp: 100, embers: 85, par: 13 },
  { name: 'Paper Trail', target: 'Archive', description: 'Burn the cardboard boxes and books. Start with the paper.', xp: 130, embers: 90, par: 18 },
  { name: 'Hot Seat', target: 'Armchair', description: 'Set the upholstery alight to expose the wooden frame.', xp: 165, embers: 115, par: 18 },
  { name: 'Burnout', target: 'Racing tires', description: 'Ignite the rubber. Light several tires to build up heat.', xp: 215, embers: 145, par: 22 },
  { name: 'Dead Air', target: 'CRT television', description: 'Break the screen and dismantle the chassis.', xp: 275, embers: 185, par: 20 },
  { name: 'Sold Out', target: 'Vending machine', description: 'Break the glazing and strip the steel panels.', xp: 345, embers: 235, par: 46, armor: 1.5 },
  { name: 'Game Over', target: 'Arcade cabinet', description: 'Strip the wooden cabinet to expose the electronics.', xp: 420, embers: 300, par: 24, armor: 1.8 },
  { name: 'Last Fare', target: 'Yellow taxi', description: 'Break the windows and strip the body panels.', xp: 520, embers: 395, par: 48, armor: 2 },
  { name: 'Heart of Stone', target: 'Cast statue', description: 'Fracture the quartz inlays and chip away the concrete casting.', xp: 640, embers: 515, par: 36, armor: 2.4 },
  { name: 'Critical Mass', target: 'Reactor mock-up', description: 'Dismantle the steel shell and exposed fittings.', xp: 850, embers: 690, par: 75, armor: 3 },
]

const SAVE_KEY = 'pyro-foundry.v1'
const count = n => Number.isSafeInteger(n) && n >= 0 ? n : 0
const validIndex = (list, i) => Number.isInteger(i) && i >= 0 && i < list.length
const threshold = level => 100 + 30 * (level - 1)

// Name, HUD instructions, steps, minimum number of interior pieces required.
const CHALLENGES = [
  ['Special Delivery', 'Burn through the boards and hit a piece inside.', 1, 1],
  ['Speed Reader', 'Hit 4 different paper pieces in 2 seconds.', 4],
  ['Loose Threads', 'Hit 2 fabric pieces, then hold on one inner part for 0.5s.', 3, 1],
  ['Pit Stop', 'Ignite 3 tires directly before any tire breaks.', 3],
  ['Channel Surfing', 'Hit glass first, then hit 2 different parts inside.', 3, 2],
  ['Exact Change', 'Work on glass and 2 steel parts using at most 70 stamina.', 3],
  ['Cheat Code', 'Hit glass, rubber, metal, then an inner part in order.', 4, 1],
  ['Four Flats', 'Rotate the taxi and hit all 4 tires.', 4],
  ['Fault Line', 'Alternate quartz and concrete for 6 hits on different pieces.', 6],
  ['Field test', 'Switch gear on, then hit 2 different inner parts within 4s.', 2, 2],
]

// Only direct work counts as a hit, including on pieces already alight.
function trackChallenge(index, parts, positions) {
  const [name, description, goal, required = 0] = CHALLENGES[index]
  const interior = parts.filter(p => p.interior)
  if (interior.length < required) return null
  const tires = parts.filter(p => p.material === 'rubber' && !p.interior)
  if (index === 7) {
    // The spare and hoses are internal; the wipers sit above all four wheels.
    const height = p => positions[parts.indexOf(p)]?.y ?? 0
    tires.sort((a, b) => height(a) - height(b)).splice(4)
  }
  const status = { name, description, progress: '', done: false, failed: false }
  const hits = new Map()
  let held, duration = 0, fuel = 70, deadline
  const code = ['glass', 'rubber', 'metal', 'inside']

  function update(time, dt, part, ignited, spent = 0) {
    if (status.done || status.failed) return
    const material = part?.material
    let hint = ''
    switch (index) {
      case 0:
        if (part?.interior) hits.set(part, time)
        break
      case 1:
        for (const [p, t] of hits) if (time - t > 2 + 1e-9) hits.delete(p)
        if (material === 'paper') hits.set(part, time)
        break
      case 2:
        if (hits.size < 2) {
          if (material === 'fabric') hits.set(part, time)
        } else {
          if (held !== part) duration = 0
          held = part
          if (part?.interior) duration += dt
          if (duration >= 0.5 - 1e-9) hits.set('inside', time)
          else hint = `${duration.toFixed(1)}s`
        }
        break
      case 3:
        if (ignited && tires.includes(part)) hits.set(part, time)
        if (tires.some(p => p.dead)) status.failed = true
        break
      case 4:
        if (!hits.size && part) {
          if (material !== 'glass') status.failed = true
          else hits.set(part, time)
        } else if (part?.interior) hits.set(part, time)
        break
      case 5:
        fuel -= spent
        if (fuel < -1e-9) status.failed = true
        else if (part) {
          if (material === 'glass') hits.set('glass', time)
          if (material === 'metal' && hits.size - Number(hits.has('glass')) < 2) hits.set(part, time)
        }
        hint = `${Math.max(0, Math.ceil(fuel))} stamina`
        break
      case 6:
        if (hits.size === 3 ? part?.interior : material === code[hits.size]) hits.set(part, time)
        hint = code[hits.size]
        break
      case 7:
        if (tires.includes(part)) hits.set(part, time)
        break
      case 8:
        if (material === (hits.size % 2 ? 'stone' : 'crystal')) hits.set(part, time)
        hint = hits.size % 2 ? 'concrete' : 'quartz'
        break
      case 9:
        if (deadline === undefined) hint = 'Gear'
        else if (time > deadline + 1e-9) status.failed = true
        else {
          if (part?.interior) hits.set(part, time)
          hint = `${Math.max(0, deadline - time).toFixed(1)}s`
        }
        break
    }
    status.done = !status.failed && hits.size === goal
    if (required && !status.done && interior.every(p => p.dead)) status.failed = true
    status.progress = `${hits.size} / ${goal}` + (hint && !status.done ? ` · ${hint}` : '')
  }
  function activate(time) {
    if (index !== 9 || deadline!==undefined) return
    deadline = time + 4
    update(time, 0)
  }
  update(0, 0)
  return { status, update, activate }
}

function initialState(data = {}) {
  const level = count(data.level) || 1
  const completed = CONTRACTS.map((_, i) => count(data.completed?.[i]))
  const owned = TOOLS.map((_, i) => i === 0 || data.owned?.[i] === true)
  const contract = count(data.contract)
  return {
    level,
    xp: Math.min(count(data.xp), threshold(level) - 1),
    embers: count(data.embers),
    shards: count(data.shards),
    skills: SKILLS.map((skill, i) => Math.min(skill.max, count(data.skills?.[i]))),
    owned,
    power: POWERS[count(data.power)]?.level <= level ? count(data.power) : 0,
    inferno: CONTRACTS.map((_,i)=>Math.min(3,count(data.inferno?.[i]))),
    tool: owned[count(data.tool)] || data.tool===1 ? count(data.tool) : 0,
    contract: contract < CONTRACTS.length && completed[contract - 1] ? contract : 0,
    district: {
      runs: count(data.district?.runs),
      paid: count(data.district?.paid) & 4095,
      wreckage: Array.isArray(data.district?.wreckage) ? data.district.wreckage.filter(n=>count(n)===n&&n<4096) : [],
    },
    completed,
    challenges: CONTRACTS.map((_, i) => Math.min(completed[i], count(data.challenges?.[i]))),
    bestTimes: CONTRACTS.map((_, i) => {
      const t = data.bestTimes?.[i]
      return completed[i] && Number.isFinite(t) && t > 0 ? t : null
    }),
  }
}

function load() {
  try {
    return initialState(JSON.parse(globalThis.localStorage?.getItem(SAVE_KEY) || '{}'))
  } catch {
    return initialState()
  }
}

// Normalize distance to the model's typical chunk spacing. Limit each piece
// to its local neighborhood so dense meshes don't ignite in a single frame.
function neighbors(positions, parts) {
  const size = parts.length
  const points = Array.from({ length: size }, (_, i) => positions[i] ?? { x: i, y: 0, z: 0 })
  const nearest = points.map((a, i) => {
    const distances = []
    for (let j = 0; j < size; j++) {
      if (j === i) continue
      const b = points[j]
      const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
      distances.push({ j, d })
    }
    return distances.sort((a, b) => a.d - b.d)
  })
  // The nearest center can be a trim piece almost touching its backing.
  // Sample the sixth neighbor instead to bridge gaps between adjacent faces.
  // New fittings must not shrink the spacing of the original shell, or
  // crowd out the links that carry fire around the back of the target.
  const shell = nearest.map(row => row.filter(({ j }) => !parts[j].interior))
  const gaps = shell.map((row, i) => !parts[i].interior && (row[5] ?? row.at(-1))?.d)
    .filter(Boolean).sort((a, b) => a - b)
  const spacing = 0.8 * gaps[Math.floor(gaps.length / 2)] || 1
  return nearest.map((row, i) => shell[i].slice(0, 18)
    .concat(row.filter(({ j }) => parts[j].interior).slice(0, 6))
    .filter(({ d }) => d <= spacing * 2.1)
    .map(({ j, d }) => ({ j, weight: Math.min(1, (spacing / d) ** 2.6) })))
}

export class Game {
  constructor() {
    this.state = load()
    this._clearRound()
  }

  get nextXP() { return threshold(this.state.level) }
  get maxFuel() { return 100 + 25 * this.state.skills[8] }
  get challenge() { return this._challenge?.status ?? null }

  _clearRound() {
    this.parts = []
    this._links = []
    this.fuel = this.maxFuel
    this.progress = 0
    this.elapsed = 0
    this.done = false
    this.reward = null
    this._started = false
    this._destroyed = 0
    this._challenge = null
    this._refilling = false
    this.tier = 0
    this.activated = false
  }

  _save() {
    try {
      globalThis.localStorage?.setItem(SAVE_KEY, JSON.stringify(this.state))
    } catch {
      // Storage may be disabled or full. Keep the current session playable.
    }
  }

  reset() {
    this.state = initialState()
    this._clearRound()
    try { globalThis.localStorage?.removeItem(SAVE_KEY) } catch { /* In-memory reset still works. */ }
  }

  available(index) {
    return validIndex(CONTRACTS, index) && (index === 0 || this.state.completed[index - 1] > 0)
  }

  saveDistrict(wreckage) {
    this.state.district.wreckage = [...wreckage]
    this._save()
  }

  rebuildDistrict() {
    this.state.district = {runs:this.state.district.runs + 1, paid:0, wreckage:[]}
    this._save()
  }

  districtReward(site, demolition) {
    const s = this.state
    if (!Number.isInteger(site) || site < 0 || site >= 6) return
    const bit = 1 << (site * 2 + Number(demolition))
    if (s.district.paid & bit) return
    s.district.paid |= bit
    const xp = demolition ? 65 : 105
    const embers = Math.round((demolition ? 55 : 90)*(1+.1*s.skills[10]))
    const oldLevel = s.level
    s.embers += embers
    s.xp += xp
    while (s.xp >= this.nextXP) {
      s.xp -= this.nextXP
      s.level++
    }
    const shards = s.level-oldLevel + Number(s.district.paid === 4095)*3
    s.shards += shards
    this._save()
    return {xp, embers, shards}
  }

  // Save before the async asset request so an immediate reload resumes here.
  selectContract(index) {
    if (!this.available(index)) return false
    this.state.contract = index
    this._save()
    return true
  }

  equip(index) {
    if (!validIndex(TOOLS, index)) return 'Unknown tool.'
    if (index!==1&&!this.state.owned[index]) return 'Purchase this tool first.'
    this.state.tool = index
    this._save()
    return true
  }

  buy(index) {
    if (!validIndex(TOOLS, index)) return 'Unknown tool.'
    const tool = TOOLS[index]
    const s = this.state
    if (s.owned[index]) return 'Already owned.'
    if (s.level < tool.level) return `Requires level ${tool.level}.`
    if (s.embers < tool.cost) return `Need ${tool.cost - s.embers} more embers.`
    s.embers -= tool.cost
    s.owned[index] = true
    return this.equip(index)
  }

  upgrade(index) {
    if (!validIndex(SKILLS, index)) return 'Unknown skill.'
    const { requires, max } = SKILLS[index]
    const s = this.state
    if (s.skills[index] >= max) return 'Maximum rank reached.'
    if (requires !== null && !s.skills[requires]) return `Unlock ${SKILLS[requires].name} first.`
    if (!s.shards) return 'Earn a shard by leveling up or beating a par time.'
    const oldMax = this.maxFuel
    s.shards--
    s.skills[index]++
    this.fuel += this.maxFuel - oldMax
    this._save()
    return true
  }

  selectPower(i) {
    if(!validIndex(POWERS,i)||POWERS[i].level>this.state.level)return `Requires level ${POWERS[i]?.level}.`
    this.state.power=i
    this.activated=false
    this._save()
    return true
  }

  activate() {
    if(this.done||this.state.level<POWERS[this.state.power].level)return false
    this.activated=!this.activated
    if(this.activated)this._challenge?.activate(this.elapsed)
    return this.activated
  }

  get gear(){return this.activated?this.state.power:-1}
  get tool(){return workProfile(this.state,this.gear===3)}

  exert(dt,working,tool){
    if(working&&!this._refilling){
      const spent=Math.min(this.fuel,dt*tool.drain*(this.tier>=2?1.65:1))
      this.fuel-=spent
      if(!this.fuel)this._refilling=true
      return spent
    }
    this.fuel=Math.min(this.maxFuel,this.fuel+dt*20*(1+.3*this.state.skills[9]))
    if(this.fuel>=this.maxFuel*.25)this._refilling=false
    return 0
  }

  start(index, materials, positions = [], tier=0, interiorFlags = []) {
    if (!this.available(index) || !materials?.length) return false
    if(tier && (!this.state.completed[index] || tier>Math.min(this.state.inferno[index]+1,3)))return false
    this._clearRound()
    this.tier=tier
    this.parts = materials.map((material, i) => {
      const properties = Object.hasOwn(MATERIALS, material) ? MATERIALS[material] : MATERIALS.wood
      // The thicker castings and steel panels resist cutting and impact.
      const armored = material === 'metal' || material === 'stone'
      const armor = armored ? CONTRACTS[index].armor ?? 1 : 1
      return {
        material, properties, armor:armor*(1+tier*1.25), interior: interiorFlags[i] === true,
        heat: 0, burning: false, dead: false, consumed: 0, incoming: 0,
      }
    })
    this._links = neighbors(positions, this.parts)
    this._shell=this.parts.filter(p=>!p.interior)
    this._fall=0
    this._challenge = trackChallenge(index, this.parts, positions)
    return this.selectContract(index)
  }

  update(dt, hitIndex = -1) {
    if (this.done || !this.parts.length || !Number.isFinite(dt) || dt <= 0) return
    if (!validIndex(this.parts, hitIndex) || this.parts[hitIndex].dead) hitIndex = -1
    if (hitIndex !== -1) this._started = true
    if (!this._started) return
    // Subdivide slow frames so fire cannot skip through multiple layers at once.
    const steps = Math.ceil(Math.min(dt, 120) * 30)
    const step = Math.min(dt, 120) / steps
    for (let i = 0; i < steps && !this.done; i++) this._tick(step, hitIndex)
  }

  _tick(dt, hit) {
    this.elapsed += dt
    const {parts,tool}=this
    const firing = hit !== -1 && !parts[hit].dead && !this._refilling
    const target = firing ? parts[hit] : null
    const canIgnite=target&&!target.burning
    const spent=this.exert(dt,firing,tool)
    const speed=this.tier===3?1/1.35:1
    // Once the outer assembly loses its mounting points, remaining loose
    // fittings fall away in sequence instead of spontaneously igniting.
    if(this._shell.length&&this._shell.filter(p=>p.dead).length>=this._shell.length*.62)this._fall+=dt

    // Accumulate heat before igniting anything, independent of chunk order.
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i]
      if (p.dead) continue
      const focused = firing && hit === i && tool.hot
      if (!p.burning && !focused && !(p.material==='metal'&&p.heat>.2))continue
      for (const { j, weight } of this._links[i]) {
        const other = parts[j]
        if (other.dead || other.burning) continue
        if(p.burning)other.incoming+=.43*speed*p.properties.emit*weight/other.properties.resist
        if(p.material==='metal'&&p.heat>other.heat)other.incoming+=.1*(p.heat-other.heat)*weight/other.properties.resist
        if(focused)other.incoming+=tool.power*tool.splash*weight/(other.properties.ignite||1)
      }
    }

    let total = this._destroyed
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i]
      if (p.dead) continue
      const m=p.properties,focused=firing&&hit===i
      const direct=focused&&tool.hot?tool.power/(m.ignite||1.35):0
      const rate=(direct+p.incoming)/Math.sqrt(p.armor)
      p.incoming=0
      if(!p.burning){
        const shielded=p.interior&&!this._destroyed&&!direct
        p.heat=Math.min(shielded?.35:1,Math.max(0,p.heat+dt*(rate||-(m.hard?.19:.05))))
        if(p.heat>=1&&!m.hard)p.burning=true
      }
      const wear=damageRate(p,p.material,tool,focused)/Math.sqrt(p.armor)
      const burn=p.burning?(focused&&tool.hot?1.5:1)/m.burn:0
      p.consumed=Math.min(1,p.consumed+dt*speed*(wear+burn))
      if(p.consumed>=1||this._fall>.4+(i%11)*.09){
        p.flameOut=p.burning
        p.dead=true;p.burning=false;p.heat=0;p.consumed=1
        this._destroyed++
      }
      total+=p.consumed
    }
    this.progress = Math.max(this.progress, total / parts.length)
    this._challenge?.update(this.elapsed, dt, target, canIgnite && target.burning, spent)
    if (this._destroyed === parts.length) this._finish()
  }

  _finish() {
    this.done = true
    this.progress = 1
    const s = this.state
    const i = s.contract
    const { xp:baseXP, embers: base, par } = CONTRACTS[i]
    const time = Math.round(this.elapsed * 100) / 100
    const best = s.bestTimes[i]
    const firstClear = s.completed[i] === 0
    const beatPar = time <= par
    const newMastery = beatPar && !this.tier && (best === null || best > par)
    const promotion = beatPar && this.tier>s.inferno[i]
    if(promotion)s.inferno[i]=this.tier
    const bonus = beatPar ? Math.round(base * 0.25) : 0
    if (this.challenge && !this.challenge.done) this.challenge.failed = true
    const challengeBonus = this.challenge?.done ? Math.round(base * 0.3) : 0
    if (challengeBonus) s.challenges[i]++
    const multiplier=beatPar?1+this.tier*.5:1
    const xp=Math.round(baseXP*multiplier)
    const embers = Math.round((base + bonus + base * 0.1 * s.skills[10])*multiplier) + challengeBonus
    const oldLevel = s.level
    s.completed[i]++
    if(!this.tier)s.bestTimes[i] = best === null ? time : Math.min(time, best)
    s.embers += embers
    s.xp += xp
    while (s.xp >= this.nextXP) {
      s.xp -= this.nextXP
      s.level++
    }
    const levels = s.level - oldLevel
    const shards = levels + Number(newMastery) + Number(promotion)
    s.shards += shards
    this.reward = { xp, embers, shards, levels, firstClear, time, beatPar, newMastery, bonus, promotion, challengeBonus }
    this._save()
  }
}
