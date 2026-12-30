// node playtest.js [--quick] [--json]
// Each worker owns complete four-job runs. Runs share plans across policies
// but never mutable job state, upgrade picks or random streams. See bot.js
// for movement and input approximations. Times below are simulation seconds.
import {availableParallelism} from 'node:os'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {plan,offers,upgrades} from './run.js'
import {createJob,tools} from './job-sim.js'
import {jobModel} from './job-model.js'
import {styles,play,pick,random,setup,hunt} from './bot.js'

const models=new Map()
function start(options,build){
  const {site}=options
  if(!models.has(site.style))models.set(site.style,jobModel(site))
  return createJob(models.get(site.style),site,{...options,build})
}

// Count consequences and decisions between ignition and resolution, including
// the last interval. The timed bounty and last call are decisions; also
// measure gaps without them. Exclude burn ticks, inputs, contacts and FX.
const changes=new Set(['spread','vent','blast','break','cut','steam','sand','open',
  'loot','bounty','groan','warning','escape','caught'])
function measure(job){
  const {s,events}=job
  let last,lastChange,gap=0,changeGap=0,liveGap=0
  const counts={}
  for(const e of events){
    counts[e.type]=(counts[e.type]||0)+1
    if(e.type==='ignite')last=lastChange=e.time
    if(last==null)continue
    if(changes.has(e.type)){
      changeGap=Math.max(changeGap,e.time-lastChange)
      lastChange=e.time
    }else if(!(e.type==='offer'&&e.p&&!counts.warning)&&e.type!=='lastCall')continue
    gap=Math.max(gap,e.time-last)
    if(!counts.warning||e.type==='warning')liveGap=Math.max(liveGap,e.time-last)
    last=e.time
    if(e.type==='escape'||e.type==='caught')break
  }
  const {site,phase,reason,bank,score,elapsed,loot,peak,best,lost,prepUsed,byTool,seconds}=s
  return {site,phase,reason,bank,score,elapsed,loot,peak,best,lost,prepUsed,byTool,seconds,
    gap,liveGap,changeGap,counts,escaped:phase==='escaped',collapse:lost>=5}
}

function run({seed,style}){
  const build=[],roll=random(`${seed}/${style}/upgrade`)
  return plan(seed).map(options=>{
    const job=start(options,build)
    const clock=job.s.seconds
    play(job,style,random(`${seed}/${style}/${options.job}`),build)
    const result={seed,style,job:options.job,build:[...build],clock,...measure(job)}
    if(options.job<4)build.push(pick(style,offers(seed,options.job,build),roll))
    return result
  })
}

function probes(){
  const found=new Map()
  for(let i=0;i<50&&found.size<6;i++){
    for(const o of plan(`TEST-${i}`)){
      if(found.has(o.site.style))continue
      const job=start(o,[])
      const handsOff=setup(job)
      const {counts,site,best,score,elapsed,gap,changeGap,lost}=measure(job)
      found.set(o.site.style,{site,seed:o.seed,job:o.job,best,score,
        blasts:counts.blast||0,lost,handsOff:round(handsOff),elapsed:round(elapsed),
        collapsed:job.s.collapsed&&job.events.some(e=>e.type==='collapse'),gap,changeGap})
    }
  }
  return [...found.values()]
}

function worker(tasks){
  return new Promise((resolve,reject)=>{
    const w=new Worker(new URL(import.meta.url),{workerData:tasks})
    let result
    w.once('error',reject)
    w.once('message',data=>{result=data})
    w.once('exit',code=>{
      if(code||!result)reject(Error(`Playtest worker exited ${code} without results`))
      else resolve(result)
    })
  })
}

