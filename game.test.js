import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, CONTRACTS, POWERS, SKILLS, TOOLS } from './game.js'
import { buildTarget } from './targets.js'

const save = new Map()
Object.defineProperty(globalThis,'localStorage',{value:{
  getItem:key=>save.get(key),setItem:(key,value)=>save.set(key,value),removeItem:key=>save.delete(key)
}})

function model(index) {
  const materials=[],positions=[]
  // Crate art needs a canvas; use a simple wooden panel in isolated simulation tests.
  if(index===0)return [Array(12).fill('wood'),[]]
  buildTarget(index,(obj,type)=>{
    materials.push(type)
    positions.push(obj.position)
  })
  return [materials,positions]
}

function burn(game) {
  for(let step=0;step<1200&&!game.done;step++){
    let hit=game.parts.findIndex(p=>!p.dead&&!p.burning)
    if(hit<0)hit=game.parts.findIndex(p=>!p.dead)
    const part=game.parts[hit]
    if(part.properties.masonry)game.equip(game.state.owned[3]?3:1)
    else if(part.material==='metal')game.equip(game.state.owned[4]?4:game.state.owned[2]?2:1)
    else if(part.properties.brittle)game.equip(1)
    else game.equip(game.state.owned[4]?4:0)
    game.update(.1,hit)
    assert.ok(game.fuel>=0&&game.fuel<=game.maxFuel)
  }
  assert.equal(game.done,true)
  assert.equal(game.progress,1)
  assert.ok(game.reward.xp>0)
}

test('District payouts survive reload, pay once, and can be earned again after a rebuild',()=>{
  save.clear()
  const game=new Game()
  game.saveDistrict(new Set([2,3,177]))
  assert.deepEqual(game.districtReward(0,false),{xp:105,embers:90,shards:1})
  assert.equal(game.buy(1),true)
  const loaded=new Game()
  assert.deepEqual(loaded.state.district.wreckage,[2,3,177])
  assert.equal(loaded.districtReward(0,false),undefined)
  for(let i=0;i<6;i++){
    if(i)loaded.districtReward(i,false)
    loaded.districtReward(i,true)
  }
  assert.equal(loaded.state.shards,loaded.state.level-1+3)
  assert.equal(loaded.state.embers,6*145-85)
  assert.equal(new Game().state.district.paid,4095)
  loaded.rebuildDistrict()
  const next=new Game()
  assert.deepEqual(next.state.district,{runs:1,paid:0,wreckage:[]})
  assert.ok(next.state.owned[1]&&next.districtReward(0,false))
  assert.equal(next.available(1),false)
})

test('A new player can progress through every target, then resume with their purchases',()=>{
  save.clear()
  const game=new Game()
  assert.equal(game.start(2,...model(2)),false)
  assert.notEqual(game.buy(1),true)
  assert.notEqual(game.upgrade(2),true)
  for(const [i] of CONTRACTS.entries()){
    for(let j=1;j<TOOLS.length;j++)game.buy(j)
    for(const j of [0,1,2,4,5,6,7,8,9,10,11])if(!game.state.skills[j])game.upgrade(j)
    assert.ok(game.start(i,...model(i)))
    burn(game)
    const snapshot=structuredClone(game.state)
    game.update(3,0)
    assert.deepEqual(new Game().state,snapshot)
    assert.deepEqual(game.state,snapshot)
  }
  assert.ok(game.state.completed.every(n=>n===1))
  assert.ok(game.state.owned.every(Boolean))
  game.reset()
  assert.equal(save.size,0)
})

test('Field gear toggles without changing parts, resets between jobs and saves the selection',()=>{
  save.clear()
  const game=new Game()
  game.state.level=12
  for(const i of POWERS.keys()){
    game.selectPower(i)
    game.start(0,...model(0))
    assert.equal(game.gear,-1)
    const cost=game.tool.drain
    assert.equal(game.activate(),true)
    assert.equal(game.gear,i)
    assert.equal(game.tool.drain,i===3?cost*.65:cost)
    assert.equal(new Game().state.power,i)
    assert.ok(game.parts.every(p=>!p.burning&&p.consumed===0))
    assert.equal(game.activate(),false)
    game.activate()
    burn(game)
  }
})

