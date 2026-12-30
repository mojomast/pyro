import { MATERIALS, SKILLS, damageRate, workProfile } from './workshop.js'

const torch = workProfile({ tool: 0, owned: [true], skills: SKILLS.map(() => 0) })

// Measure the gap between surfaces: a long lintel can touch two distant posts.
function proximity(a, b) {
  const dx = Math.max(0, a.minX - b.maxX, b.minX - a.maxX)
  const dy = Math.max(0, a.minY - b.maxY, b.minY - a.maxY)
  const dz = Math.max(0, a.minZ - b.maxZ, b.minZ - a.maxZ)
  return Math.max(0, 1 - Math.hypot(dx, dy, dz) / 2.25) ** 2
}

// Intersect the same arc drawn in district.js with the intact building shell.
function blocksEmber(a, b, wall) {
  let enter = 0, exit = 1
  for (const axis of ['x', 'z']) {
    const delta = b[axis] - a[axis]
    const min = (axis === 'x' ? wall.minX : wall.minZ) - a[axis]
    const max = (axis === 'x' ? wall.maxX : wall.maxZ) - a[axis]
    if (!delta) {
      if (min > 0 || max < 0) return false
      continue
    }
    enter = Math.max(enter, (delta > 0 ? min : max) / delta)
    exit = Math.min(exit, (delta > 0 ? max : min) / delta)
    if (exit < enter) return false
  }
  const slope = b.y - a.y + 20
  const height = t => a.y + t * (slope - 20 * t)
  const peak = Math.max(enter, Math.min(exit, slope / 40))
  return height(peak) >= wall.minY && Math.min(height(enter), height(exit)) <= wall.maxY
}

