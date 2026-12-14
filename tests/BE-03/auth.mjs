import {isolated} from '../BE-04/stack.mjs'
if (!isolated) await import('./local-target.mjs')
import {randomUUID} from 'node:crypto'
import {spawnSync} from 'node:child_process'
const tag='BE03'+randomUUID().replaceAll('-','')
const email=tag+'@example.invalid'
const password=randomUUID()+'Aa9!'
function sql(input){
  if (isolated) return isolated.sql(input)
  const r=spawnSync('docker',['compose','--env-file','.env.local','-p','coffee-v2','exec','-T','base',
    'sh','-c','psql -qAtX -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"'],
    {input,encoding:'utf8',windowsHide:true})
  if(r.status!==0)throw Error('SQL check failed')
  return r.stdout.trim()
}
function check(name,ok){
  console.log(name,ok?'PASS':'FAIL')
  if(!ok)process.exitCode=1
}
async function request(path,data,headers={}){
  return fetch((isolated?.api ?? 'http://127.0.0.1:8081/api/')+path,{method:data?'POST':'GET',headers:{'Content-Type':'application/json',...headers},
    body:data ? JSON.stringify(data) : undefined,redirect:'error',signal:AbortSignal.timeout(10000)})
}
const auth=jwt=>request('Order/my',null,{Authorization:'Bearer '+jwt})
let id
try {
  const reg=await request('Auth/register',{name:'BE03',lastName:'Test',email,password})
  check('register',reg.status===200)
  if(reg.status!==200)throw Error()
  id=sql(`SELECT "UserId" FROM "User" WHERE lower("Email")=lower('${email}');`)
  if(!/^[a-f0-9-]{36}$/.test(id))throw Error()
  const login=await request('Auth/login',{email,password})
  const access=(await login.json()).data?.accessToken
  check('login',login.status===200&&!!access)
  const cookie=login.headers.get('set-cookie')||''
  check('cookie flags',/httponly/i.test(cookie)&&/secure/i.test(cookie)&&/samesite=lax/i.test(cookie))
  check('valid access',(await auth(access)).status===200)
  check('malformed',(await auth('invalid')).status===401)
  check('anonymous',(await request('Order/my')).status===401)
  const refresh=await request('Auth/refresh',{},{Cookie:cookie.split(';')[0]})
  const next=(await refresh.json()).data?.accessToken
  check('refresh',refresh.status===200&&!!next&&(await auth(next)).status===200&&
    refresh.headers.get('set-cookie')?.split(';')[0]!==cookie.split(';')[0])
} catch {
  check('scenario',false)
} finally {
  if(id&&/^[a-f0-9-]{36}$/.test(id)){
    const remaining=sql(`DELETE FROM "User" WHERE "UserId"='${id}' AND lower("Email")=lower('${email}');
      SELECT count(*) FROM "User" WHERE "UserId"='${id}';`)
    check('cleanup',remaining==='0')
  }
}
