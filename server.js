import http from 'node:http'
import net from 'node:net'
import {DatabaseSync} from 'node:sqlite'
import {mkdirSync,readFileSync} from 'node:fs'
import './docs/model.js'

const host='127.0.0.1', port=18860
mkdirSync('.runtime',{recursive:true})
const db=new DatabaseSync(process.env.TWIN_TEST?':memory:':'.runtime/history.db')
db.exec('CREATE TABLE IF NOT EXISTS samples(id INTEGER PRIMARY KEY, ts INTEGER, speed REAL, temp REAL, mm REAL, amps REAL, code TEXT)')
const put=db.prepare('INSERT INTO samples(ts,speed,temp,mm,amps,code) VALUES(?,?,?,?,?,?)')
const history=db.prepare('SELECT * FROM samples ORDER BY id DESC LIMIT 120')
const trim=db.prepare('DELETE FROM samples WHERE id <= (SELECT max(id) FROM samples)-3600')
const s=Line.initial()
const plc=process.argv.includes('--plc')?(await import('./iron.js')).controller():null
if(plc){
 s.controller='IronPLC'
 process.on('exit',plc.close)
 process.once('SIGINT',()=>process.exit(0))
 process.once('SIGTERM',()=>process.exit(0))
}
const files=new Map(['/','/model.js','/app.js','/results.js','/evidence.js','/style.css'].map(p=>[p,readFileSync('docs'+(p==='/'?'/index.html':p))]))
let jogUntil=0
setInterval(()=>{
 if(s.mode==='MANUAL'&&Date.now()>jogUntil&&['STARTING','RUN'].includes(s.state))Line.command(s,'stop')
 if(plc)plc.step(s)
 else Line.tick(s)
 if(Number.isInteger(s.time)){
  put.run(Date.now(),s.speed,s.temp,s.mm,s.amps,s.code)
  trim.run()
 }
},100)
http.createServer((req,res)=>{
 const send=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value))}
 if(req.headers.host!==host+':'+port)return send(403,null)
 if(req.method==='GET'){
  if(files.has(req.url)){
   res.writeHead(200,{'Content-Type':req.url==='/'?'text/html; charset=utf-8':req.url.endsWith('css')?'text/css':'text/javascript','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'"})
   return res.end(files.get(req.url))
  }
  if(req.url==='/state')return send(200,s)
  if(req.url==='/history')return send(200,history.all().reverse())
 }
 if(req.method==='POST'&&req.url.startsWith('/control/')){
  if(req.headers['x-twin']!=='local'||(req.headers.origin&&req.headers.origin!=='http://'+host+':'+port))return send(403,null)
  const cmd=req.url.slice(9)
  if(![...Line.faults,'mode','jog','reset','start','stop'].includes(cmd))return send(400,null)
  if(cmd==='jog')jogUntil=Date.now()+2000
  Line.command(s,cmd);return send(200,s)
 }
 send(404,null)
}).listen(port,host,()=>console.log('HMI http://127.0.0.1:18860/'))

// Read-only Modbus TCP function 03, unit 1. MBAP length includes unit ID.
net.createServer(socket=>{
 let bytes=Buffer.alloc(0)
 socket.on('error',()=>socket.destroy()).setTimeout(5000,()=>socket.destroy())
 socket.on('data',chunk=>{
  bytes=Buffer.concat([bytes,chunk])
  while(bytes.length>=7){
   if(bytes.readUInt16BE(2)!==0||bytes.readUInt16BE(4)!==6||bytes[6]!==1)return socket.destroy()
   if(bytes.length<12)return
   const frame=bytes.subarray(0,12);bytes=bytes.subarray(12)
   const start=frame.readUInt16BE(8),n=frame.readUInt16BE(10)
   const regs=[s.speed*1000,s.temp===null?65535:s.temp*10,s.mm*100,s.amps*100,s.count%65536,Number(!!s.code)]
   const err=frame[7]!==3?1:!n?3:start+n>regs.length?2:0
   const reply=Buffer.alloc(9+(err?0:2*n))
   frame.copy(reply,0,0,7);reply.writeUInt16BE(reply.length-6,4)
   reply[7]=err?frame[7]|128:3;reply[8]=err||n*2
   if(!err)for(let i=0;i<n;i++)reply.writeUInt16BE(Math.round(regs[start+i]),9+i*2)
   socket.write(reply)
  }
 })
}).listen(18502,host)
if(process.argv.includes('--protocols'))await (await import('./protocols.js')).start(s)