const sum=(rows,f)=>rows.reduce((n,row)=>n+f(row),0)
const mean=(rows,f)=>sum(rows,f)/rows.length
const max=(rows,f)=>Math.max(...rows.map(f))
const pct=n=>+(100*n).toFixed(2)
const round=n=>+n.toFixed(2)
function median(rows,f){
  const a=rows.map(f).sort((a,b)=>a-b)
  return (a[Math.floor(a.length/2)]+a[Math.floor((a.length-1)/2)])/2
}
function summarize(style,rows){
  const avg=f=>round(mean(rows,f))
  const summary={style,jobs:rows.length,bank:avg(r=>r.bank),median:median(rows,r=>r.bank),
    gross:avg(r=>r.score),escapePct:pct(mean(rows,r=>r.escaped)),
    collapsePct:pct(mean(rows,r=>r.collapse)),boxes:avg(r=>r.loot),
    seconds:avg(r=>r.elapsed),chain:avg(r=>r.best),peakHeat:avg(r=>r.peak),
    cuts:avg(r=>r.prepUsed),bounties:avg(r=>r.counts.bounty||0),
    maxLiveGap:round(max(rows,r=>r.liveGap)),maxGap:round(max(rows,r=>r.gap)),
    changeGap:round(max(rows,r=>r.changeGap))}
  const total=sum(rows,r=>r.score),credit={}
  for(const row of rows)for(const [key,amount] of Object.entries(row.byTool)){
    credit[key]=(credit[key]||0)+amount
  }
  const direct=[...tools,'kick'],system=Object.keys(credit).filter(k=>!direct.includes(k))
  const share=keys=>pct(sum(keys,k=>credit[k]||0)/(total||1))
  const shares={style,...Object.fromEntries(direct.map(k=>[k,share([k])])),
    system:share(system),...Object.fromEntries(system.map(k=>[k,share([k])]))}
  return {summary,credit,shares,total}
}

