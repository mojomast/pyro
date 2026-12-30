import test from 'node:test'
import assert from 'node:assert/strict'
import { createDistrictSim } from './district-sim.js'
import { MATERIALS, SKILLS, workProfile } from './workshop.js'

function profile(tool, ranks = {}, upgraded = true) {
  return workProfile({ tool, owned: [true, upgraded, true, true, true], skills: SKILLS.map((_, i) => ranks[i] ?? 0) })
}
const club = profile(1, {}, false)
const sledge = profile(1), cutter = profile(2), breaker = profile(3), saw = profile(4)

function box(role, kind, x, y = .5, z = 0, w = 1, h = 1, d = 1) {
  return {
    site: 0, zone: Number(x > 0) + 2 * Number(z < 0), name: role, role, kind, x, y, z,
    minX: x - w / 2, maxX: x + w / 2, minY: y - h / 2, maxY: y + h / 2,
    minZ: z - d / 2, maxZ: z + d / 2,
  }
}

function building(count = 4, kind = 'wood') {
  const parts = []
  for (let zone = 0; zone < 4; zone++) {
    const x = zone % 2 ? 1 : -1, z = zone < 2 ? 1 : -1
    parts.push(box('support', kind, x * 6.7, 3, z * 5.7, .5, 6, .5))
    if (zone + 4 < count) parts.push(box('support', kind, x * 6.7, 3, z * 2, .5, 6, .5))
    parts.push(
      box('roof', 'metal', x * 3.5, 6.1, z * 3, 7, .2, 6),
      box('wall', 'stone', x * 3.5, 1, z * 5.8, 6.5, 2, .4),
      box('window', 'glass', x * 3.5, 3, z * 5.8, 6.5, 2, .2),
      box('detail', 'glass', x * 3, 5.8, z * 2, 2, .4, .4),
      box('prop', 'fabric', x * 4, .5, z * 3),
      box('objective', 'metal', x * 1.5, .5, z * 1.5),
    )
  }
  return parts
}

function run(sim, seconds, ...args) {
  const events = []
  for (let i = 0; i < Math.round(seconds * 20); i++) {
    events.push(...sim.update(.05, ...args))
  }
  return events
}

test('Time is capped; an isolated flame goes out, retaining permanent damage', () => {
  const p = box('prop', 'wood', 0)
  const sim = createDistrictSim([p], [{}])
  assert.equal(sim.active, false)
  for (const dt of [0, -1, NaN, Infinity]) assert.deepEqual(sim.update(dt, 0), [])
  assert.equal(p.heat, 0)
  sim.update(10, 0)
  assert.ok(p.heat > 0 && p.heat < .2)
  run(sim, 1, 0)
  assert.equal(sim.progress(0).burning, 1)
  assert.equal(sim.active, true)
  assert.deepEqual(run(sim, 10), [])
  assert.equal(p.heat, 0)
  assert.ok(!p.burning && !p.dead && p.consumed > 0 && p.consumed < 1)
  assert.equal(sim.active, false)
  assert.deepEqual(run(sim, 5, 0), [{ index: 0, reason: 'burn' }])
  assert.deepEqual(run(sim, 1, 0, saw), [])
  assert.equal(sim.active, false)
})

test('Wood chars more slowly under the same flame as the char layer grows', () => {
  const p = box('prop', 'wood', 0)
  const sim = createDistrictSim([p], [{}])
  run(sim, 1, 0)
  const first = p.consumed
  run(sim, 1, 0)
  const second = p.consumed
  run(sim, 1, 0)
  assert.ok(p.burning && p.consumed > second && p.consumed - second < second - first)
})

test('Heat follows touching surfaces, respects material and stays within its site', () => {
  const parts = [
    box('wall', 'wood', 0, .5, 0, 12), box('prop', 'paper', 6.5),
    box('prop', 'stone', -6.5), box('prop', 'rubber', 10),
    { ...box('objective', 'paper', 6.5), site: 1 },
  ]
  const sim = createDistrictSim(parts, [{}, {}])
  run(sim, 2.6, 0)
  assert.ok(parts[1].burning)
  assert.ok(!parts[2].burning && parts[2].heat > 0 && parts[2].heat < parts[1].heat)
  assert.equal(parts[3].heat, 0)
  assert.equal(parts[4].heat, 0)
  assert.ok(run(sim, 4).some(e => e.index === 1 && e.reason === 'burn'))
  assert.equal(sim.progress(1).objectivesLeft, 1)
})

