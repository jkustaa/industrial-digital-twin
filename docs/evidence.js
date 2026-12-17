;(()=>{
 const {pid,detectors}=globalThis.results
 const byId=id=>document.getElementById(id)
 function add(id,values){
  const r=byId(id).insertRow()
  for(const value of values)r.insertCell().textContent=value
 }
 const select=byId('profile')
 for(const x of pid){
  select.add(new Option(x.name))
  add('pidRows',[x.name,x.settle===null?'—':x.settle+' s',x.overshoot.toFixed(2)+'%',x.mae.toFixed(4)])
 }
 const path=x=>'M38 178 '+x.curve.map((y,i)=>'L'+(38+4.8*(i+1))+' '+(178-128*y)).join(' ')
 byId('reference').setAttribute('d',path(pid[1]))
 function draw(){
  const choice=pid[select.selectedIndex]
  byId('selected').setAttribute('d',path(choice))
  byId('gains').textContent='P / I / D   '+choice.gains.join('  ·  ')
  Array.from(byId('pidRows').rows).forEach((r,i)=>r.classList.toggle('highlight',i===select.selectedIndex))
 }
 select.selectedIndex=2
 select.onchange=draw
 draw()
 for(const x of detectors){
  const line=document.createElement('div')
  line.append(x.name)
  const meter=document.createElement('progress')
  meter.max=100;meter.value=x.fp
  meter.setAttribute('aria-label',x.name+' false alarms')
  line.append(meter,String(x.fp))
  byId('bars').append(line)
  add('metrics',[x.name,x.tp+'/700',x.delay.toFixed(2)+' s'])
 }
 detectors[0].groups.forEach(({fault},i)=>{
  if(i)add('faultRows',[fault,...detectors.map(x=>x.groups[i].seconds?.toFixed(2)??'—')])
 })
})()