export function createDistrictSim(parts, sites, destroyedIndices = []) {
  const destroyed = new Set(destroyedIndices)
  const buildings = Array.from(sites, () => ({
    indices: [], supports: 0, lost: 0, standing: [0, 0, 0, 0], floor: Infinity,
    active: false, failing: false, pending: 0, fireTime: 0,
  }))
  const links = parts.map(() => [])
  const incoming = new Float64Array(parts.length)
  const contacts = new Uint16Array(parts.length)
  const delay = new Float64Array(parts.length)
  const embers = []
  const shell = parts.filter(p => p.role === 'roof' || p.role === 'wall' || p.role === 'window')

  parts.forEach((p, i) => {
    const dead = destroyed.has(i)
    Object.assign(p, { heat: 0, consumed: dead ? 1 : 0, burning: false, dead, falling: false })
    const building = buildings[p.site]
    if (p.role === 'support') {
      building.supports++
      building.standing[p.zone]++
      building.floor = Math.min(building.floor, p.minY)
    }
    for (const j of building.indices) {
      if (dead || parts[j].dead) continue
      const weight = proximity(p, parts[j])
      if (!weight) continue
      if (weight === 1) {
        contacts[i]++
        contacts[j]++
      }
      links[i].push({ index: j, weight })
      links[j].push({ index: i, weight })
    }
    building.indices.push(i)
  })

  function failSupport(building, post) {
    building.lost++
    building.standing[post.zone]--
    if (building.failing) return
    building.failing = building.lost >= Math.ceil(building.supports * .6)
    if (!building.failing && building.standing[post.zone]) return

    for (const i of building.indices) {
      const p = parts[i]
      if (p.dead || p.falling || p.role==='cell' || (!building.failing && p.zone !== post.zone)) continue
      // Ground targets remain reachable in the rubble. Elevated contents fall
      // with their floor; loose ground furniture survives a local failure.
      if (p.minY <= building.floor + .3 &&
          (p.role === 'objective' || (p.role === 'prop' && !building.failing))) continue
      const distance = Math.hypot(p.x - post.x, p.z - post.z)
      delay[i] = .12 + distance * .065 + (p.role === 'roof' ? 0 : .24)
      p.falling = true
      building.pending++
      building.active = true
    }
  }

  // All saved losses must be marked before rebuilding the load paths. Only
  // surviving pieces of an interrupted collapse need fresh fall events.
  for (const p of parts) {
    if (p.dead && p.role === 'support') failSupport(buildings[p.site], p)
  }

  // A sustained fire can loft burning fragments of timber or paper. A
  // landing deposits heat; dense fuel may need several embers to catch.
  function loftEmber(from) {
    const source = parts[from]
    let to = -1, range = 25
    for (const [i, p] of parts.entries()) {
      if (p.site === source.site || p.dead || p.falling || p.burning || MATERIALS[p.kind].hard) continue
      const distance = Math.hypot(source.x - p.x, source.y - p.y, source.z - p.z)
      if (distance < range && !shell.some(wall => wall !== source && wall !== p &&
          !wall.dead && !wall.falling && blocksEmber(source, p, wall))) {
        range = distance
        to = i
      }
    }
    if (to >= 0) embers.push({ from, to, t: 0, duration: Math.max(.25, range / 11) })
  }

  function workPart(p, dt, tool, netHeat, building, focused) {
    const mat = MATERIALS[p.kind]
    const post = p.role === 'support'
    const flame = focused && tool.hot ? tool.power : 0
    const direct = mat.hard ? flame * mat.catch : flame / (mat.ignite + (post ? 1.6 : .6))
    const loss = flame ? 0 : p.burning ? .22 : .025 + .15 * p.heat
    p.heat = Math.max(0, Math.min(1, p.heat + dt * (direct + netHeat - loss)))

    // Load-bearing sections are larger than loose fittings. More posts
    // share the same load, so each has a smaller cross section.
    const strength = post ? 42 * Math.sqrt(mat.impact) / Math.ceil(building.supports * .6)
      : p.role === 'wall' || p.role === 'roof' ? 3 : 2
    let damage = damageRate(p, p.kind, tool, focused) / strength
    if (p.burning) {
      // Char insulates the remaining wood as the surface burns away.
      const insulation = p.kind === 'wood' ? 1 + .6 * p.consumed : 1
      const burn = mat.burn * insulation * (post ? 1.6 : .65)
      damage += ((post ? .4 : .8) + .4 * flame + .25 * Math.max(0, netHeat)) / burn
      if (p.heat <= .25) p.burning = false
    } else if (!mat.hard && p.heat === 1) {
      p.burning = true
    }
    p.consumed = Math.min(1, p.consumed + dt * damage)
  }

  function tick(building, dt, hit, tool, events) {
    // Gather first so newly lit pieces cannot relay heat in the same step.
    let source = -1
    for (const i of building.indices) {
      const p = parts[i]
      if (p.dead || p.falling) continue
      const spill = i === hit && tool.hot ? tool.power * tool.splash : 0
      const steel = p.kind === 'metal' && p.heat > 0
      if (!p.burning && !spill && !steel) continue
      const flux = p.burning ? .45 * MATERIALS[p.kind].emit * p.heat : 0
      let hotNeighbors = 0
      for (const { index: j, weight } of links[i]) {
        const other = parts[j]
        if (other.dead || other.falling) continue
        if (other.burning && other.heat > .65) hotNeighbors++
        const radiant = (spill + flux * (other.y < p.y ? .75 : 1)) * weight * MATERIALS[other.kind].catch
        incoming[j] += other.role === 'support' ? radiant * .15 : radiant
        if (steel && weight === 1 && p.heat > other.heat) {
          const transfer = .35 * (p.heat - other.heat) / contacts[i]
          incoming[i] -= transfer
          incoming[j] += transfer
        }
      }
      if (hotNeighbors >= 2 && p.burning && p.heat > .65 &&
          (p.kind === 'wood' || p.kind === 'paper' || p.kind === 'cardboard') &&
          (source < 0 || p.y > parts[source].y)) source = i
    }
    building.fireTime = source >= 0 ? building.fireTime + dt : 0
    if (building.fireTime >= 1.5) {
      loftEmber(source)
      building.fireTime = 0
    }

    building.active = false
    const start = events.length
    for (const i of building.indices) {
      const p = parts[i]
      if (p.dead) continue
      if (p.falling) {
        delay[i] -= dt
        if (delay[i] > 0) continue
        building.pending--
      } else {
        const netHeat = incoming[i]
        incoming[i] = 0
        if (!(p.heat || i === hit || netHeat)) continue
        workPart(p, dt, tool, netHeat, building, i === hit)
        if (p.consumed < 1) {
          if (p.heat > 0) building.active = true
          continue
        }
      }

      // Preserve the actual scorch level on intact pieces falling as debris.
      events.push({ index: i, reason: p.falling ? 'collapse' : p.burning ? 'burn' : 'break' })
      p.dead = true
      p.burning = p.falling = false
      p.heat = 0
    }

    // Resolve simultaneous losses only after the thermal pass. Every falling
    // piece gets its own event when the failure wave reaches it.
    for (let k = start; k < events.length; k++) {
      const p = parts[events[k].index]
      if (p.role === 'support') failSupport(building, p)
    }
    if (building.pending) building.active = true
  }

  function update(dt, hitIndex = -1, tool = torch) {
    const events = []
    if (!Number.isFinite(dt) || dt <= 0) return events
    const target = parts[hitIndex]
    const focused = target && !target.dead && !target.falling ? buildings[target.site] : null
    dt = Math.min(.15, dt)
    for(let i=embers.length-1;i>=0;i--){
      const ember=embers[i]
      ember.t+=dt/ember.duration
      if(ember.t>=1){
        const p = parts[ember.to]
        if (!p.dead && !p.falling && !MATERIALS[p.kind].hard) {
          p.heat = Math.min(1, p.heat + .65 * MATERIALS[p.kind].catch)
          p.burning = p.burning || p.heat === 1
          buildings[p.site].active = true
        }
        embers.splice(i,1)
      }
    }
    const steps = Math.ceil(dt * 30)
    for (const building of buildings) {
      for (let n = 0; n < steps && (building.active || building === focused); n++) {
        tick(building, dt / steps, hitIndex, tool, events)
      }
    }
    return events
  }

  function progress(siteIndex) {
    const { indices, failing, pending } = buildings[siteIndex]
    let destroyed = 0, objectivesLeft = 0, objectivesTotal = 0, burning = 0
    for (const i of indices) {
      const p = parts[i]
      if (p.dead) destroyed++
      if (p.burning) burning++
      if (p.role === 'objective') {
        objectivesTotal++
        if (!p.dead) objectivesLeft++
      }
    }
    return {
      destroyed, total: indices.length, objectivesLeft, objectivesTotal, burning,
      collapsed: failing && !pending,
    }
  }

  return { update, progress, embers, get active() { return !!embers.length||buildings.some(b => b.active) } }
}