test('Starter tools: steel cools, glass fractures, masonry needs impact, and the hammer saves',()=>{
  save.clear()
  const game=new Game()
  game.start(0,['metal','glass','stone','brick'])
  game.update(2,0)
  assert.equal(game.parts[0].consumed,0)
  assert.ok(game.parts[0].heat>.8)
  game.update(3,1)
  assert.ok(game.parts[1].dead)
  game.update(3,2)
  assert.equal(game.parts[2].consumed,0)
  assert.ok(game.parts.every(p=>!p.burning))
  assert.equal(game.equip(1),true)
  assert.equal(new Game().tool.name,'Club hammer')
  game.update(3,2)
  assert.ok(game.parts[2].dead)
})

test('Inferno ranks are sequential, pay mastery only once and preserve campaign records',()=>{
  save.clear()
  const game=new Game()
  Object.assign(game.state,{level:20,tool:4,owned:TOOLS.map(()=>true),skills:SKILLS.map(s=>s.max)})
  const archive=model(1)
  game.state.completed[0]=1
  assert.equal(game.start(1,...archive,1),false)
  game.start(1,...archive)
  burn(game)
  const record=game.state.bestTimes[1]
  assert.equal(game.start(1,...archive,3),false)
  for(const tier of [1,2,3]){
    assert.ok(game.start(1,...archive,tier))
    burn(game)
    assert.equal(game.reward.promotion,true)
    assert.equal(game.state.inferno[1],tier)
  }
  game.start(1,...archive,3)
  burn(game)
  assert.equal(game.reward.promotion,false)
  assert.equal(game.state.bestTimes[1],record)
})

// Match the centers of the four faces, braces and lid without drawing textures.
function packedCrate() {
  const positions = []
  for (let side = 0; side < 4; side++) {
    const width = side % 2 ? 2.45 : 2.85
    const depth = (side % 2 ? 2.85 : 2.45) / 2
    function board(x, y, z) {
      positions.push({ x: [x,z,-x,-z][side], y, z: [z,-x,-z,x][side] })
    }
    for (let i = 0; i < 6; i++) board(0, (i + .5) * 2.67 / 6, depth - .075)
    for (const s of [-1, 1]) {
      board(0, s > 0 ? 2.515 : .155, depth + .075)
      board(s * (width / 2 - .142), 1.335, depth + .075)
    }
    board(0, 1.335, depth + .072)
  }
  for (let i = 0; i < 6; i++) positions.push({ x: 0, y: 2.612, z: (i - 2.5) * 2.17 / 6 })
  const materials = positions.map(() => 'wood')
  for (let i = 0; i < 10; i++) {
    positions.push({ x: (i % 3 - 1) * .65, y: .45 + Math.floor(i / 3) * .535, z: (i % 2 - .5) * .85 })
    materials.push(['metal', 'glass', 'wood', 'paper'][i % 4])
  }
  return [materials, positions, 0, materials.map((_, i) => i >= 50)]
}

test('A single torch contact clears the packed crate; aiming inside earns a separate reward', () => {
  const crate = packedCrate()
  for (const board of [0, 2, 7, 10, 44]) {
    save.clear()
    const game = new Game()
    assert.equal(game.challenge, null)
    game.start(0, ...crate)
    game.update(.25, board)
    game.update(5)
    assert.ok(game.parts.filter(p => p.interior).every(p => !p.burning && !p.dead))
    game.update(9.75)
    assert.ok(game.done, `Board ${board} left parts intact at 15 seconds`)
    assert.equal(game.challenge.failed, true)
    assert.equal(game.reward.challengeBonus, 0)
    assert.equal(game.state.challenges[0], 0)
    assert.ok(game.available(1))
  }
  save.clear()
  const game = new Game()
  game.start(0, ...crate)
  game.update(4.6, 2)
  assert.ok(game.parts[2].dead)
  game.update(.1, 50)
  assert.ok(game.challenge.done)
  assert.equal(new Game().state.challenges[0], 0)
  game.update(15)
  assert.equal(game.reward.challengeBonus, 26)
  assert.equal(game.reward.embers, 85 + game.reward.bonus + 26)
  assert.equal(game.state.embers, game.reward.embers)
  assert.equal(new Game().state.challenges[0], 1)
  game.reset()
  assert.equal(game.challenge, null)
  assert.ok(game.state.challenges.every(n => n === 0))
})

