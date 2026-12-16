import net from 'node:net'
import {Aedes} from 'aedes'
import {connect} from 'mqtt'
import {OPCUAServer} from 'node-opcua-server'
import {DataType,Variant} from 'node-opcua-variant'
import {SecurityPolicy,MessageSecurityMode} from 'node-opcua-client'

export async function start(s){
 const host='127.0.0.1'
 const broker=await Aedes.createBroker()
 await new Promise(resolve=>net.createServer(broker.handle).listen(18883,host,resolve))
 const mqtt=connect('mqtt://127.0.0.1:18883',{reconnectPeriod:500})
 mqtt.on('error',()=>console.warn('Broker offline'))
 setInterval(()=>{
  if(mqtt.connected)mqtt.publish('line/01/state',JSON.stringify({speed:s.speed,count:s.count,alarm:s.code,time:s.time}))
 },500)
 const ua=new OPCUAServer({host,hostname:host,port:18480,resourcePath:'/line',
  securityModes:[MessageSecurityMode.None],securityPolicies:[SecurityPolicy.None],
  serverInfo:{applicationUri:'urn:localhost:training:conveyor',productUri:'urn:training:line',applicationName:{text:'Training line'}}})
 await ua.initialize()
 const space=ua.engine.addressSpace
 const ns=space.getOwnNamespace()
 for(const key of ['speed','amps','mm','count']){
  ns.addVariable({organizedBy:space.rootFolder.objects,browseName:key,nodeId:'s='+key,
   dataType:'Double',minimumSamplingInterval:100,accessLevel:'CurrentRead',
   value:{get:()=>new Variant({dataType:DataType.Double,value:s[key]})}})
 }
 await ua.start()
 console.log('Protocols ready')
}
