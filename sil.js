import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'
import {controller} from './iron.js'
import './docs/model.js'

const plc=controller(),s=Line.initial(),times=[]
const begin=performance.now()
const commands={0:'start',24:'jam',37:'normal',38:'reset',40:'start',63:'emergency',65:'reset',67:'normal',68:'reset',95:'reset',97:'mode',98:'jog',115:'stop'}
const expected={0:'STARTING',22:'RUN',36:'TRIPPED',39:'IDLE',62:'RUN',63:'TRIPPED',69:'TRIPPED',96:'IDLE',114:'RUN',115:'STOPPING',139:'IDLE'}
const paced=process.argv.includes('--paced')
let misses=0
try{
 for(let i=0;i<140;i++){
  const due=begin+100*i
  if(paced)await delay(Math.max(0,due-performance.now()))
  const start=performance.now()
  if(commands[i])Line.command(s,commands[i])
  const out=plc.step(s)
  const end=performance.now()
  times.push(end-start)
  if(paced&&end>due+100)misses++
  if(i in expected)assert.equal(s.state,expected[i],'scan '+i+' '+s.state+' '+s.code)
  if(i===22||i===62)assert(s.feeder&&s.speed>.95)
  if(i===36)assert.match(s.code,/^E06/)
  if(i===63)assert.match(s.code,/^E01/)
  if(i===114)assert(s.speed>.33&&s.speed<.4&&!s.feeder)
  if(s.code)assert(!s.drive&&!s.feeder)
  if([36,63,69].includes(i))assert.equal(out.state,'TRIPPED')
 }
 times.sort((a,b)=>a-b)
 console.log(JSON.stringify({scans:times.length,checks:Object.keys(expected).length,paced,
  medianMs:times[69],p95Ms:times[132],maxMs:times.at(-1),misses:paced?misses:null}))
}finally{plc.close()}

// An inter-scan reset must not hide a newly detected plant trip from ST.
const edge=controller(),line=Line.initial()
try{
 Line.command(line,'start')
 Line.command(line,'jam')
 for(let n=0;n<15&&!line.code;n++)edge.step(line)
 assert.match(line.code,/^E06/)
 Line.command(line,'normal')
 Line.command(line,'reset')
 assert.equal(edge.step(line).state,'TRIPPED')
 assert.equal(edge.step(line).state,'IDLE')
 assert.equal(line.drive,0)
 console.log('Inter-scan trip retained')
}finally{edge.close()}