function round(index, materials, inside = 0) {
  save.clear()
  const game = new Game()
  game.state.completed.fill(1)
  game.state.level = 5
  game.state.owned[2] = true
  game.equip(2)
  const flags = materials.map((_, i) => i >= materials.length - inside)
  game.start(index, materials, [], 0, flags)
  return game
}

test('Every contract has a distinct, achievable challenge that only pays on a clear', () => {
  const names = new Set()
  const cases = [
    [['wood', 'metal'], 1, [0, 1]],
    [Array(4).fill('paper'), 0, [0, 1, 2, 3]],
    [['fabric', 'fabric', 'wood'], 1, [0, 1, 2]],
    [Array(4).fill('rubber'), 0, [0, 1, 2]],
    [['glass', 'metal', 'metal'], 2, [0, 1, 2]],
    [['glass', 'metal', 'metal'], 0, [0, 1, 2]],
    [['glass', 'rubber', 'metal', 'wood'], 1, [0, 1, 2, 3]],
    [Array(4).fill('rubber'), 0, [0, 1, 2, 3]],
    [Array(3).fill(['crystal', 'stone']).flat(), 0, [0, 1, 2, 3, 4, 5]],
    [['crystal', 'crystal', 'crystal', 'metal', 'metal'], 2, [0, 1, 2, 'power', 3, 4]],
  ]
  for (const [i, [materials, inside, actions]] of cases.entries()) {
    const game = round(i, materials, inside)
    const challenge = game.challenge
    names.add(challenge.name)
    assert.ok(challenge.description && !challenge.done && !challenge.failed)
    for (const action of actions) {
      assert.equal(challenge.done, false, challenge.name)
      if (action === 'power') game.activate()
      else game.update(i === 1 ? .2 : i===2||i===3 ? .5 : .12, action)
    }
    assert.ok(challenge.done && !challenge.failed, challenge.name)
    assert.equal(game.state.challenges[i], 0)
    burn(game)
    assert.equal(game.reward.challengeBonus, Math.round(CONTRACTS[i].embers * .3))
    game.update(10, 0)
    assert.equal(new Game().state.challenges[i], 1)
  }
  assert.equal(names.size, CONTRACTS.length)
})

test('Repeated hits, expired combos, interruptions and out-of-order hits do not count', () => {
  const archive = round(1, Array(5).fill('paper'))
  archive.update(.3, 0)
  archive.update(2.1)
  for (const i of [1, 1, 2, 3]) archive.update(.05, i)
  assert.equal(archive.challenge.progress, '3 / 4')
  archive.update(.05, 4)
  assert.ok(archive.challenge.done)
  const chair = round(2, ['fabric', 'fabric', 'wood', 'wood'], 2)
  for (const i of [0, 1, 2, 3, -1, 3]) chair.update(.3, i)
  assert.equal(chair.challenge.done, false)
  chair.update(.2, 3)
  assert.ok(chair.challenge.done)
  const arcade = round(6, ['glass', 'metal', 'rubber', 'wood'], 1)
  for (const i of [1, 0, 2, 3]) arcade.update(.1, i)
  assert.match(arcade.challenge.progress, /metal/)
  assert.equal(arcade.challenge.done, false)
})

