const el=id=>document.getElementById(id)
const local=location.origin==='http://127.0.0.1:18860'
let state=Line.initial(), historyRows=[], jog=0, busy=false, offline=false
el('source').textContent=local?'LOCAL SIMULATOR · REST + SQLITE':'OFFLINE SIMULATION · NO CONNECTION'
const labels=['Normal','Bearing wear','Cooling loss','High vibration','Overcurrent','Belt jam','Sensor loss','Drive drag','Motor failure','Bad temperature','Emergency']
Line.faults.forEach((f,i)=>el('fault').add(new Option(labels[i],f)))
async function send(cmd){
 if(!local){
  if(cmd==='jog')jog=20
  Line.command(state,cmd)
  render()
  return
 }
 try{
  const result=await fetch('/control/'+cmd,{method:'POST',headers:{'X-Twin':'local'}})
  if(!result.ok)throw Error()
  state=await result.json()
 }catch{offline=true}
 render()
}
for(const id of ['start','stop','mode','reset','emergency']){
 el(id).onclick=()=>send(id==='start'&&state.mode==='MANUAL'?'jog':id)
}
el('fault').onchange=e=>send(e.target.value)
function plot(){
 const canvas=el('plot'), ctx=canvas.getContext('2d')
 const values=historyRows.map(x=>x[el('series').value])
 const max=Math.max(1,...values)*1.1
 ctx.clearRect(0,0,840,190)
 ctx.strokeStyle='#314554';ctx.lineWidth=1
 for(let y=10;y<=180;y+=42){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(840,y);ctx.stroke()}
 ctx.strokeStyle='#65ebc7';ctx.lineWidth=3;ctx.beginPath()
 let gap=true
 values.forEach((v,i)=>{
  if(v===null){gap=true;return}
  ctx[gap?'moveTo':'lineTo'](840*(120-values.length+i)/120,181-v/max*170)
  gap=false
 })
 ctx.stroke()
 el('range').textContent='0 – '+max.toFixed(2)+' · 1 Hz'
}
function render(){
 if(state.controller==='IronPLC')el('source').textContent='LOCAL SIMULATION · IRONPLC + JS PLANT'
 const s=state
 el('clock').textContent=s.time.toFixed(1)+' s'
 el('state').textContent=offline?'LINK LOST':s.state
 el('state').className=offline||s.code?'trip':''
 el('mode').textContent=s.mode
 el('mode').disabled=s.state!=='IDLE'
 el('start').textContent=s.mode==='AUTO'?'▶ Start':'▶ Jog 2s'
 el('start').disabled=s.state!=='IDLE'||s.fault!=='normal'||offline
 el('fault').value=s.fault
 el('feed').textContent=s.feeder?'M01 · ON':'M01 · OFF'
 el('drive').textContent='M02 · '+(s.drive*50).toFixed(1)+' Hz'
 el('m1').setAttribute('transform','translate(86 168) rotate('+(s.fed*40+(s.feeder?s.time*90:0))+')')
 el('m2').setAttribute('transform','translate(673 168) rotate('+s.distance*150+')')
 el('beam').setAttribute('stroke',s.beam?'#ffb054':'#61e4c4')
 el('rubber').setAttribute('patternTransform','translate('+s.distance*75+' 0)')
 el('parts').innerHTML=s.parts.map(x=>'<use href="#box" x="'+(42+x*75)+'" y="80"/>').join('')
 el('processValues').innerHTML=[['GOOD',s.count-s.reject],['RATE',s.feeder?(30*s.speed).toFixed(1)+'/min':'0/min'],['ENERGY',s.kwh.toFixed(3)+' kWh'],['OEE',s.oee.toFixed(1)+'%']].map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')
 el('signals').innerHTML=[['Belt speed',s.speed.toFixed(2)+' m/s'],['Motor temp',s.temp===null?'LOST':s.temp.toFixed(1)+' °C'],['Vibration',s.mm.toFixed(2)+' mm/s'],['Current',s.amps.toFixed(1)+' A'],['Power',s.power.toFixed(2)+' kW'],['Photoeye',s.beam?'BLOCKED':'CLEAR']].map(([k,v])=>'<div class="row">'+k+'<b>'+v+'</b></div>').join('')
 el('alert').textContent=offline?'Connection lost · values stale':s.code||'No active alarms'
 el('alert').className=s.code||offline?'trip':''
 el('events').replaceChildren(...s.events.map(([t,msg])=>{const row=document.createElement('div');row.textContent=t+' s · '+msg;return row}))
 if(!s.events.length)el('events').textContent='No events this session'
 el('health').textContent=s.code?'Inspect before reset':s.trend>2?'Inspect bearing':s.temp>65?'Check cooling':s.state==='RUN'?'Within limits':'Standby'
 plot()
}
async function scan(){
 if(busy)return
 busy=true
 try{
  if(local){
   const get=async path=>(await fetch(path,{signal:AbortSignal.timeout(1500)})).json()
   state=await get('/state')
   if(!historyRows.length||Math.floor(state.time)!==scan.second){
    historyRows=await get('/history');scan.second=Math.floor(state.time)
   }
  }else{
   if(jog>0&&--jog===0)Line.command(state,'stop')
   Line.tick(state)
   if(Number.isInteger(state.time)){historyRows.push({...state});if(historyRows.length>120)historyRows.shift()}
  }
  offline=false
 }catch{offline=true}
 finally{busy=false;render()}
}
scan();setInterval(scan,100)
