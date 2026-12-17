import './docs/model.js'
import {performance} from 'node:perf_hooks'
const {initial,tick,command}=Line
import {episode,methods,cases,mean} from './episodes.js'
for(const [method,detect] of Object.entries(methods)){
 let fp=0,tp=0,delays=[]
 for(const f of cases){
  const found=[]
  for(let i=0;i<40;i++){
   const k=episode(1000+cases.indexOf(f)*100+i,f).findIndex(detect)
   if(k>=0)found.push(.1*(k+1))
  }
  if(f==='normal')fp=found.length
  else {tp+=found.length;delays.push(...found)}
  console.log(method,f,found.length,found.length?mean(found).toFixed(3):'-')
 }
 console.log(method,{fp,tp,accuracy:(tp+40-fp)/320,precision:tp/(tp+fp),recall:tp/280,delay:mean(delays)})
}
const times=[]
for(let j=0;j<5;j++){
 const s=initial();command(s,'start')
 const t=performance.now()
 for(let n=0;n<100000;n++)tick(s)
 times.push(+(performance.now()-t).toFixed(2))
}
console.log('100k ticks ms',times,'peak RSS KiB',process.resourceUsage().maxRSS)
