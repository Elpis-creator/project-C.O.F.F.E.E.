// Isolated startup checks use only generated secrets and loopback addresses.
import {spawn} from 'node:child_process'
import {randomBytes,createHmac} from 'node:crypto'
import {once} from 'node:events'
import {createServer} from 'node:net'
import {resolve} from 'node:path'

const key=randomBytes(48).toString('base64')
const password=randomBytes(24).toString('hex')
const server=createServer()
server.listen(0,'127.0.0.1')
await once(server,'listening')
const url='http://127.0.0.1:'+server.address().port
server.close()
const env={
  PATH:process.env.PATH,SystemRoot:process.env.SystemRoot,TEMP:process.env.TEMP,
  HOME:process.env.HOME,USERPROFILE:process.env.USERPROFILE,DOTNET_ENVIRONMENT:'Production',
  Logging__EventLog__LogLevel__Default:'None',
  ASPNETCORE_URLS:url,JwtData__SigningKey:key,JwtData__Issuer:'BE03',JwtData__Audience:'BE03-tests',
  JwtData__ExpirationInHours:'1',ConnectionStrings__Redis:'127.0.0.1:1',
  POSTGRES_DB:'BE03',POSTGRES_HOST:'127.0.0.1',POSTGRES_USER:'BE03',POSTGRES_PASSWORD:password
}
const dll=resolve('Backend/bin/Debug/net10.0/project-coffee.dll')
function check(name,ok){
  console.log(name,ok?'PASS':'FAIL')
  if(!ok)process.exitCode=1
}
function start(extra){
  const child=spawn('dotnet',[dll],{cwd:'Backend',env:{...env,...extra},windowsHide:true,timeout:18000})
  let log=''
  for(const s of [child.stdout,child.stderr])s.on('data',data=>log+=data)
  return {child,output:()=>log}
}
for(const [field,value,environment='Production'] of [
  ['JwtData__SigningKey',undefined],['JwtData__SigningKey','tiny'],
  ['JwtData__SigningKey','REPLACE_ME_'+randomBytes(32).toString('hex')],
  ['POSTGRES_PASSWORD',undefined],['POSTGRES_PASSWORD','CHANGE_ME'],['POSTGRES_PASSWORD','weak'],
  ['POSTGRES_PASSWORD','weak','Development'],
  ['JwtData__Issuer',''],['JwtData__Audience',''],['JwtData__ExpirationInHours','0'],
  ['ConnectionStrings__Redis','']
]){
  const {child,output}=start({[field]:value,DOTNET_ENVIRONMENT:environment})
  const [code]=await once(child,'close')
  const s=output()
  check(environment+' invalid '+field+' '+(value===undefined?'missing':value.length),code!==0 &&
    s.includes('Missing or unsafe configuration: '+field.replace('__',':')) &&
    !s.includes(key)&&!s.includes(password)&&(!value||value.length<4||!s.includes(value)))
}
const {child,output}=start({})
try {
  for(let i=0;i<100&&!output().includes('Now listening')&&child.exitCode===null;i++)
    await new Promise(r=>setTimeout(r,100))
  check('isolated startup',output().includes('Now listening'))
  const encode=data=>Buffer.from(JSON.stringify(data)).toString('base64url')
  const now=Math.floor(Date.now()/1000)
  for(const [name,secret,exp] of [['expired',key,now-3600],['wrong signature',randomBytes(48),now+3600]]){
    const body=encode({alg:'HS256',typ:'JWT'})+'.'+encode({iss:'BE03',aud:'BE03-tests',exp})
    const jwt=body+'.'+createHmac('sha256',secret).update(body).digest('base64url')
    const r=await fetch(url+'/api/Order/my',{headers:{Authorization:'Bearer '+jwt},redirect:'manual'})
    check(name+' HTTP '+r.status,r.status===401)
  }
} finally {child.kill()}
