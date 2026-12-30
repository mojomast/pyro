import test from 'node:test'
import assert from 'node:assert/strict'
import { createSandbox, MATERIALS } from './sandbox-sim.js'
import {populate,presets} from './experiments.js'

function run(sim, seconds, wind, rain) {
  for (let i = 0; i < Math.round(seconds * 20); i++) sim.step(.05, wind, rain)
}

function torch(sim, c, seconds) {
  for (let i = 0; i < Math.round(seconds * 20); i++) {
    sim.heat(c.x, c.y, c.z, .075)
    sim.step(.05)
  }
}

test('All 24 palette materials have tips, colors and distinct placeable IDs', () => {
  const ids = 'pine oak bark twigs leaves straw paper cardboard cotton wool cork charcoal beeswax clay brick ceramic glass steel copper stone sand water ice snow'
  assert.deepEqual(Object.keys(MATERIALS).sort(), ids.split(' ').sort())
  const sim = createSandbox()
  for (const [kind, m] of Object.entries(MATERIALS)) {
    assert.ok(m.name && m.description && m.group && !m.hidden)
    assert.ok(Number.isInteger(m.color) && m.color >= 0 && m.color <= 0xffffff)
    assert.equal(sim.place(0, 0, 0, kind).kind, kind)
    sim.clear()
  }
})

test('Tray boundaries, occupancy, removal and invalid inputs', () => {
  const sim = createSandbox()
  const corner = sim.place(20, 5, 14, 'oak')
  assert.equal(sim.get(20, 5, 14), corner)
  assert.equal(sim.place(20, 5, 14, 'snow'), null)
  for (const p of [[-1, 0, 0], [21, 0, 0], [0, 6, 0], [0, 0, 15], [0, -1, 0], [0, 0, -1], [.5, 0, 0], [NaN, 0, 0]]) {
    assert.equal(sim.get(...p), null)
    assert.equal(sim.place(...p, 'pine'), null)
    assert.equal(sim.remove(...p), null)
  }
  for (const kind of ['__proto__', 'constructor', 'unknown', null, ['oak']]) assert.equal(sim.place(0, 0, 0, kind), null)
  for (const bad of [0, -1, NaN, Infinity]) {
    sim.heat(20, 5, 14, bad)
    sim.step(bad)
  }
  assert.equal(corner.heat, 0)
  assert.equal(corner.y, 5)
  assert.deepEqual(sim.cells, [corner])
  assert.equal(sim.remove(20, 5, 14), corner)
  assert.equal(sim.cells.length, 0)
})

test('Touching metals conduct faster than masonry, with copper ahead of steel', () => {
  function conduction(kind) {
    const sim = createSandbox()
    sim.place(0, 0, 0, kind)
    const neighbor = sim.place(1, 0, 0, kind)
    sim.heat(0, 0, 0, .5)
    run(sim, .3)
    return neighbor.heat
  }
  const steel = conduction('steel')
  assert.ok(conduction('copper') > steel && steel > conduction('brick'))
})

test('Heat crosses an air gap, passes partly through glass and is blocked by ceramic', () => {
  function across(middle) {
    const sim = createSandbox()
    sim.place(2, 0, 4, 'pine')
    if (middle) sim.place(3, 0, 4, middle)
    const target = sim.place(4, 0, 4, 'paper')
    sim.heat(2, 0, 4, .8)
    run(sim, .5)
    const early = target.heat
    run(sim, 7)
    return { early, consumed: target.consumed }
  }
  const gap = across(), glass = across('glass'), shield = across('ceramic')
  assert.ok(gap.early > glass.early && glass.early > shield.early)
  assert.equal(gap.consumed, 1)
  assert.equal(glass.consumed, 1)
  assert.equal(shield.consumed, 0)
})

test('Diagonal radiation follows the wind and stops at a wall corner', () => {
  const sim = createSandbox()
  sim.place(4, 0, 4, 'pine')
  sim.heat(4, 0, 4, 1)
  const down = sim.place(5, 0, 5, 'stone'), up = sim.place(3, 0, 3, 'stone')
  run(sim, .4, { x: .7, z: .7 })
  assert.ok(down.heat > up.heat && up.heat > 0)
  sim.place(5, 0, 4, 'ceramic')
  const blocked = sim.place(5, 0, 3, 'stone')
  sim.step(.05)
  assert.equal(blocked.heat, 0)
})

test('Wind carries embers downwind and the tray edges never wrap', () => {
  const sim = createSandbox()
  sim.place(10, 0, 6, 'pine')
  sim.heat(10, 0, 6, 1)
  const up = sim.place(10, 0, 3, 'paper'), down = sim.place(10, 0, 9, 'paper')
  sim.place(20, 0, 4, 'pine')
  sim.heat(20, 0, 4, 1)
  const edge = sim.place(0, 0, 5, 'paper')
  run(sim, 4, { x: 0, z: 1 })
  assert.ok(down.burning)
  assert.equal(up.heat, 0)
  assert.equal(edge.heat, 0)
})

