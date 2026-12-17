/* One call advances the plant by 100 ms. All constants are training assumptions. */
(() => {
const faults = ['normal','bearing','heat','vibration','current','jam','sensor','drag','motor','range','emergency'];
const clamp = (x,a,b)=>Math.max(a,Math.min(x,b));
function initial(){
 return {time:0,state:'IDLE',mode:'AUTO',fault:'normal',code:'',events:[],speed:0,drive:0,
 thermal:24,temp:24,amps:0,mm:0,power:0,kwh:0,integral:0,prev:0,distance:0,parts:[],fed:0,
 count:0,reject:0,runtime:0,oee:0,beam:false,wear:0,trend:0,delay:0,feeder:false};
}
function command(s,cmd){
 if(faults.includes(cmd)){s.fault=cmd;return}
 if(cmd==='reset'&&s.code&&s.fault==='normal'&&s.speed<.02&&s.temp!==null&&s.temp<80){
  if(s.code)s.events.unshift([s.time,'RESET '+s.code]);
  s.code='';s.state='IDLE';s.delay=0;s.wear=0;
 }else if(cmd==='stop'&&!s.code)s.state='STOPPING';
 else if(s.state==='IDLE'&&s.fault==='normal'&&!s.code){
  if(cmd==='mode')s.mode=s.mode==='AUTO'?'MANUAL':'AUTO';
  if(cmd===(s.mode==='AUTO'?'start':'jog'))s.state='STARTING';
 }
}
function tick(s,noise=0,output=null,gains=[.4,.3,.05]){
 if(output)Object.assign(s,output);
 const f=s.fault;
 s.time=Math.round(s.time*10+1)/10;
 const running=['STARTING','RUN'].includes(s.state);
 if(running && ['bearing','drag'].includes(f))s.wear=Math.min(1,s.wear+.004);
 const target=s.mode==='AUTO'?1:.35;
 if(!output){
 const [kp,ki,kd]=gains;
 const e=target-s.speed;
 s.integral=running?clamp(s.integral+.1*e,-.2,.2):0;
 s.drive=running?clamp(target+kp*e+ki*s.integral+kd*(e-s.prev),0,1.2):0;
 s.prev=running?e:0;
 }
 const drag=f==='drag'?.65*s.wear:0;
 s.speed+=.14*(s.drive*(1-drag)-s.speed);
 if(f==='jam'||f==='motor')s.speed=0;
 if(s.speed<.001)s.speed=0;
 const wear=f==='bearing'?s.wear:0;
 s.amps=running?Math.max(0,2+s.speed*3+2*wear+drag*5+(f==='current'||f==='jam'?5:0)+noise):0;
 s.mm=running?Math.max(0,1.2+wear*5+(f==='vibration'?4:0)+noise):0;
 s.thermal+=.1*((24+.95*s.amps**2-s.thermal)/55+(running&&f==='heat'?5:0));
 s.temp=s.thermal;
 if(f==='range')s.temp=165;
 if(f==='sensor')s.temp=null;
 if(f==='jam'&&running)s.delay+=.1;else s.delay=0;
 s.trend=.9*s.trend+.1*s.mm;
 const fault=f==='emergency'?'E01 Emergency':f==='motor'?'E02 Motor':s.temp===null?'E03 Signal lost':
 s.temp>150?'E04 Invalid temperature':s.temp>=80?'E05 Overheat':s.delay>=1?'E06 Jam':
 s.amps>8?'E07 Overcurrent':s.mm>4?'E08 Vibration':drag>.38?'E09 Speed loss':'';
 if(fault&&!s.code){
  s.code=fault;s.state='TRIPPED';s.drive=0;
  s.events.unshift([s.time,fault]);s.events.length=Math.min(20,s.events.length);
 }
 if(!output&&s.state==='STARTING'&&s.speed>=target*.95)s.state='RUN';
 if(!output&&s.state==='STOPPING'&&s.speed<.02)s.state='IDLE';
 s.feeder=s.state==='RUN'&&s.mode==='AUTO'&&s.speed>=.9&&(!output||output.feeder);
 s.power=Math.sqrt(3)*400*.82*s.amps/1000+(s.feeder?.35:0);
 s.kwh+=s.power/36000;
 const dx=.1*s.speed;
 s.distance+=dx;
 if(s.feeder&&(!s.parts.length||s.parts.at(-1)>=2)){s.parts.push(0);s.fed++}
 s.parts=s.parts.map(x=>x+dx);
 s.beam=s.parts.some(x=>x>=7.6&&x<8);
 if(s.parts[0]>=8){s.parts.shift();s.count++;if(s.count%40===0)s.reject++}
 if(s.state==='RUN')s.runtime+=.1;
 s.availability=s.runtime/s.time;
 s.performance=s.runtime?Math.min(1,2*s.count/s.runtime):0;
 s.quality=s.count?1-s.reject/s.count:1;
 s.oee=100*s.availability*s.performance*s.quality;
 return s;
}
globalThis.Line={initial,command,tick,faults};
})();