test('Every combustible can burn; rubber takes longer to catch and burn through than paper', () => {
  const times = {}
  for (const [kind, mat] of Object.entries(MATERIALS)) {
    if (mat.hard) continue
    const p = box('prop', kind, 0)
    const sim = createDistrictSim([p], [{}])
    let lit
    for (let tick = 1; tick <= 200; tick++) {
      const events = sim.update(.05, 0)
      if (p.burning) lit ??= tick
      if (p.dead) {
        assert.deepEqual(events, [{ index: 0, reason: 'burn' }])
        times[kind] = { lit, duration: tick - lit }
        break
      }
    }
    assert.ok(lit && p.dead, kind)
  }
  assert.ok(times.rubber.lit > times.paper.lit)
  assert.ok(times.rubber.duration > times.paper.duration)
})

test('Hot steel conducts through contact after the torch stops, independent of part order', () => {
  const parts = [box('prop', 'metal', 0), box('prop', 'metal', 1), box('prop', 'metal', 2.5)]
  for (const order of [parts, [...parts].reverse()]) {
    const sim = createDistrictSim(order, [{}])
    run(sim, 3, order.indexOf(parts[0]))
    const before = parts.map(p => p.heat)
    run(sim, .5)
    assert.ok(parts[0].heat < before[0] && parts[1].heat > before[1])
    assert.equal(parts[2].heat, 0)
    assert.ok(parts.every(p => !p.burning && p.consumed === 0))
    run(sim, 20)
    assert.ok(!sim.active && parts.every(p => p.heat === 0))
  }
})

test('Hard parts never ignite; residual heat can fracture brittle parts but cannot burn through steel or masonry', () => {
  for (const kind of ['glass', 'crystal', 'metal', 'stone', 'brick']) {
    const p = box('prop', kind, 0)
    const sim = createDistrictSim([p], [{}])
    for (let i = 0; i < 100 && !p.dead; i++) {
      sim.update(.1, 0)
      assert.equal(p.burning, false, kind)
    }
    assert.equal(p.dead, !!MATERIALS[kind].brittle, kind)
    if (!p.dead) assert.equal(p.consumed, 0)
  }
  const pane = box('window', 'glass', 0)
  const sim = createDistrictSim([pane], [{}])
  run(sim, 1.65, 0)
  assert.ok(pane.consumed > 0 && !pane.dead)
  assert.deepEqual(run(sim, 4), [{ index: 0, reason: 'break' }])
})

test('Only impacts chip masonry; a cut requires direct contact on hot steel', () => {
  for (const kind of ['stone', 'brick']) {
    const p = box('wall', kind, 0)
    const sim = createDistrictSim([p], [{}])
    run(sim, 5, 0, cutter)
    run(sim, 5, 0, saw)
    assert.equal(p.consumed, 0)
    assert.deepEqual(run(sim, 1, 0, breaker), [{ index: 0, reason: 'break' }])
  }
  const p = box('prop', 'metal', 0)
  const sim = createDistrictSim([p], [{}])
  run(sim, .25, 0, cutter)
  assert.ok(p.heat > 0 && p.consumed === 0)
  run(sim, .3, 0, cutter)
  const cut = p.consumed
  assert.ok(cut > 0 && cut < 1)
  run(sim, 20)
  assert.equal(p.consumed, cut)
  assert.equal(p.heat, 0)
})

test('Breaking an empty drum leaves the neighbouring support and other sites intact', () => {
  for (const tool of [club, cutter, saw]) {
    const parts = [box('cell', 'metal', 0), box('support', 'metal', 1), { ...box('prop', 'paper', 10), site: 1 }]
    const sim = createDistrictSim(parts, [{}, {}])
    assert.deepEqual(run(sim, 5, 0, tool), [{ index: 0, reason: 'break' }])
    assert.equal(parts[1].consumed, 0)
    assert.equal(parts[2].heat, 0)
    assert.deepEqual(sim.embers, [])
  }
})

