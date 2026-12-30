// Relative gameplay rates for a compressed demolition simulation. The old
// inventory indices stay stable so purchased tools and training carry over.
export const TOOLS = [
  {name:'Gas torch',mode:'heat',description:'Light wood, paper and upholstery. Won’t cut steel or masonry.',color:0xffa643,cost:0,level:1,power:1,splash:.025,drain:8,reach:2.1},
  {name:'Sledgehammer',mode:'strike',description:'Heavy blows split timber, break masonry and knock metal fittings loose.',color:0xe3b970,cost:85,level:2,power:1.85,drain:14,reach:2.5},
  {name:'Cutting torch',mode:'cut',description:'A concentrated jet for steel. Slow to start, fast once the cut is hot.',color:0x72c8ff,cost:310,level:5,power:3.1,splash:.045,drain:15,reach:2.2},
  {name:'Demolition hammer',mode:'break',description:'Rapid impacts chip concrete and brick. Poor against flexible materials.',color:0xd4be98,cost:680,level:8,power:3.6,drain:21,reach:2.25},
  {name:'Rescue saw',mode:'saw',description:'A carbide blade cuts panels, rubber and metal fittings. Use a hammer on masonry.',color:0xffb853,cost:1170,level:11,power:4.6,drain:24,reach:2.35},
]
const handHammer={...TOOLS[1],name:'Club hammer',level:1,cost:0,power:1,drain:10,reach:2.1}
export const equippedTool=s=>s.tool===1&&!s.owned[1]?handHammer:TOOLS[s.tool]
export const gear=[
  {name:'Work light',level:2,description:'Light the work area in front of you, including exposed interiors.'},
  {name:'Monocular',level:4,description:'Magnify the view and measure the distance to the part under the reticle.'},
  {name:'Thermal viewer',level:7,description:'Highlight hot surfaces and read residual heat on individual parts.'},
  {name:'Tool harness',level:10,description:'Transfer weight to your hips. Use 35% less stamina while working, but walk 20% slower.'},
]
export const SKILLS=[
  ['Torch control','Transfer 15% more heat on contact per rank.'],
  ['Steady cut','Cut through hot metal 20% faster per rank.'],
  ['Flame adjustment','Use 12% less stamina per rank with either torch.'],
  ['Heat management','Maintain a cut on preheated parts. Double cutting speed above 80% heat.'],
  ['Swing technique','Deal 15% more impact damage per rank.'],
  ['Blade alignment','Cut panels and timber 20% faster per rank with the saw.'],
  ['Chisel control','Chip masonry 20% faster per rank with impact tools.'],
  ['Follow-through','Strike damaged parts 50% harder once damage passes 50%.'],
  ['Endurance','Increase stamina capacity by 25 per rank.'],
  ['Pacing','Recover stamina 30% faster per rank during breaks.'],
  ['Salvage sorting','Recover 10% more base embers per rank.'],
  ['Balanced stance','Mechanical tools cost 25% less stamina.'],
].map(([name,description],i)=>({name,description,branch:['Torch work','Demolition','Conditioning'][i>>2],max:i%4===3?1:3,requires:i%4?i-1:null}))

