import {resolve} from 'node:path'
import {existsSync} from 'node:fs'
import {preview} from 'vite'
if(existsSync('.browsers'))process.env.PLAYWRIGHT_BROWSERS_PATH??=resolve('.browsers')
const {chromium}=await import('playwright')
const browser=await chromium.launch({args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']})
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
    window.requestAnimationFrame=cb=>request(t=>{
      if(t!==last){
        if(!window.fast)window.framesMs.push(t-last)
        clock+=window.fast?121:t-last
        last=t
      }
      cb(clock)
    })
  })
  page.on('pageerror',e=>console.error(e.stack))
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,350))})
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#loading',{state:'hidden',timeout:15000})
  const snap=name=>page.screenshot({path:`market-${phone?'phone-':''}${name}.png`})
  await snap('start')
  await page.keyboard.down('Space')
  await page.waitForFunction(()=>document.querySelector('[data-field=score]').textContent!=='0',null,{timeout:8000})
  await page.keyboard.up('Space')
  if(bench){
    await page.waitForSelector('.job-urgent',{timeout:160000})
    console.log(await page.evaluate(async()=>{
      const g=document.createElement('canvas').getContext('webgl2')
      const info=(await navigator.gpu?.requestAdapter())?.info
      return [g?.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),info?.vendor,info?.architecture,document.querySelector('#scene').width]
    }))
    await page.evaluate(()=>window.fast=false)
  }else await page.waitForTimeout(2400)
  await snap('live')
  console.log(await page.locator('.job-hud').innerText())
  await page.keyboard.press('e')
  if(bench){
    await page.waitForTimeout(1070)
    await snap('collapse')
  }
  await page.waitForSelector('.job-result:visible')
  if(bench)console.log(await page.evaluate(()=>{
    const ms=window.framesMs.slice(1).sort((a,b)=>a-b)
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
}finally{
  await browser.close()
  await server.close()
}
