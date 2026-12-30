// All rates and thresholds are unitless game values.
function material(group, name, color, description, conductivity, options = {}) {
  return { group, name, color, description, conductivity, capacity: 1, absorb: .5, ...options }
}

export const MATERIALS = {
  pine: material('Woodland', 'Pine', 0xd19a58, 'Leaves a glowing charcoal core.', .16,
    { ignition: .44, duration: 8, power: 1, chars: true }),
  oak: material('Woodland', 'Oak', 0x965f38, 'Warms slowly and glows long after the flames.', .19,
    { ignition: .58, duration: 13, power: 1.1, chars: true, capacity: 1.35 }),
  bark: material('Woodland', 'Bark', 0x67432f, 'Insulates its neighbors as it chars.', .07,
    { ignition: .36, duration: 5, power: .78, chars: true }),
  twigs: material('Woodland', 'Twigs', 0xb47b46, 'A short, bright flare with little left behind.', .13,
    { ignition: .28, duration: 3.6, power: .95 }),
  leaves: material('Woodland', 'Leaves', 0x8d9c47, 'A brief flash that fades quickly in rain.', .09,
    { ignition: .19, duration: 1.9, power: .64, absorb: .85 }),
  straw: material('Woodland', 'Straw', 0xe7bc56, 'A gust sweeps the glow across gaps.', .1,
    { ignition: .22, duration: 2.8, power: .85 }),

  paper: material('Fibers', 'Paper', 0xf7eacb, 'A splash keeps the sheet cool until it dries.', .12,
    { ignition: .18, duration: 2.1, power: .75, absorb: 1 }),
  cardboard: material('Fibers', 'Cardboard', 0xc1925e, 'Holds a flame longer than paper.', .13,
    { ignition: .31, duration: 4.8, power: .87, absorb: .85 }),
  cotton: material('Fibers', 'Cotton', 0xfff8ef, 'Wicks water into neighboring fibers.', .09,
    { ignition: .25, duration: 3.4, power: .73, absorb: 1 }),
  wool: material('Fibers', 'Wool', 0xd9cab5, 'Smolders slowly instead of flaring.', .055,
    { ignition: .49, duration: 7, power: .45, ember: true, absorb: .9 }),
  cork: material('Organics', 'Cork', 0xc5824f, 'Slows heat transfer even as it chars.', .035,
    { ignition: .54, duration: 7, power: .58, chars: true, absorb: .2 }),
  charcoal: material('Organics', 'Charcoal', 0x403c3c, 'Glows without a flame and warms nearby tiles.', .27,
    { ignition: .38, duration: 10, power: .82, ember: true }),
  beeswax: material('Organics', 'Beeswax', 0xffc648, 'Melts, flows downhill and sets again as it cools.', .12,
    { ignition: .63, duration: 8, power: .8, absorb: .1 }),

  clay: material('Masonry', 'Clay', 0xb86343, 'Hardens into brick as it heats up.', .26, { absorb: .85 }),
  brick: material('Masonry', 'Brick', 0x9e4330, 'Shields the far side and stores warmth.', .15, { capacity: 1.5 }),
  ceramic: material('Masonry', 'Ceramic', 0xeae5d7, 'A strong heat shield that sheds water.', .018, { absorb: .08, capacity: 1.4 }),
  glass: material('Masonry', 'Glass', 0xa2d9dc, 'Transmits radiant heat. Sudden cooling can crack hot glass.', .18, { absorb: .05 }),
  steel: material('Metals', 'Steel', 0x8997a6, 'Shares heat with touching tiles.', 1.25, { absorb: .05 }),
  copper: material('Metals', 'Copper', 0xd67c4f, 'The fastest conductor in the tray.', 2.8, { absorb: .05 }),
  stone: material('Terrain', 'Stone', 0x827e79, 'Takes time to warm and cool.', .33, { capacity: 1.8 }),
  sand: material('Terrain', 'Sand', 0xe8c78c, 'A layer on top smothers the glow below.', .085, { absorb: .75 }),
  water: material('Terrain', 'Water', 0x3f99e1, 'Flows downhill and steams away when hot.', .54, { capacity: 1.5 }),
  ice: material('Terrain', 'Ice', 0xa5e3fc, 'Two cold neighbors can freeze water between them.', .43, { capacity: 1.3 }),
  snow: material('Terrain', 'Snow', 0xeaf7ff, 'Melts into water before ice does.', .12),
}

