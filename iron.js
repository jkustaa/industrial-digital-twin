import './docs/model.js'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'

const states=['IDLE','STARTING','RUN','STOPPING','TRIPPED']
function real(x){
 if(!Number.isFinite(x)||Math.abs(x)>2)throw Error('Invalid scan input')
 return x.toFixed(12)
}
function flag(x){return x?'TRUE':'FALSE'}
function run(tool,args){
 return execFileSync('.runtime/'+tool,args,{encoding:'utf8',timeout:1500,maxBuffer:16384})
}

// The command-line VM has no live input port. Restore only retained FB state.
export function controller(){
 const dir=mkdtempSync('.runtime/scan-')
 const source=dir+'/step.st',image=dir+'/step.iplc'
 let state=0,integral=0,previous=0,pendingTrip=false
 function scan(s){
  const auto=s.mode==='AUTO',active=['STARTING','RUN'].includes(s.state)
  const reset=state===4&&!s.code&&s.fault==='normal'&&s.temp!==null&&s.temp<80&&s.speed<.02
  writeFileSync(source,`PROGRAM Live
VAR
 Belt : Conveyor;
END_VAR
Belt.State := ${state};
Belt.Integral := ${real(integral)};
Belt.Previous := ${real(previous)};
Belt(StartCmd := ${flag(auto&&active&&!reset)}, StopCmd := ${flag(s.state==='STOPPING')},
 Emergency := ${flag(s.fault==='emergency')}, Trip := ${flag(pendingTrip||s.code||s.fault==='motor')},
 ResetCmd := ${flag(reset)}, Automatic := ${flag(auto)}, Jog := ${flag(!auto&&active&&!reset)},
 Speed := ${real(s.speed)});
END_PROGRAM\n`,{mode:0o600})
  run('ironplcc',['compile','-o',image,'conveyor.st',source])
  const text=run('ironplcvm',['run',image,'--scans','1','--dump-vars'])
  const row=Object.fromEntries(text.trim().split(/\r?\n/).map(x=>x.split(': ')))
  const drive=Number(row.Drive)
  state=Number(row.State);integral=Number(row.Integral);previous=Number(row.Previous)
  if(!states[state]||!Number.isFinite(drive)||drive<0||drive>1.2||
     !(Math.abs(integral)<=.201)||!(Math.abs(previous)<=2)||!['TRUE','FALSE'].includes(row.Feeder))
    throw Error('Invalid VM output')
  return {state:states[state],drive,feeder:row.Feeder==='TRUE',integral,prev:previous}
 }
 function step(s){
  const output=scan(s)
  Line.tick(s,0,output)
  // Preserve a plant trip even if the HMI resets before the next VM call.
  pendingTrip=!!s.code&&state!==4
  return output
 }
 return {step,close:()=>rmSync(dir,{recursive:true,force:true})}
}
