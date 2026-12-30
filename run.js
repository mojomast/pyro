import {sites} from './district-map.js'

// Swap two lots for the demolition contracts only. Legacy wreckage saves
// index the original six buildings and must keep their original serials.
export const heavySites=sites.map((site,i)=>{
  if(i===3)return {...site,style:'bridge',name:'Rail viaduct',goal:'Drop a rail car through the trusses'}
  if(i===2)return {...site,style:'refinery',name:'Twin boilers',goal:'Tip the boiler towers into each other'}
  return site
})

export function heavyPlan(value){
  const seeds=plan(value)
  return [3,2].map((index,i)=>{
    const options=seeds[i],site=heavySites[index]
    const flip=shuffle([1,-1],options.seed+'/load/'+i)[0]
    const layout=[
      ['cell',0,7.3],['fuel',-1.45,6.8],['sand',1.5,6.85],
      ['safe',-1.15,3.65],['fuel',1.15,3.25],['cell',1.1,1.45],
      ['safe',-1.06,.1],['fuel',1.06,-.6],['safe',1.12,-2.15],
      ['safe',-1.1,-3.55],['cell',1.15,-4.65],['safe',-1.05,-5.3]
    ].map(([role,x,z])=>[role,x*flip,z])
    return {...options,site,layout,total:2,heavy:true,hook:site.goal}
  })
}

export const upgrades=[
  ['brand','Firebrand','Hammered cargo catches fire and lights what it hits.'],
  ['boiler','Boiler kick','Steam launches you clear and knocks down nearby posts.'],
  ['aftershock','Aftershock','Each failed support protects your chain for 12 seconds.'],
  ['shears','Shear line','Each cut also notches the other post in its corner.'],
  ['salvage','Rain barrel','Opening a lockbox refills the sprayer and cools your route.'],
  ['boot','Steel toe','Kicks open damaged locks and punch through weakened posts.'],
  ['fuse','Short fuse','Kicked tanks vent instantly. Blasts light adjacent cargo.'],
  ['siphon','Second wind','Collecting a marked bounty restores health and water.'],
  ['catch','Catch net','Loose valuables fly to you from across the aisle.']
].map(([id,name,description])=>({id,name,description}))
const hooks={
  market:'Fire climbs timber posts',
  garage:'Hot engines burst under impact',
  storage:'Burn cargo to buckle steel',
  warehouse:'The press conducts heat between bays',
  office:'Shatter glass to overload the servers',
  service:'Tank blasts fracture concrete'
}
const twists=['Gale • embers travel twice as far','Overtime • break a post for more time',
  'Dry pipes • only three sprays','Gold rush • double the marked bonus']
export function seedName(value){
  return String(value??'').toUpperCase().replace(/[^A-Z0-9-]/g,'').slice(0,20)
}
function shuffle(list,seed){
  let n=19
  for(const c of seed)n=(Math.imul(n,31)+c.charCodeAt(0))>>>0
  for(let i=list.length-1;i>0;i--){
    n=(Math.imul(n,1664525)+1013904223)>>>0
    const j=n%(i+1)
    ;[list[i],list[j]]=[list[j],list[i]]
  }
  return list
}
export function offers(seed,job,build){
  return shuffle(upgrades.filter(u=>!build.includes(u.id)),`${seed}/pick/${job}`).slice(0,3)
}
export function plan(value){
  const seed=seedName(value)||'IRON'
  const twist=shuffle([0,1,2,3],seed+'/twist')[0]
  const order=[3,...shuffle([4,0,2],seed+'/bays').slice(0,2),shuffle([5,1],seed+'/last')[0]]
  const winds=shuffle([[1,0,'East'],[-1,0,'West'],[0,1,'South'],[0,-1,'North']],seed+'/wind')
  const rain=shuffle([0,1,2,3],seed+'/rain')[0]
  return order.map((id,i)=>{
    const site=sites[id],key=seed+'/'+i
    const [x,z,name]=winds[i]
    const flip=shuffle([1,-1],key+'/side')[0]
    // Keep the centre aisle passable. The two lines of cargo do not
    // overlap the largest packed assemblies, including the press.
    const slots=shuffle([[-1,2.1],[1,1.45],[-1,.45],[1,-.45],[-1,-1.25],
      [1,-1.95],[-1,-2.9],[1,-3.45],[-1,-4.65],[1,-4.9]],key+'/cargo')
    // Different sightlines and approach lanes. The rear of the depot is
    // guarded by press stock; the service bay has an open central ramp.
    const fronts={
      market:[['cell',0,7.45],['fuel',-1.2,6.55],['fuel',1.35,6.5]],
      warehouse:[['cell',-1.28,6.9],['fuel',-2.5,7.6],['fuel',-3.65,7.6],['sand',2,7.1]],
      garage:[['cell',1.32,7.7],['sand',-1.7,6.3],['fuel',2.45,6.75]],
      storage:[['cell',0,6.35],['fuel',-2,7.2],['fuel',-3,7.2],['fuel',-4,7.2]],
      office:[['cell',1.25,6.95],['sand',-2.4,7.2]],
      service:[['cell',-1.8,7.9],['cell',1.8,7.9]]
    }
    const layout=[...fronts[site.style],['safe',-1.12*flip,3.45],['fuel',1.14*flip,3.7]]
    const roles=['safe','safe','safe','safe','sand','cell','fuel','fuel','fuel','cell']
    for(const [k,[a,b]] of slots.entries())layout.push([roles[k],a*1.08*flip,b])
    const sideLoot={
      office:[[-4,2.55],[4,-2.55]],warehouse:[[4.4,2.2],[4.35,-2.4]],
      garage:[[-4.6,2.4],[-4.5,-2.5]],service:[[4.55,3.25],[4.5,-3.2]],
      storage:[[4.05,0],[-4.05,0]]
    }
    if(i>0)layout.filter(a=>a[0]==='safe').slice(-2).forEach((a,k)=>{
      const [x,z]=sideLoot[site.style][k]
      a[1]=x;a[2]=z
    })
    if(i>0){
      for(const side of [-1,1]){
        layout.push(['cell',side*4.4,-6.75],['fuel',side*2.8,-6.75],
          ['fuel',side*5.85,6.7],['fuel',side*5.9,-6.7])
      }
    }
    if(site.style==='service')layout.push(['cell',-4.5,6.8],['cell',4.5,6.8])
    return {site,seed,job:i+1,total:4,layout,wind:{x,z},windName:name,
      weather:rain===i?'Rain':'Dry',twist,twistName:twists[twist],hook:hooks[site.style]}
  })
}
