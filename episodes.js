import './docs/model.js'

const {initial,tick,command}=Line
function random(seed){
 return ()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
}
function episode(seed,fault){
 const s=initial(),rand=random(seed)
 command(s,'start')
 for(let i=0;i<500+seed%500;i++)tick(s,(rand()-.5)*.8)
 command(s,fault)
 const data=[]
 for(let i=0;i<200;i++){
  tick(s,(rand()-.5)*.8)
  const load=(rand()-.5)*(seed>=1000?1.2:.5)
  data.push([s.temp,s.mm+load*.45,s.amps+load,s.speed])
  if(s.code)break
 }
 return data
}
const train=Array.from({length:50},(_,i)=>episode(i+1,'normal')).flat()
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length
const stats=train[0].map((_,i)=>{
 const xs=train.map(r=>r[i]),m=mean(xs)
 return [m,Math.max(.03,Math.sqrt(mean(xs.map(x=>(x-m)**2))))]
})
const methods={
 rules:([t,v,a,s])=>t===null||t>75||v>3.5||a>7.5||s<.78,
 statistical:r=>r.some((x,i)=>x===null||Math.abs(x-stats[i][0])>3.5*stats[i][1])
}
const cases=['normal','bearing','heat','vibration','current','jam','sensor','drag']
export {episode,methods,cases,mean,stats}