test('A packed bed vents upward; a restricted flame smolders and recovers', () => {
  const sim = createSandbox()
  const c = sim.place(3, 0, 3, 'pine')
  for (const [x, z] of [[3, 4], [3, 2], [2, 3], [4, 3]]) sim.place(x, 0, z, 'ceramic')
  torch(sim, c, .6)
  assert.ok(c.burning)
  sim.place(3, 1, 3, 'brick')
  sim.remove(3, 0, 4)
  run(sim, .2)
  assert.ok(c.smolder && !c.burning)
  sim.remove(3, 1, 3)
  run(sim, .2)
  assert.ok(c.burning && !c.smolder)
})

test('Charcoal glows, transfers warmth and ultimately disappears', () => {
  const sim = createSandbox()
  const c = sim.place(2, 0, 1, 'pine')
  torch(sim, c, .6)
  assert.ok(c.burning)
  run(sim, 8)
  assert.equal(c.kind, 'charcoal')
  assert.ok(c.smolder && !c.burning)
  const stone = sim.place(3, 0, 1, 'stone')
  run(sim, 1)
  assert.ok(stone.heat > 0)
  assert.match(sim.events.splice(0).join(' '), /charcoal/)
  run(sim, 10)
  assert.deepEqual(sim.cells, [stone])
  assert.ok(sim.events.length)
})

test('Loss of supports compacts each stack while preserving cell identity', () => {
  const sim = createSandbox()
  sim.place(0, 0, 0, 'paper')
  const a = sim.place(0, 2, 0, 'brick')
  const b = sim.place(0, 5, 0, 'copper')
  sim.heat(0, 0, 0, 1)
  run(sim, .1)
  assert.equal(a.y, 1)
  assert.equal(b.y, 2)
  run(sim, 3)
  assert.equal(sim.get(0, 0, 0), a)
  assert.equal(sim.get(0, 1, 0), b)
  assert.equal(sim.get(0, 2, 0), null)
  sim.remove(0, 0, 0)
  sim.step(.05)
  assert.equal(sim.get(0, 0, 0), b)
})

test('Spray quenches a small area, emits steam and delays ignition until dry', () => {
  const sim = createSandbox()
  const paper = sim.place(4, 0, 3, 'paper'), wood = sim.place(5, 0, 3, 'oak')
  const far = sim.place(7, 0, 3, 'wool')
  sim.heat(4, 0, 3, 1)
  sim.heat(5, 0, 3, 1)
  run(sim, .2)
  sim.douse(4, 0, 3)
  assert.ok(!paper.burning && !wood.burning && paper.wet > wood.wet && wood.wet > 0)
  assert.ok(paper.steam && wood.steam)
  assert.equal(far.wet, 0)
  torch(sim, paper, .4)
  assert.ok(paper.wet && !paper.burning)
  torch(sim, paper, 1.5)
  assert.ok(paper.burning && !paper.wet)
})

test('Rain respects a roof; cotton wicks moisture from water into adjacent paper', () => {
  const sim = createSandbox()
  const pine = sim.place(1, 0, 2, 'pine')
  const sheltered = sim.place(3, 0, 2, 'paper')
  sim.place(3, 1, 2, 'brick')
  torch(sim, pine, .5)
  run(sim, 1, {}, 1)
  assert.ok(!pine.burning && pine.wet > .5)
  assert.equal(sheltered.wet, 0)
  sim.place(7, 0, 2, 'water')
  const cotton = sim.place(8, 0, 2, 'cotton'), paper = sim.place(9, 0, 2, 'paper')
  run(sim, 1)
  assert.ok(cotton.wet > paper.wet && paper.wet > 0)
})

test('Sand suppresses flames without moisture; a water spill quenches before flowing', () => {
  for (const kind of ['sand', 'water']) {
    const sim = createSandbox()
    const pine = sim.place(3, 0, 2, 'pine')
    torch(sim, pine, .5)
    const cover = sim.place(3, 1, 2, kind)
    sim.step(.05)
    assert.ok(!pine.burning && !pine.smolder)
    assert.equal(cover.y, kind === 'sand' ? 1 : 0)
    assert.equal(pine.wet > 0, kind === 'water')
    assert.equal(sim.get(cover.x, cover.y, cover.z), cover)
  }
})