test('Wrong opening, tire break, spent stamina and missed gear window fail only the bonus', () => {
  const tv = round(4, ['metal', 'glass', 'wood', 'metal'], 2)
  tv.update(.1, 0)
  const tires = round(3, Array(5).fill('rubber'))
  tires.update(7, 0)
  const vending = round(5, ['metal', 'metal', 'glass'])
  vending.equip(0)
  vending.update(6, 0)
  vending.update(3)
  vending.update(3, 1)
  assert.ok(vending.fuel > 70)
  const reactor = round(9, ['crystal', 'crystal', 'crystal', 'metal', 'metal'], 2)
  reactor.state.level = 7
  reactor.selectPower(2)
  reactor.update(.1,0)
  reactor.activate()
  assert.match(reactor.challenge.progress, /4\.0s/)
  reactor.update(.1, 4)
  assert.equal(reactor.challenge.done, false)
  reactor.update(4)
  assert.ok(reactor.parts.slice(3).every(p => !p.dead))
  for (const game of [tv, tires, vending, reactor]) {
    assert.equal(game.challenge.failed, true, game.challenge.name)
    burn(game)
    assert.equal(game.reward.challengeBonus, 0)
    assert.equal(game.state.completed[game.state.contract], 2)
  }
})

test('The taxi counts only wheels, and a dry tool cannot tag them', () => {
  const game = round(7, Array(6).fill('rubber'))
  const positions = [1.4, .4, .4, .4, .4, .2].map((y, x) => ({ x, y, z: 0 }))
  game.start(7, Array(6).fill('rubber'), positions, 0, positions.map((_, i) => i === 5))
  for (const i of [0, 5, 1, 2]) game.update(.1, i)
  assert.equal(game.challenge.progress, '2 / 4')
  game.fuel = .1
  game.update(.1, 3)
  game.update(.1, 4)
  assert.equal(game.challenge.progress, '3 / 4')
  game.update(1.5)
  game.update(.1, 4)
  assert.ok(game.challenge.done)
})

test('A late clear still earns the bonus, and isolated internals finish without aiming', () => {
  save.clear()
  const game = new Game()
  const materials = [...Array(10).fill('wood'), 'metal', 'metal']
  const positions = materials.map((_, i) => ({ x: i < 10 ? i : 100 + i, y: 0, z: 0 }))
  for (let run = 1; run <= 2; run++) {
    game.start(0, materials, positions, 0, positions.map(p => p.x > 100))
    game.update(.05, 0)
    game.update(14)
    assert.equal(game.challenge.done, false)
    for (let i = 0; i < 10; i++) game.update(.25, i)
    game.update(.1, 10)
    game.update(20)
    assert.ok(game.done)
    assert.equal(game.reward.beatPar, false)
    assert.equal(game.reward.bonus, 0)
    assert.equal(game.reward.embers, CONTRACTS[0].embers + 26)
    assert.equal(new Game().state.challenges[0], run)
  }
})

test('Prior purchases and training carry over to the workshop by slot',()=>{
  save.clear()
  const skills=SKILLS.map(s=>s.max)
  const owned=[true,true,false,true,false]
  save.set('pyro-foundry.v1',JSON.stringify({level:10,tool:3,power:2,owned,skills,
    district:{wreckage:[1,7,15],paid:3,runs:2}}))
  const game=new Game()
  assert.equal(game.tool.name,'Demolition hammer')
  assert.equal(POWERS[game.state.power].name,'Thermal viewer')
  assert.deepEqual(game.state.skills,skills)
  assert.deepEqual(game.state.owned,owned)
  assert.deepEqual(game.state.district,{wreckage:[1,7,15],paid:3,runs:2})
})

test('Old saves default to zero records and invalid counts cannot exceed clears', () => {
  save.clear()
  save.set('pyro-foundry.v1', JSON.stringify({ completed: [2, 1], embers: 120, contract: 1 }))
  const game = new Game()
  assert.equal(game.state.contract, 1)
  assert.equal(game.state.embers, 120)
  assert.deepEqual(game.state.challenges, CONTRACTS.map(() => 0))
  game.start(0, ...model(0))
  assert.equal(game.challenge, null)
  game.state.challenges = [9, -1, 1.5]
  game.equip(0)
  assert.deepEqual(new Game().state.challenges.slice(0, 3), [2, 0, 0])
})
