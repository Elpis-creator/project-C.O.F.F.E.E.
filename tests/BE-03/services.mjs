import {spawnSync} from 'node:child_process'
import {isolated} from '../BE-04/stack.mjs'
function check(name,ok){
  console.log(name,ok?'PASS':'FAIL')
  if(!ok)process.exitCode=1
}
function compose(args,input){
  if(isolated) return isolated.compose(args,input)
  const result=spawnSync('docker',['compose','--env-file','.env.local','-p','coffee-v2',...args],
    {input,encoding:'utf8',windowsHide:true})
  return result.status===0?result.stdout.trim():null
}
check('compose',compose(['config','--quiet'])!==null)
check('Redis',compose(['exec','-T','redis','redis-cli','PING'])==='PONG')
const sql=compose(['exec','-T','base','sh','-c','psql -qAtX -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"'],
  `BEGIN READ ONLY;
  SELECT count(*) FROM "__EFMigrationsHistory" WHERE "MigrationId"='20261214191521_AddQuantityConstraints';
  SELECT count(*) FROM pg_constraint WHERE convalidated AND conname IN ('CK_CartItem_Quantity','CK_OrderProduct_Quantity');
  SELECT count(*) FROM "User" WHERE lower("Email") ~ '^be0[23][a-f0-9]{32}(owner|admin|other)?@example[.]invalid$';
  ROLLBACK;`)
const [migration,constraints,users]=(sql||'').split(/\r?\n/)
check('BE-09 migrations',migration==='1')
check('BE-02 constraints',constraints==='2')
check('test accounts absent',users==='0')
for(const [port,path,type] of [[8081,'/api/Product','application/json'],[8081,'/swagger/index.html','text/html'],
  [5174,'/','text/html'],[5174,'/api/Product','application/json']]){
  if(isolated && port===5174) continue
  const url=isolated ? new URL(path,isolated.api) : 'http://127.0.0.1:'+port+path
  const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(10000)})
  check((isolated?'backend':port)+path,r.status===200&&r.headers.get('content-type')?.startsWith(type))
}
for(const origin of ['http://localhost:5174','https://untrusted.invalid']){
  const r=await fetch((isolated?.api ?? 'http://127.0.0.1:8081/api/')+'Product',
    {headers:{Origin:origin},redirect:'error',signal:AbortSignal.timeout(10000)})
  const allowed=r.headers.get('access-control-allow-origin')
  check('CORS '+origin,r.status===200&&(origin.endsWith('5174')?allowed===origin:allowed===null))
}
