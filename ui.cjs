const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
  for(const url of ['file://'+process.cwd()+'/docs/index.html','http://127.0.0.1:18860/']){
   const p=await b.newPage({viewport:{width:1350,height:940}})
   const errors=[]
   p.on('pageerror',err=>errors.push(err))
   await p.goto(url)
   await p.click('#start',{timeout:5000})
   await p.waitForSelector('#parts use',{timeout:6000})
   await p.waitForTimeout(2600)
   if(url.startsWith('file'))await p.screenshot({path:'.runtime/preview.png'})
   await p.selectOption('#fault','jam')
   await p.waitForFunction(()=>document.querySelector('#alert').textContent.includes('E06'),null,{timeout:5000})
   await p.selectOption('#fault','normal')
   await p.click('#reset')
   await p.waitForFunction(()=>document.querySelector('#state').textContent==='IDLE',null,{timeout:5000})
   await p.setViewportSize({width:390,height:810})
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   await p.click('#mode')
   await p.waitForFunction(()=>document.querySelector('#mode').textContent==='MANUAL')
   await p.click('#start')
   await p.waitForFunction(()=>document.querySelector('#state').textContent==='RUN')
   await p.click('#emergency')
   await p.waitForFunction(()=>document.querySelector('#state').textContent==='TRIPPED')
   assert.equal(errors.length,0);console.log('PASS',url.split(':')[0])
   await p.close()
  }
 }finally{await b.close()}
})()
