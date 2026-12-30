// Drive the production game entirely through its HUD and normal inputs.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {existsSync} from 'node:fs'
import {preview} from 'vite'
if(existsSync('.browsers'))process.env.PLAYWRIGHT_BROWSERS_PATH??=resolve('.browsers')
const {chromium}=await import('playwright')
const browser=await chromium.launch({args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--force-high-performance-gpu']})
const server=await preview({preview:{host:'127.0.0.1',port:0}})
const phone=process.argv.includes('--phone'),bench=process.argv.includes('--bench')
const viewport=phone?{width:390,height:844}:bench?{width:1920,height:1080}:{width:1280,height:720}
const page=await browser.newPage({viewport,isMobile:phone,hasTouch:phone,reducedMotion:'reduce'})
const errors=[]
page.on('pageerror',e=>errors.push(e.stack))
page.on('console',m=>{
  if(m.type()==='error'||/Switching the arena|reflections unavailable/.test(m.text()))errors.push(m.text().slice(0,300))
})
const field=name=>page.locator(`[data-field=${name}]`).textContent()
const snap=name=>!bench&&page.screenshot({path:`heavy-${phone?'phone-':''}${name}.png`})
const charge=()=>page.waitForFunction(()=>document.querySelector('.job-belt [data-tool="4"]').style.getPropertyValue('--fill')==='100%',null,{timeout:5000})
const press=key=>page.keyboard.press(key)
const pause=t=>page.waitForTimeout(t)
async function walk(key,time){
  await page.keyboard.down(key)
  await pause(time)
  await page.keyboard.up(key)
  await pause(250)
}
async function capture(stage){
  const name=stage?'refinery':'bridge'
  await page.waitForSelector('.job-prep:visible')
  await pause(350)
  assert.equal(await field('site'),stage?'Twin boilers':'Rail viaduct')
  await snap(name)
  if(phone){
    const rect=await page.locator('#reticle').boundingBox()
    const touch=await page.context().newCDPSession(page)
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:rect.x+rect.width/2,y:rect.y+rect.height/2}]})
    await charge()
    await snap('pull')
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await pause(700)
    assert.notEqual(await field('hits'),'0/2')
    await page.tap('[data-cmd=pause]')
    await page.tap('[data-cmd=retry]')
    await page.waitForSelector('.job-prep:visible')
    assert.equal(await field('hits'),'0/2')
    return
  }
  const scale=viewport.height/720
  const aim=async(x,y)=>{
    await page.mouse.move(x*scale,y*scale)
    await pause(55)
  }
  await page.keyboard.down('Space')
  await charge()
  await snap(`${name}-pull`)
  await aim(392,stage?386:360)
  await pause(780)
  await page.keyboard.up('Space')
  await pause(1100)
  // Clear the entrance by flinging its tank over the side of the lot.
  await aim(640,stage?550:522)
  await page.mouse.down()
  await charge()
  await aim(1140,140)
  await pause(750)
  await page.mouse.up()
  await walk('w',2580)
  await press('3')
  const posts=[]
  for(const side of [-1,1]){
    for(const dx of [350,385,318,420,302,465,278,510,250,545]){
      const x=640+side*dx,y=stage?487:460
      await aim(x,y)
      const label=await page.locator('#contact').innerText()
      if(!label.startsWith('SUPPORT'))continue
      posts.push([x,y])
      if(side<0)await snap(`${name}-scan`)
      await page.mouse.down()
      await pause(970)
      await page.mouse.up()
      break
    }
  }
  console.log(name,posts,await field('hits'))
  assert.equal(posts.length,2)
  await press('5')
  for(const [i,post] of posts.entries()){
    await aim(...post)
    if(!i&&bench)await page.evaluate(()=>{
      const ms=[]
      window.intervals=ms
      let last
      function tick(t){
        if(last)ms.push(t-last)
        last=t
        if(ms.length<140)requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })
    await page.mouse.down()
    await pause(360)
    await page.mouse.up()
    if(i===0)await snap(`${name}-fall`)
  }
  await page.keyboard.down('s')
  await page.waitForSelector('[data-cmd=exit]:visible',{timeout:4000})
  await pause(1150)
  await page.keyboard.up('s')
  await snap(`${name}-wreck`)
  if(bench){
    await page.waitForFunction(()=>window.intervals.length===140)
    const ms=(await page.evaluate(()=>window.intervals)).sort((a,b)=>a-b)
    console.log(name,'fps',1000*ms.length/ms.reduce((a,b)=>a+b),'p95 ms',ms[Math.ceil(ms.length*.95)-1])
  }
  await press('e')
  await page.waitForSelector('.job-result:visible')
  assert.equal(await field('outcome'),'Escaped')
  console.log(name,await field('bank'),'banked',await field('reason'))
  if(!stage)await page.locator('[data-cmd=pick]').first().click()
}
try{
  await page.goto(server.resolvedUrls.local[0]+'?mode=heavy&seed=BOLT')
  await page.waitForSelector('#loading',{state:'hidden',timeout:20000})
  if(phone)await page.tap('[data-cmd=play]')
  else{
    await page.click('[data-cmd=mouseLook]')
    await page.click('[data-cmd=play]')
  }
  if(bench){
    await press('Escape')
    await page.waitForSelector('.job-pause:visible')
    const device=await page.evaluate(async()=>{
      const {info}=await navigator.gpu.requestAdapter()
      const canvas=document.querySelector('#scene')
      return [info.vendor,info.architecture,canvas.width,canvas.height]
    })
    console.log(await field('details'),await field('quality'),device)
    assert.match(await field('details'),/WebGPU/)
    assert.equal(await field('quality'),'High')
    assert.deepEqual(device.slice(2),[1920,1080])
    await press('Escape')
    await press('r')
  }
  await capture(0)
  if(!phone){
    await capture(1)
    assert.equal(await field('title'),'Run complete')
    assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('pyro.heavy.v1')).best>0))
  }
  assert.deepEqual(errors,[])
}catch(e){
  console.error(errors,await page.locator('body').innerText())
  await page.screenshot({path:'heavy-stuck.png'})
  throw e
}finally{
  await browser.close()
  await server.close()
}