async function main(){
  if(process.argv.includes('--hunt')){
    const build=[]
    const rows=plan('BOLT').map(o=>{
      const job=start(o,build)
      hunt(job)
      const {site,phase,loot,bounties,jackpot,bank,lost,elapsed}=job.s
      if(o.job<4)build.push(offers(o.seed,o.job,build)[1].id)
      return {site,phase,seconds:round(elapsed),loot,bounties,jackpot,bank,lost}
    })
    console.table(rows)
    console.log('BOLT',build,'live seconds',round(sum(rows,r=>r.seconds)),'bank',sum(rows,r=>r.bank))
    return
  }
  const started=performance.now()
  const runs=process.argv.includes('--quick')?8:200
  const tasks=styles.flatMap(style=>Array.from({length:runs},(_,i)=>({style,seed:`TEST-${i}`})))
  const threads=Math.min(8,availableParallelism(),tasks.length)
  const pending=Array.from({length:threads},(_,id)=>worker(tasks.filter((_,i)=>i%threads===id)))
  const chains=probes()
  const results=(await Promise.all(pending)).flat().sort((a,b)=>a.seed.localeCompare(b.seed)||a.job-b.job)
  const rows=Object.fromEntries(styles.map(style=>[style,results.filter(r=>r.style===style)]))
  const stats=styles.map(style=>summarize(style,rows[style]))
  const expert=sum(rows.expert,r=>r.bank)
  const comparison=styles.map(style=>({style,bankVsExpertPct:expert?pct(sum(rows[style],r=>r.bank)/expert):null,
    maxBank:max(rows[style],r=>r.bank),maxGross:max(rows[style],r=>r.score),
    medianRunBank:median(Object.values(Object.groupBy(rows[style],r=>r.seed)),jobs=>sum(jobs,r=>r.bank)),
    medianRunSec:round(median(Object.values(Object.groupBy(rows[style],r=>r.seed)),jobs=>sum(jobs,r=>r.elapsed))),
    escapedCollapsePct:pct(mean(rows[style],r=>r.escaped&&r.collapse))}))
  const expertMedian=median(rows.expert,r=>r.bank),good=expertMedian/2
  const masherMedian=median(rows.masher,r=>r.bank)
  const caught=rows.expert.filter(r=>r.phase==='caught').length
  const {credit,total}=stats.find(s=>s.summary.style==='expert')
  // A winning build is the final three picks of an expert who escaped all
  // four jobs. Count each run once; early jobs have incomplete builds.
  const winners=Object.values(Object.groupBy(rows.expert,r=>r.seed))
    .filter(group=>group.length===4&&group.every(r=>r.escaped)).map(group=>group.at(-1).build)
  const picks=Object.fromEntries(upgrades.map(({id})=>[id,winners.filter(b=>b.includes(id)).length]))
  const maxGap=Math.max(max(results,r=>r.gap),max(chains,c=>c.gap))
  const metrics={expertMedian,good,masherMedian,caught,caughtPct:pct(caught/rows.expert.length),
    winningBuilds:winners.length,picks,maxGap:round(maxGap),wallSeconds:round((performance.now()-started)/1000)}
  const checks={
    'Complete four-job runs':styles.every(k=>rows[k].length===runs*4)&&
      styles.every(k=>new Set(rows[k].map(r=>r.seed)).size===runs)&&
      results.every(r=>r.build.length===r.job-1&&new Set(r.build).size===r.build.length&&
        (r.style==='idle'||r.counts.ignite&&(r.counts.escape||r.counts.caught))),
    'Idle clock stopped':rows.idle.every(r=>r.phase==='case'&&!r.score&&!r.elapsed&&r.seconds===r.clock),
    'Torch then wait never extracts':rows.torch.every(r=>r.phase==='caught'),
    'Idle and torch always bank below half expert median':[...rows.idle,...rows.torch].every(r=>r.bank<good),
    'Expert median bank at least 3x masher median':expertMedian>=3*masherMedian,
    'Cautious always escapes':rows.cautious.every(r=>r.escaped),
    'Every cautious bank below half expert median':rows.cautious.every(r=>r.bank<good),
    'Expert caught in 10–25% of jobs':caught*10>=rows.expert.length&&caught*4<=rows.expert.length,
    'Every point attributed':results.every(r=>sum(Object.values(r.byTool),n=>n)===r.score),
    'No tool earns over 50% of expert gross':total>0&&[...tools,'kick'].every(k=>(credit[k]||0)*2<=total),
    'No upgrade common to every winning expert build':winners.length>0&&Object.values(picks).every(n=>n<winners.length),
    'At most 6s between changes or decisions':maxGap<=6+1e-8,
    'All six chain setups collapse':chains.length===6&&chains.every(c=>c.collapsed)
  }
  if(process.argv.includes('--json')){
    console.log(JSON.stringify({runs,threads,stats,comparison,metrics,chains,checks,results}))
  }else{
    console.log(`${runs} seeds × 4 jobs × ${styles.length} styles = ${results.length} jobs + ${chains.length} probes in ${metrics.wallSeconds}s (${threads} workers).`)
    console.log('Means unless labeled. Bank includes losses. changeGap excludes offers and last call.')
    console.table(stats.map(s=>s.summary))
    console.table(comparison)
    console.log('Gross points by source (%). System includes the environmental columns to its right.')
    console.table(stats.map(s=>s.shares))
    console.log('Independent no-upgrade probe: notch three posts, launch tank, weaken and heat frame, retreat.')
    console.table(chains.map(c=>({...c,gap:round(c.gap),changeGap:round(c.changeGap)})))
    console.log(`Good bank ≥ ${good}. Experts caught: ${caught}/${rows.expert.length} (${metrics.caughtPct}%).`)
    console.log(`Picks in ${winners.length} expert builds escaping all four jobs:`,picks)
    for(const [label,ok] of Object.entries(checks))console.log(ok?'PASS':'FAIL',label)
  }
  if(!Object.values(checks).every(Boolean))process.exitCode=1
}

if(isMainThread)await main()
else parentPort.postMessage(workerData.flatMap(run))