test('Snow melts first, water steams away, and cold neighbors refreeze meltwater', () => {
  const sim = createSandbox()
  const snow = sim.place(4, 0, 2, 'snow'), ice = sim.place(8, 0, 2, 'ice')
  sim.heat(4, 0, 2, .16)
  sim.heat(8, 0, 2, .16)
  sim.step(.05)
  assert.equal(snow.kind, 'water')
  assert.equal(ice.kind, 'ice')
  sim.place(3, 0, 2, 'ice')
  sim.place(5, 0, 2, 'ice')
  torch(sim, ice, .6)
  assert.equal(ice.kind, 'water')
  assert.ok(ice.steam > 0 && ice.consumed > 0)
  torch(sim, ice, 2)
  assert.equal(sim.get(8, 0, 2), null)
  assert.equal(snow.kind, 'ice')
  assert.match(sim.events.join(' '), /froze/)
})

test('Clay fires permanently; melted wax can flow and solidify again', () => {
  const sim = createSandbox()
  const clay = sim.place(4, 0, 3, 'clay')
  torch(sim, clay, .75)
  sim.douse(4, 0, 3)
  assert.equal(clay.kind, 'brick')
  const wax = sim.place(4, 1, 3, 'beeswax')
  sim.heat(4, 1, 3, .4)
  sim.step(.05)
  assert.ok(wax.molten && !wax.burning)
  assert.equal(wax.y, 0)
  run(sim, 8)
  assert.ok(!wax.molten)
  assert.equal(wax.kind, 'beeswax')
})

test('Spraying hot glass breaks its support; cold glass and fired ceramic remain intact',()=>{
  const sim=createSandbox()
  sim.place(4,0,3,'glass')
  sim.place(4,1,3,'oak')
  sim.place(5,0,3,'glass')
  sim.place(3,0,3,'ceramic')
  sim.heat(4,0,3,1)
  sim.heat(3,0,3,1)
  sim.douse(4,0,3)
  sim.step(.025)
  assert.equal(sim.fractures.length,1)
  assert.equal(sim.get(4,0,3).kind,'oak')
  assert.equal(sim.get(5,0,3).kind,'glass')
  assert.equal(sim.get(3,0,3).kind,'ceramic')
})

test('Presets restore cleanly; the same clearing responds differently to rain',()=>{
  const sim=createSandbox()
  for(const i of presets.keys()){
    populate(sim,i)
    assert.ok(sim.cells.length>40)
    assert.ok(sim.restore(sim.serialize()))
  }
  const burning=rain=>{
    populate(sim,0)
    sim.heat(10,2,7,.9)
    run(sim,2,{},rain)
    return sim.cells.filter(c=>c.burning).length
  }
  assert.ok(burning(0)>burning(1))
})

test('JSON round trip is detached and deterministic across placement order and ongoing reactions', () => {
  const a = createSandbox(), b = createSandbox(), restored = createSandbox()
  const layout = [[4, 0, 4, 'pine'], [5, 0, 4, 'paper'], [6, 0, 4, 'oak'], [5, 1, 4, 'beeswax'],
    [9, 0, 3, 'water'], [8, 0, 3, 'ice'], [10, 0, 3, 'ice'], [2, 0, 4, 'charcoal']]
  for (const p of layout) a.place(...p)
  for (const p of layout.reverse()) b.place(...p)
  for (const sim of [a, b]) {
    sim.heat(4, 0, 4, .8)
    sim.heat(2, 0, 4, .6)
    run(sim, 1)
  }
  assert.deepEqual(a.serialize(), b.serialize())
  a.cells[0].renderer = a.cells[0]
  const save = JSON.parse(JSON.stringify(a.serialize()))
  assert.equal(restored.restore(save), true)
  save.cells.length = 0
  assert.deepEqual(restored.serialize(), a.serialize())
  a.events.splice(0)
  for (const sim of [a, restored]) run(sim, 4, { x: .7, z: -.2 }, .1)
  assert.deepEqual(restored.serialize(), a.serialize())
  assert.deepEqual(restored.events, a.events)
})

test('Invalid saves are rejected atomically, including duplicates and impossible states', () => {
  const sim = createSandbox()
  const c = sim.place(1, 0, 2, 'clay')
  torch(sim, c, .8)
  const before = sim.serialize()
  const base = before.cells[0]
  const malformed = [null, {}, { version: 2, cells: [] }, { version: 1, cells: {} },
    { version: 1, cells: [base, base] }, { version: 1, cells: Array(1891) }]
  for (const bad of [{ kind: 'constructor' }, { x: 21 }, { z: -1 }, { y: .4 }, { heat: NaN }, { wet: 2 },
    { consumed: -.1 }, { burning: true }, { smolder: 'false' }, { molten: true }, { steam: Infinity }]) {
    malformed.push({ version: 1, cells: [{ ...base, ...bad }] })
  }
  for (const data of malformed) {
    assert.equal(sim.restore(data), false)
    assert.deepEqual(sim.serialize(), before)
    assert.equal(sim.cells[0], c)
    assert.ok(sim.events.length)
  }
  sim.clear()
  assert.equal(sim.events.length, 0)
  assert.deepEqual(sim.cells, [])
})