const WIDTH = 21, DEPTH = 15, HEIGHT = 6
const LAYER = WIDTH * DEPTH, SIZE = LAYER * HEIGHT
const sides = [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]]
const faces = [...sides, [0, 1, 0], [0, -1, 0]]
const corners = [[1, 1], [1, -1], [-1, 1], [-1, -1]]
const index = (x, y, z) => y * LAYER + z * WIDTH + x
const valid = (x, y, z) => Number.isInteger(x) && x >= 0 && x < WIDTH &&
  Number.isInteger(y) && y >= 0 && y < HEIGHT && Number.isInteger(z) && z >= 0 && z < DEPTH
const unit = n => Math.max(0, Math.min(1, n))
const component = n => Number.isFinite(n) ? Math.max(-1, Math.min(1, n)) : 0
const known = kind => typeof kind === 'string' && Object.hasOwn(MATERIALS, kind)

function cell(x, y, z, kind) {
  return {
    x, y, z, kind, heat: 0, wet: kind === 'water' ? 1 : 0, consumed: 0,
    burning: false, smolder: false, steam: 0, molten: false, frost: 0,
  }
}

export function createSandbox() {
  const grid = Array(SIZE).fill(null)
  const events = []
  const fractures = []
  // Rebuild only after a topology change. Grid order is also the tie-breaker for flow.
  let ordered = []
  const cells = () => ordered ??= grid.filter(Boolean)
  const get = (x, y, z) => valid(x, y, z) ? grid[index(x, y, z)] : null

  function place(x, y, z, kind) {
    if (!valid(x, y, z) || !known(kind) || get(x, y, z)) return null
    ordered = null
    return grid[index(x, y, z)] = cell(x, y, z, kind)
  }

  function remove(x, y, z) {
    const c = get(x, y, z)
    if (c) {
      grid[index(x, y, z)] = null
      ordered = null
    }
    return c
  }

  function clear() {
    grid.fill(null)
    ordered = []
    events.length = 0
    fractures.length = 0
  }

  function discover(text) {
    if (!events.includes(text)) events.push(text)
  }

  function heat(x, y, z, amount) {
    const c = get(x, y, z)
    if (!c || !Number.isFinite(amount) || amount <= 0) return
    c.heat = unit(c.heat + unit(amount))
  }

  function quench(c, strength) {
    if(c.kind==='glass'&&c.heat*strength>.56){
      remove(c.x,c.y,c.z)
      if(fractures.length<24)fractures.push(c)
      discover('Thermal shock shattered the glass.')
      return
    }
    if (c.burning || c.smolder) discover(`${MATERIALS[c.kind].name} hissed and went out.`)
    if (c.heat > .16) c.steam = unit(c.steam + c.heat * strength * 2)
    c.burning = c.smolder = false
    c.heat *= 1 - strength
    c.wet = unit(c.wet + strength)
  }

  function douse(x, y, z) {
    if (!valid(x, y, z)) return
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      for (let dz = -1; dz <= 1; dz++) {
        const distance = dx * dx + dy * dy + dz * dz
        const c = get(x + dx, y + dy, z + dz)
        if (c && distance <= 2) quench(c, 1 - .23 * distance)
      }
    }
  }

  // Gather from a single snapshot before changing any cell's state.
  const flux = new Float64Array(SIZE)
  const moisture = new Float64Array(SIZE)
  const air = new Float64Array(SIZE)
  const cold = new Uint8Array(SIZE)
  const cover = new Array(SIZE)

  function gather(c, rain) {
    const { x, y, z, heat, wet } = c
    const i = index(x, y, z), m = MATERIALS[c.kind]
    let open = 0, chill = 0, transfer = 0, soak = 0
    const top = get(x, y + 1, z)
    cover[i] = top?.kind
    if (!top) soak += rain * (1.6 + .7 * m.absorb)

    for (const [dx, dy, dz] of faces) {
      const n = get(x + dx, y + dy, z + dz)
      if (!n) {
        if (y + dy >= 0) open++
        continue
      }
      const other = MATERIALS[n.kind]
      // Two surfaces in series: a poor conductor limits the pair.
      const k = 2 * m.conductivity * other.conductivity / (m.conductivity + other.conductivity)
      transfer += (n.heat - heat) * k
      if (n.kind === 'water') soak += 1.6
      else if (n.kind === 'snow' || n.kind === 'ice') {
        if (n.heat < .06) chill++
      } else if (n.wet > wet && (c.kind === 'cotton' || n.kind === 'cotton')) {
        soak += (n.wet - wet) * .8 * m.absorb
      }
    }
    cold[i] = chill
    moisture[i] = soak
    // An open top vents even a tightly packed bed. Under a roof only side gaps count.
    const smothered = top?.kind === 'sand' || top?.kind === 'water' || top?.kind === 'snow'
    air[i] = smothered ? 0 : unit(top ? open / 3 : .65 + open * .12)
    flux[i] = transfer
  }

  function radiate(c, wx, wz) {
    const { x, y, z, burning, smolder, heat } = c
    const m = MATERIALS[c.kind], oxygen = air[index(x, y, z)]
    const power = burning || smolder
      ? m.power * (burning ? .53 : .19) * oxygen
      : Math.max(0, heat - .6) * .08
    if (!power) return
    for (const [dx, dy, dz] of faces) {
      const draft = dx * wx + dz * wz
      const bias = dy > 0 ? 1.75 : dy < 0 ? .36 : 1 + .72 * draft
      let strength = power * bias
      // Only downwind embers reach a third tile. Opaque tiles stop the ray.
      const reach = burning && draft > .65 ? 3 : 2
      for (let d = 1; d <= reach; d++) {
        const tx = x + dx * d, ty = y + dy * d, tz = z + dz * d
        if (!valid(tx, ty, tz)) break
        const j = index(tx, ty, tz), target = grid[j]
        if (target) {
          flux[j] += strength * (1 - target.heat)
          if (target.kind !== 'glass') break
          strength *= .55
        }
        strength *= .32
      }
    }
    // A diagonal needs both side gaps open; heat cannot cut through a wall corner.
    for (const [dx, dz] of corners) {
      const target = get(x + dx, y, z + dz)
      if (!target || get(x + dx, y, z) || get(x, y, z + dz)) continue
      const draft = (dx * wx + dz * wz) * Math.SQRT1_2
      flux[index(target.x, y, target.z)] += power * (.4 + .26 * draft) * (1 - target.heat)
    }
  }

  function phase(c, i, dt) {
    if (c.kind === 'water') {
      c.wet = 1
      c.frost = unit(c.frost + dt * (cold[i] >= 2 && c.heat < .04 ? .5 : -1))
      if (c.frost === 1) {
        Object.assign(c, cell(c.x, c.y, c.z, 'ice'))
        discover('Cold neighbors froze water into ice.')
      } else if (c.heat > .5) {
        const vapor = (c.heat - .5) * dt * 1.8
        c.consumed = unit(c.consumed + vapor)
        c.heat -= vapor * .36
        c.steam = unit(c.steam + vapor * 6)
        if (c.consumed === 1) {
          discover('Water evaporated into steam.')
          remove(c.x, c.y, c.z)
        }
      }
    } else if (c.kind === 'ice' || c.kind === 'snow') {
      const melt = c.kind === 'ice' ? .31 : .12
      if (c.heat >= melt) {
        discover(`${MATERIALS[c.kind].name} melted into water.`)
        c.kind = 'water'
        c.heat -= melt
        c.wet = 1
      }
    } else if (c.kind === 'clay' && c.heat >= .76 && c.wet < .1) {
      c.kind = 'brick'
      discover('Clay hardened into brick.')
    } else if (c.kind === 'beeswax') {
      if (!c.molten && c.heat >= .25) {
        c.molten = true
        discover('Beeswax melted into a puddle.')
      } else if (c.molten && c.heat < .14) {
        c.molten = false
        discover('The wax cooled and set again.')
      }
    }
  }

  function react(c, dt, breeze) {
    const i = index(c.x, c.y, c.z), m = MATERIALS[c.kind], oxygen = air[i]
    c.steam = unit(c.steam - dt * .75)
    const loss = (.17 + .09 * breeze) * (.45 + .55 * oxygen)
    c.heat = unit(c.heat + dt * (flux[i] - loss * c.heat) / m.capacity)
    if (c.kind !== 'water') {
      c.wet = unit(c.wet + dt * moisture[i])
      const evaporated = Math.min(c.wet, dt * Math.max(0, c.heat - .08) * 1.8)
      c.wet = unit(c.wet - evaporated - dt * (.045 + breeze * .06 + .08 * (1 - m.absorb)))
      c.heat = unit(c.heat - evaporated * 1.35)
      c.steam = unit(c.steam + evaporated * 4)
    }
    phase(c, i, dt)
    if (!m.ignition) return
    const active = c.burning || c.smolder
    if (cover[i] === 'water' || (active && c.wet > .22)) {
      quench(c, .8)
      return
    }
    if (cover[i] === 'sand' || cover[i] === 'snow') {
      if (active) discover(`${MATERIALS[cover[i]].name} smothered the glow.`)
      c.burning = c.smolder = false
      c.heat = unit(c.heat - dt * .8)
      return
    }
    const ready = c.heat >= m.ignition + c.wet * .6 && c.wet < .18
    if (!(active ? c.heat >= m.ignition * .45 : ready)) {
      c.burning = c.smolder = false
      return
    }
    c.smolder = !!m.ember || oxygen < .55
    c.burning = !c.smolder
    if (!active) discover(`${m.name} ${c.smolder ? 'began to smolder' : 'caught fire'}.`)
    const rate = oxygen * (1 + breeze * .32)
    const target = c.smolder ? .72 : 1
    c.heat = unit(c.heat + dt * rate * (target - c.heat) * 4)
    c.consumed = unit(c.consumed + dt * rate * (c.smolder && !m.ember ? .35 : 1) / m.duration)
    if (c.consumed < 1) return
    if (m.chars) {
      discover(`${m.name} turned to glowing charcoal.`)
      c.kind = 'charcoal'
      c.consumed = 0
      c.burning = false
      c.smolder = true
    } else {
      discover(`${m.name} burned away.`)
      remove(c.x, c.y, c.z)
    }
  }

  function settle() {
    for (const c of cells()) {
      if (!c.y) continue
      const from = index(c.x, c.y, c.z)
      let { x, y, z } = c
      if (c.kind === 'water' || c.molten) {
        // Liquids spill over a free edge, but stay still on level ground.
        if (get(x, y - 1, z)) {
          for (let k = 0; k < 4; k++) {
            const [dx, , dz] = sides[(from + k) % 4]
            if (!valid(x + dx, y, z + dz) || get(x + dx, y, z + dz) || get(x + dx, y - 1, z + dz)) continue
            x += dx
            z += dz
            break
          }
        }
      }
      while (y && !get(x, y - 1, z)) y--
      if (y === c.y) continue
      grid[from] = null
      grid[index(x, y, z)] = c
      Object.assign(c, { x, y, z })
      ordered = null
    }
  }

  function step(dt, wind, rain) {
    if (!Number.isFinite(dt) || dt <= 0) return
    dt = Math.min(dt, .05)
    const wx = component(wind?.x), wz = component(wind?.z)
    const breeze = unit(Math.hypot(wx, wz))
    rain = unit(component(rain))
    const frame = cells()
    for (const c of frame) gather(c, rain)
    for (const c of frame) radiate(c, wx, wz)
    for (const c of frame) react(c, dt, breeze)
    settle()
  }

  // Copy simulation fields only: callers may attach render objects to live cells.
  function serialize() {
    return { version: 1, cells: cells().map(({ x, y, z, kind, heat, wet, consumed, burning, smolder, steam, molten, frost }) =>
      ({ x, y, z, kind, heat, wet, consumed, burning, smolder, steam, molten, frost })) }
  }

  function restore(data) {
    if (data?.version !== 1 || !Array.isArray(data.cells) || data.cells.length > SIZE) return false
    const next = new Map()
    for (const saved of data.cells) {
      if (!saved || !valid(saved.x, saved.y, saved.z) || !known(saved.kind)) return false
      const { x, y, z, kind } = saved, i = index(x, y, z)
      if (next.has(i)) return false
      const c = cell(x, y, z, kind)
      for (const key of ['heat', 'wet', 'consumed', 'steam', 'frost']) {
        if (!Number.isFinite(saved[key]) || saved[key] < 0 || saved[key] > 1) return false
        c[key] = saved[key]
      }
      for (const key of ['burning', 'smolder', 'molten']) {
        if (typeof saved[key] !== 'boolean') return false
        c[key] = saved[key]
      }
      if ((c.burning && c.smolder) || ((c.burning || c.smolder) && !MATERIALS[kind].ignition) ||
          (c.molten && kind !== 'beeswax') || (c.frost && kind !== 'water')) return false
      next.set(i, c)
    }
    clear()
    for (const [i, c] of next) grid[i] = c
    ordered = null
    return true
  }

  return { get cells() { return cells() }, get, place, remove, step, heat, douse, clear, serialize, restore, events, fractures }
}