test('Only sustained fire lofts embers; they travel before heating nearby combustible fuel', () => {
  const parts = [box('prop', 'wood', 0), box('prop', 'wood', 1), box('prop', 'wood', -1),
    { ...box('window', 'glass', 10), site: 1 }, { ...box('prop', 'paper', 18), site: 1 },
    { ...box('prop', 'paper', 30), site: 2 },
    { ...box('prop', 'paper', -12), site: 2 }, { ...box('roof', 'metal', -12, 3, 0, 6, .2), site: 2 },
    { ...box('prop', 'paper', 0, .5, 12), site: 2 }, { ...box('wall', 'stone', 0, 3, 6, 4, 6), site: 2 }]
  const sim = createDistrictSim(parts, [{}, {}, {}])
  run(sim, 1, 0)
  assert.equal(sim.embers.length, 0)
  run(sim, 1, 1)
  run(sim, 1, 2)
  for (let i = 0; i < 40 && !sim.embers.length; i++) sim.update(.05)
  assert.equal(sim.embers.length, 1)
  const ember = sim.embers[0]
  assert.ok(parts[ember.from].burning && ember.to === 4 && ember.duration > 1)
  run(sim, .5)
  assert.ok(ember.t > 0 && ember.t < 1 && parts[4].heat === 0)
  run(sim, 1.5)
  assert.equal(parts[4].burning, true)
  assert.equal(parts[3].heat, 0)
  assert.equal(parts[5].heat, 0)
  assert.equal(parts[6].heat, 0)
  assert.equal(parts[8].heat, 0)
})

test('Workshop training affects only the appropriate tools and stages of damage', () => {
  function work(kind, tool, seconds = .2, initial = {}) {
    const p = box('prop', kind, 0)
    const sim = createDistrictSim([p], [{}])
    Object.assign(p, initial)
    run(sim, seconds, 0, tool)
    return p
  }
  assert.ok(work('wood', profile(0, { 0: 2 })).heat > work('wood', profile(0)).heat)
  assert.ok(work('wood', profile(4, { 5: 1 })).consumed > work('wood', saw).consumed)
  assert.ok(work('wood', profile(1, { 4: 2 })).consumed > work('wood', sledge).consumed)
  assert.ok(work('stone', profile(1, { 6: 2 })).consumed > work('stone', sledge).consumed)
  const follow = profile(1, { 7: 1 })
  assert.equal(work('wood', follow).consumed, work('wood', sledge).consumed)
  assert.ok(work('wood', follow, .2, { consumed: .5 }).consumed > work('wood', sledge, .2, { consumed: .5 }).consumed)
  const cut = (tool, heat) => work('metal', tool, .1, { heat }).consumed
  assert.ok(cut(profile(2, { 1: 2 }), .5) > cut(cutter, .5))
  assert.equal(cut(profile(2, { 3: 1 }), .5), cut(cutter, .5))
  assert.equal(cut(profile(2, { 3: 1 }), .9), 2 * cut(cutter, .9))
})

test('A brief application of the torch in a dense timber building cannot clear the site', () => {
  const parts = building()
  for (const p of parts) p.kind = 'wood'
  const sim = createDistrictSim(parts, [{}])
  run(sim, 1, 1)
  run(sim, 90)
  assert.equal(sim.active, false)
  assert.equal(sim.progress(0).collapsed, false)
  assert.ok(parts.filter(p => p.role === 'support').every(p => !p.dead))
})

test('Redundant supports hold a quarter until the last fails, then only that quarter drops', () => {
  const parts = building(8, 'stone')
  const sim = createDistrictSim(parts, [{}])
  const roof = parts.find(p => p.role === 'roof')
  run(sim, 11, 0, club)
  assert.ok(parts[0].dead && !roof.falling && !roof.dead)
  for (let i = 0; i < 240 && !parts[1].dead; i++) sim.update(.05, 1, club)
  assert.ok(roof.falling && !roof.dead && sim.active)
  assert.equal(sim.progress(0).collapsed, false)
  const falls = run(sim, 2)
  assert.ok(falls.length >= 4)
  assert.ok(falls.every(e => e.reason === 'collapse' && parts[e.index].zone === 0))
  assert.ok(roof.dead && !roof.falling)
  assert.ok(parts.filter(p => p.zone !== 0).every(p => !p.dead && !p.falling))
  assert.equal(sim.progress(0).objectivesLeft, 4)
})

