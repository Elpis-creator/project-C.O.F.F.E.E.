import {spawnSync} from 'node:child_process'

// Refuse to register test users if the local API and cleanup target can diverge.
const context=spawnSync('docker',['compose','--env-file','.env.local','-p','coffee-v2',
  'port','backend','8080'],{encoding:'utf8',windowsHide:true})
if(context.status!==0 || context.stdout.trim()!=='127.0.0.1:8081'){
  throw Error('Expected the coffee-v2 backend on 127.0.0.1:8081')
}