// A material either sustains combustion or takes mechanical / thermal
// damage. The impact and saw columns are relative to sound timber.
export const MATERIALS={
  wood:    {ignite:.22,resist:1,burn:6.3,catch:1,emit:1,impact:1,saw:1.5,action:'charring'},
  paper:   {ignite:.12,resist:.65,burn:4.2,catch:1.7,emit:1,impact:.55,saw:1.1,action:'curling'},
  cardboard:{ignite:.18,resist:.83,burn:5,catch:1.45,emit:1.1,impact:1.25,saw:1.4,action:'collapsing'},
  fabric:  {ignite:.45,resist:1.5,burn:7.2,catch:1.3,emit:1,impact:.45,saw:.75,action:'shrinking'},
  foam:    {ignite:.3,resist:1.1,burn:4.8,catch:1.25,emit:1.28,impact:.65,saw:1.2,action:'shrinking'},
  rubber:  {ignite:1.05,resist:3.3,burn:9,catch:.8,emit:1.3,impact:.25,saw:1.25,action:'softening'},
  plastic: {ignite:.72,resist:2.2,burn:5.8,catch:.93,emit:.9,impact:1.4,saw:1.4,action:'melting'},
  glass:   {hard:true,impact:6,saw:1.2,catch:.6,resist:3,action:'cracking',brittle:true},
  crystal: {hard:true,impact:2.6,saw:.45,catch:.45,resist:4,action:'fracturing',brittle:true,label:'quartz'},
  metal:   {hard:true,impact:.57,saw:1,catch:.45,resist:5,action:'heating',label:'steel'},
  stone:   {hard:true,impact:.68,saw:.13,catch:.24,resist:9,action:'chipping',masonry:true,label:'concrete'},
  brick:   {hard:true,impact:1.15,saw:.22,catch:.36,resist:7,action:'crumbling',masonry:true},
}
export function identify(kind,name='',style=''){
  if(kind==='stone'&&/dado/i.test(name)&&['warehouse','storage'].includes(style))return 'brick'
  if(/stuffing|tufting.pad|seat.batting/i.test(name))return 'foam'
  if(/key.legends|instrument.panel|player.\d.switches|payment.stack|delivery.chute/i.test(name))return 'plastic'
  if(/cargo lot|carton seals|wrapped shipment/i.test(name))return 'cardboard'
  return kind
}
export const label=kind=>MATERIALS[kind]?.label||kind
export const debrisKind=kind=>({foam:'fabric',plastic:'rubber',cardboard:'paper',brick:'stone'})[kind]||kind
export const thermal=tool=>tool.mode==='heat'||tool.mode==='cut'
export function workProfile(s,harness=false){
  const tool=equippedTool(s),r=s.skills,hot=thermal(tool)
  const cost=hot?1-.12*r[2]:r[11]?.75:1
  return {...tool,hot,ranks:r,drain:tool.drain*cost*(harness?.65:1),
    power:tool.power*(hot?1+.15*r[0]:tool.mode==='saw'?1+.2*r[5]:1+.15*r[4])}
}
export function feedback(p,kind,tool,active,viewer=false){
  const mat=MATERIALS[kind],name=label(kind)
  if(viewer)return `${name} · heat ${Math.round(p.heat*100)}% · damage ${Math.round(p.consumed*100)}%`
  if(p.burning)return `${name} · burning · ${mat.action}`
  if(!active)return `${name} · ${Math.round(100*p.consumed)}% damaged`
  if((thermal(tool)||tool.mode==='saw')&&mat.masonry)return `${name} · use hammer (2)`
  if(tool.mode==='heat'&&kind==='metal')return 'Steel · use hammer (2) or cutter (3)'
  if(!thermal(tool))return `${name} · ${tool.mode==='saw'?'sawing':mat.brittle?'fracturing':mat.masonry?'chipping':kind==='metal'?'denting':'breaking'}`
  return `${name} · ${kind==='metal'&&p.heat>.45?'cutting':p.heat>.45?mat.action:'heating'}`
}

// Permanent damage survives cooling. A hot uncut steel plate can cool
// completely; a glass pane under thermal stress can fail without a flame.
export function damageRate(p,kind,tool,focused){
  const m=MATERIALS[kind],r=tool.ranks
  if(focused&&!tool.hot){
    const impact=tool.mode!=='saw'
    if(m.masonry&&!impact)return 0
    let rate=tool.power*(impact?m.impact:m.saw)
    if(impact&&m.masonry)rate*=(1+.2*r[6])*(tool.mode==='break'?2.7:1)
    if(impact&&r[7]&&p.consumed>=.5)rate*=1.5
    return rate*(1+.3*p.heat)
  }
  if(m.brittle)return Math.max(0,p.heat-.46)*(kind==='glass'?3:1.5)
  if(kind==='metal'&&focused&&tool.mode==='cut'&&p.heat>.45)
    return tool.power*(1+.2*r[1])*(r[3]&&p.heat>.8?2:1)
  return 0
}
