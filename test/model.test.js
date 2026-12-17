import test from 'node:test'
import assert from 'node:assert/strict'
import '../docs/model.js'
const {initial,command,tick,faults}=Line
function baseline(){
 const s=initial();command(s,'start')
 for(let i=0;i<200;i++)tick(s)
 return s
}
test('transport, metering and manual interlock',()=>{
 const s=baseline()
 assert(s.count>4&&s.oee>0&&s.oee<=100&&s.kwh>0)
 command(s,'stop');for(let i=0;i<50;i++)tick(s)
 command(s,'mode');command(s,'jog');for(let i=0;i<50;i++)tick(s)
 assert(s.speed<.4&&s.speed>.3&&!s.feeder)
})
for(const [i,f] of faults.slice(1).entries())test(f+' trip and reset',()=>{
 const s=baseline();command(s,f)
 for(let n=0;n<350;n++)tick(s)
 assert.equal(s.code.slice(0,3),['E08','E05','E08','E07','E06','E03','E09','E02','E04','E01'][i])
 command(s,'reset');command(s,'start');assert.equal(s.state,'TRIPPED')
 command(s,'normal');for(let n=0;n<800;n++)tick(s)
 command(s,'reset');command(s,'start');for(let n=0;n<50;n++)tick(s)
 assert.equal(s.state,'RUN')
})
test('thermal reset blocked until cool',()=>{
 const s=baseline()
 command(s,'heat')
 while(!s.code&&s.time<60)tick(s)
 command(s,'normal');s.thermal=s.temp=95
 for(let i=0;i<35;i++)tick(s)
 command(s,'reset')
 assert.equal(s.state,'TRIPPED')
})
test('external output controls motion while plant trips override feeding',()=>{
 const s=initial()
 const out={state:'RUN',drive:.7,feeder:false,integral:.1,prev:0}
 tick(s,0,out)
 assert(Math.abs(s.speed-.098)<1e-10)
 assert.equal(s.drive,.7)
 assert.equal(s.integral,.1)
 command(s,'sensor')
 tick(s,0,{...out,feeder:true})
 assert.equal(s.state,'TRIPPED')
 assert.equal(s.drive,0)
 assert.equal(s.feeder,false)
})
test('new holdout health, counts and PID error metrics',async()=>{
 await import('../docs/results.js')
 const {pid,detectors}=globalThis.results
 for(const x of pid){
  assert(x.settle>0&&x.settle<=30)
  assert(Math.abs(x.mae*30-x.iae)<.002)
  assert.equal(x.curve.length,100)
 }
 const [rules,raw,filtered]=detectors
 assert.equal(filtered.tp,700)
 assert(filtered.fp<raw.fp&&filtered.delay<rules.delay)
 assert(filtered.groups.every(g=>g.hits<=100))
})
test('reset without an alarm cannot interrupt or restart motion',()=>{
 const s=baseline()
 command(s,'reset')
 assert.equal(s.state,'RUN')
 command(s,'stop')
 command(s,'reset')
 assert.equal(s.state,'STOPPING')
})
