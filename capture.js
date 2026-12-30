import {resolve} from 'node:path'
import {existsSync} from 'node:fs'
import {preview} from 'vite'
if(existsSync('.browsers'))process.env.PLAYWRIGHT_BROWSERS_PATH??=resolve('.browsers')
const {chromium}=await import('playwright')
const browser=await chromium.launch({args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--force-high-performance-gpu']})
const server=await preview({preview:{host:'127.0.0.1',port:0}})
try{
  const phone=process.argv.includes('--phone')
  const bench=process.argv.includes('--bench')
  const page=await browser.newPage({viewport:phone?{width:390,height:844}:bench?{width:1920,height:1080}:{width:1280,height:720},hasTouch:phone,isMobile:phone})
  if(bench)await page.addInitScript(()=>{
    const request=window.requestAnimationFrame
    let last=0,clock=0
    window.framesMs=[]
    window.fast=true
    const getAdapter=navigator.gpu?.requestAdapter.bind(navigator.gpu)
    if(getAdapter)navigator.gpu.requestAdapter=async options=>{
      const a=await getAdapter(options)
      window.deviceInfo=[a?.info.vendor,a?.info.architecture]
      return a
    }
    window.requestAnimationFrame=cb=>request(t=>{
      if(t!==last){
        if(!window.fast)window.framesMs.push(t-last)
        clock+=window.fast?121:t-last
        last=t
      }
      cb(clock)
    })
  })
  const errors=[]
  page.on('pageerror',e=>errors.push(e.stack))
  page.on('console',m=>{
    if(m.type()==='error'||/Switching the arena|reflections unavailable/.test(m.text()))errors.push(m.text().slice(0,350))
  })
  await page.goto(server.resolvedUrls.local[0]+'?seed=B')
  await page.waitForSelector('#loading',{state:'hidden',timeout:15000})
  if(phone)await page.tap('[data-cmd=play]')
  else{
    await page.click('[data-cmd=mouseLook]')
    await page.click('[data-cmd=play]')
  }
  const snap=name=>page.screenshot({path:`market-${bench?'bench-':phone?'phone-':''}${name}.png`})
  const touch=phone&&await page.context().newCDPSession(page)
  const press=(x,y)=>touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
  const release=()=>touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  async function move(key,condition){
    if(phone){
      const stick=await page.locator('.walk-stick').first().boundingBox()
      await press(stick.x+stick.width/2,stick.y+stick.height*(key==='w' ? .1 : .9))
    }else await page.keyboard.down(key)
    try{await page.waitForFunction(condition,null,{timeout:12000})}
    catch(error){
      console.error(await page.locator('.job-hud').innerText())
      await snap('stuck')
      throw error
    }finally{
      if(phone)await release()
      else await page.keyboard.up(key)
    }
  }
  await snap('start')
  if(bench){
    await page.keyboard.press('Escape')
    await page.waitForSelector('.job-pause:visible')
    const api=await page.locator('[data-field=details]').innerText()
    const quality=await page.locator('[data-field=quality]').innerText()
    console.log(api,quality)
    if(!/WebGPU/i.test(api)||!/High/i.test(quality))throw Error('Expected WebGPU on High')
    await page.keyboard.press('Escape')
  }
  if(phone)await press(195,422)
  else await page.keyboard.down('Space')
  await page.waitForFunction(()=>document.querySelector('[data-field=score]').textContent!=='0',null,{timeout:8000})
  if(phone)await release()
  else await page.keyboard.up('Space')
  if(bench){
    // Cross the line, then back out. The pickup marker can be off-screen
    // during the blast; the goal changes as soon as we cross either way.
    const outside=()=>document.querySelector('[data-field=goal]').textContent.includes('W to enter')
    await page.waitForFunction(outside)
    await move('w',()=>!document.querySelector('[data-field=goal]').textContent.includes('W to enter'))
    await move('s',outside)
    await page.waitForSelector('.job-urgent',{timeout:160000})
    console.log(await page.evaluate(()=>{
      const canvas=document.querySelector('#scene')
      return [window.deviceInfo,canvas.width,canvas.height]
    }))
    if(await page.locator('[data-field=supports]').textContent()!=='5/5')throw Error('Did not reach a full collapse')
    await page.waitForSelector('[data-cmd=exit]:visible',{timeout:5000})
  }else await page.waitForTimeout(2400)
  if(!bench){
    await snap('live')
    await move('w',()=>!!document.querySelector('#job-pickup[data-near=true]:not([hidden])'))
    const tag=page.locator('#job-pickup')
    await page.waitForTimeout(250)
    if(await tag.getAttribute('data-open')==='false'){
      const box=await tag.boundingBox()
      const x=box.x+box.width/2,y=box.y+box.height/2
      if(phone)await press(x,y)
      else{await page.mouse.move(x,y);await page.mouse.down()}
      await page.waitForTimeout(720)
      if(phone){
        await release()
        await page.tap('[data-tool="3"][data-cmd=tool]')
        await page.touchscreen.tap(x,y)
      }else{
        await page.mouse.up()
        await page.keyboard.press('4')
        await page.keyboard.press('Space')
      }
    }
    await move('w',()=>!document.querySelector('[data-field=loot]').textContent.startsWith('0/'))
    await move('s',()=>!document.querySelector('[data-cmd=exit]').hidden)
  }
  console.log(await page.locator('.job-hud').innerText())
  if(bench)await page.evaluate(()=>window.fast=false)
  if(phone)await page.tap('[data-cmd=exit]')
  else await page.keyboard.press('e')
  if(bench&&process.argv.includes('--snap')){
    await page.waitForTimeout(1230)
    await snap('collapse')
  }
  await page.waitForSelector('.job-result:visible')
  if(bench)console.log(await page.evaluate(()=>{
    const ms=window.framesMs.slice(1,-1).sort((a,b)=>a-b)
    return {frames:ms.length,fps:1000*ms.length/ms.reduce((a,b)=>a+b,0),p95:ms[Math.floor(ms.length*.95)]}
  }))
  await snap('payoff')
  const start=Date.now()
  await page.keyboard.press('r')
  await page.waitForSelector('.job-prep:visible')
  console.log('Retry',Date.now()-start,'ms',await page.locator('#contact').innerText())
  await page.keyboard.down('w')
  await page.waitForTimeout(515)
  await page.keyboard.up('w')
  await page.keyboard.press('q')
  await page.keyboard.down('w')
  await page.waitForTimeout(1650)
  await page.keyboard.up('w')
  await page.keyboard.press('2')
  await snap('inside')
  if(errors.length)throw Error(errors.join('\n'))
}finally{
  await browser.close()
  await server.close()
}