test('A district tracks simultaneous burns, staggered collapse and independent objectives', () => {
  const sites = Array.from({ length: 6 }, () => ({}))
  const parts = sites.flatMap((_, site) => building().map(p => ({ ...p, site })))
  const sim = createDistrictSim(parts, sites)
  const fresh = { destroyed: 0, total: 28, burning: 0, objectivesLeft: 4, objectivesTotal: 4, collapsed: false }
  assert.deepEqual(sim.progress(5), fresh)
  run(sim, 2.5, 0)
  const events = []
  for (let i = 0; i < 600 && !sim.progress(5).collapsed; i++) {
    const hit = parts.findIndex(p => p.site === 5 && p.role === 'support' && !p.dead && !p.falling)
    const frame = sim.update(.05, hit, sledge)
    for (const { index } of frame) assert.ok(parts[index].dead && !parts[index].falling)
    events.push(...frame)
  }
  assert.ok(!parts[0].burning && parts[0].heat < .25)
  assert.ok(parts[0].consumed > 0)
  assert.deepEqual(sim.progress(3), fresh)
  assert.deepEqual(sim.progress(5), { ...fresh, destroyed: 24, collapsed: true })
  assert.equal(events.filter(e => e.reason === 'break' && parts[e.index].role === 'support').length, 3)
  for (const [i, p] of parts.entries()) {
    if (p.site === 5 && !p.dead) {
      assert.equal(p.role, 'objective')
      events.push(...run(sim, 2, i, saw))
    }
  }
  assert.equal(events.length, 28)
  assert.equal(new Set(events.map(e => e.index)).size, 28)
  assert.deepEqual(sim.progress(5), { ...fresh, destroyed: 28, objectivesLeft: 0, collapsed: true })
  assert.equal(parts[0].heat, 0)
  assert.equal(sim.active, false)
})

test('Loading a partial loss resumes only the unfinished sections of its quarter', () => {
  const parts = building(8)
  const sim = createDistrictSim(parts, [{}], [1, 0, 2, 1, -1, 500, '3'])
  assert.equal(sim.progress(0).destroyed, 3)
  assert.ok(parts[2].dead && parts[3].falling && sim.active)
  const events = run(sim, 3)
  assert.ok(events.length > 0)
  for (const { index, reason } of events) {
    assert.ok(index > 2 && parts[index].zone === 0)
    assert.equal(reason, 'collapse')
  }
  assert.equal(sim.progress(0).collapsed, false)
  assert.equal(sim.active, false)
})

test('Reloading during a full collapse finishes it once and preserves objective progress', () => {
  const parts = building()
  const saved = [0, 7, 14, 1, 6] // Three posts, one roof and one objective.
  const sim = createDistrictSim(parts, [{}], saved)
  assert.equal(sim.progress(0).objectivesLeft, 3)
  assert.equal(sim.progress(0).destroyed, saved.length)
  assert.ok(sim.active && parts[21].falling)
  const events = run(sim, 3)
  assert.equal(events.length, 20)
  assert.ok(events.every(e => !saved.includes(e.index) && e.reason === 'collapse'))
  assert.ok(parts.every(p => p.dead || p.role === 'objective'))
  assert.equal(sim.progress(0).collapsed, true)
  const complete = createDistrictSim(parts, [{}], saved.concat(events.map(e => e.index)))
  assert.equal(complete.active, false)
  assert.deepEqual(complete.progress(0), {
    destroyed: 25, total: 28, objectivesLeft: 3, objectivesTotal: 4, burning: 0, collapsed: true,
  })
  assert.deepEqual(complete.update(.1, 0, saw), [])
  assert.deepEqual(run(complete, 2, 13, saw), [{ index: 13, reason: 'break' }])
})

test('The club hammer drops a frame in 40–60 seconds; upgrades and specialist tools save time', () => {
  for (const count of [4, 5, 6, 7, 8]) for (const kind of ['wood', 'metal', 'stone']) {
    const specialist = { wood: saw, metal: cutter, stone: breaker }[kind]
    for (const tool of [club, sledge, specialist]) {
      const parts = building(count, kind)
      const sim = createDistrictSim(parts, [{}])
      let seconds = 0
      while (seconds < 65 && !sim.progress(0).collapsed) {
        const hit = parts.findIndex(p => p.role === 'support' && !p.dead && !p.falling)
        sim.update(.1, hit, tool)
        seconds += .1
      }
      assert.ok(tool === club ? seconds >= 40 && seconds <= 60 : seconds < (tool === sledge ? 33 : 16),
        `${count} ${kind} columns with ${tool.name}: ${seconds}s`)
    }
  }
})
