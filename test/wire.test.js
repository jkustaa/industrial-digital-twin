import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import net from 'node:net'
import {setTimeout as delay} from 'node:timers/promises'
import {connect} from 'mqtt'
import {OPCUAClient} from 'node-opcua-client'

const base='http://127.0.0.1:18860'
async function retry(fn){
 for(let i=0;i<100;i++){
  try{return await fn()}catch(err){if(i===99)throw err}
  await delay(250)
 }
}
async function modbus(){
 const sock=net.connect(18502,'127.0.0.1')
 try{
  await once(sock,'connect')
  sock.write(Buffer.from('000100000006010300000006','hex'))
  const [b]=await once(sock,'data')
  assert.equal(b[8],12)
  return b.readUInt16BE(9)
 }finally{sock.destroy()}
}
async function checkFrames(){
 const sock=net.connect(18502,'127.0.0.1')
 try{
  await once(sock,'connect')
  sock.setTimeout(3000,()=>sock.destroy())
  const bytes=[]
  const complete=new Promise((resolve,reject)=>{
   sock.on('data',chunk=>{
    bytes.push(...chunk)
    if(bytes.length>=27)resolve(Buffer.from(bytes))
   })
   sock.once('error',reject)
   sock.once('close',()=>reject(Error('Incomplete Modbus response')))
  })
  // Fragment the header, then send three coalesced requests.
  sock.write(Buffer.from('000100','hex'))
  await delay(20)
  sock.write(Buffer.from('000006010600000001000200000006010300060001000300000006010300000000','hex'))
  assert.equal((await complete).toString('hex'),'000100000003018601000200000003018302000300000003018303')
 }finally{sock.destroy()}
}
async function readUA(){
 const client=OPCUAClient.create({endpointMustExist:false,connectionStrategy:{maxRetry:0},keepSessionAlive:false})
 try{
  await client.connect('opc.tcp://127.0.0.1:18480/line')
  const session=await client.createSession()
  const value=await session.readVariableValue('ns=1;s=speed')
  await session.close()
  assert.equal(value.statusCode.value,0)
  return value.value.value
 }finally{await client.disconnect()}
}
test('REST, SQLite, Modbus, MQTT and OPC UA across a process restart',{timeout:90000},async()=>{
 const mqtt=connect('mqtt://127.0.0.1:18883',{reconnectPeriod:300})
 mqtt.on('error',()=>{})
 let latest,child
 mqtt.on('connect',()=>mqtt.subscribe('line/01/state'))
 mqtt.on('message',(_,data)=>latest=JSON.parse(data))
 const stop=async()=>{
  if(child&&child.exitCode===null&&!child.signalCode){const exit=once(child,'exit');child.kill();await exit}
 }
 try{
  for(let n=0;n<2;n++){
   latest=null
   const readings=[retry(modbus),retry(readUA),retry(()=>fetch(base+"/state"))]
   child=spawn(process.execPath,['server.js','--protocols'],{env:{...process.env,TWIN_TEST:'1'},stdio:'inherit'})
   const [speed,uaSpeed]=await Promise.all(readings)
   await checkFrames()
   assert.equal(speed,0);assert.equal(uaSpeed,0)
   assert.equal((await fetch(base+'/control/start',{method:'POST'})).status,403)
   const ctrl=cmd=>fetch(base+'/control/'+cmd,{method:'POST',headers:{'X-Twin':'local'}})
   assert.equal((await ctrl('unknown')).status,400)
   assert.equal((await fetch(base+'/control/start',{method:'POST',headers:{'X-Twin':'local',Origin:'https://example.invalid'}})).status,403)
   assert.equal((await ctrl('start')).status,200)
   await retry(()=>assert(latest?.speed>.8))
   assert(await modbus()>800)
   assert(await readUA()>.8)
   assert((await (await fetch(base+'/history')).json()).length>0)
   await ctrl('emergency')
   await retry(()=>assert(latest?.alarm.startsWith('E01')))
   await stop()
   await assert.rejects(modbus)
   await assert.rejects(readUA)
   await assert.rejects(fetch(base+'/state'))
   await retry(()=>assert(!mqtt.connected))
  }
 }finally{mqtt.end(true);await stop()}
})
