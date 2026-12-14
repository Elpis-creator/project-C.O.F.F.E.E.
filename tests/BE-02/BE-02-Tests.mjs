// Run from the repository root with Node.js 22+ and authorized Docker access.
import {spawnSync} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {mkdirSync,writeFileSync} from 'node:fs'
import {isolated} from '../BE-04/stack.mjs'

if (!isolated) await import('../BE-03/local-target.mjs')

const prefix = 'BE02' + randomUUID().replaceAll('-', '')
const results = [], accounts = []
function sql(input) {
  if (isolated) return isolated.sql(input)
  const cmd = ['compose','--env-file','.env.local','-p','coffee-v2','exec','-T','base',
    'sh','-c','psql -X -qAt -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"']
  const r = spawnSync('docker',cmd,{input,encoding:'utf8',windowsHide:true})
  if (r.status !== 0) throw Error('SQL failed ' + (r.stderr?.match(/ERROR: [^:\n]+/)?.[0]?.split('"')[0] ?? ''))
  return r.stdout.trim()
}
function uuid(id) {
  if(!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)) throw Error('invalid id')
  return "'"+id+"'"
}
async function http(method,path,key,body) {
  const r = await fetch((isolated?.api ?? 'http://127.0.0.1:8081/api/')+path,{
    method, redirect:'error', signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},
    body:JSON.stringify(body)
  })
  const json = await r.json().catch(()=>({}))
  return {code:r.status,data:json.data}
}
async function register(tag) {
  const email = prefix+tag+'@example.invalid'
  const password = randomUUID()+'Aa9!'
  const r = await http('POST','Auth/register',null,{email,password,name:'BE02',lastName:tag})
  if(r.code!==200 || !r.data?.accessToken) throw Error('registration '+r.code)
  const id = uuid(sql(`SELECT "UserId" FROM "User" WHERE lower("Email")=lower('${email}');`))
  accounts.push({email,id})
  if(tag==='Admin'){
    const changed=sql(`UPDATE "User" SET "Role"=1 WHERE "UserId"=${id}
      AND lower("Email")=lower('${email}') AND "Role"=0 RETURNING "Role";`)
    if(changed!=='1') throw Error('temporary role failed')
    const login=await http('POST','Auth/login',null,{email,password})
    if(!login.data?.accessToken) throw Error('admin login '+login.code)
    return login.data.accessToken
  }
  return r.data.accessToken
}
function test(group,name,expected,actual,reason='') {
  const status=reason?'SKIP':expected===actual?'PASS':'FAIL'
  results.push([group, name,expected,actual,status,reason || (status==='FAIL'?'Розбіжність з очікуванням':'—')])
  if(status==='FAIL') console.log(group,name,expected,actual)
}
function save() {
  const output = new URL(isolated ? '../../report-evidence/BE-04/api/' : '../../report-evidence/BE-02/',import.meta.url)
  mkdirSync(output,{recursive:true})
  for(const [file,groups] of [['08-http-test-results','COX'],['09-database-constraints','D'],['10-security-regression','S']]){
    const rows = results.filter(r=>groups.includes(r[0]))
    const counts = {}
    const lines = rows.map(([g,...fields])=>{
      counts[g]=(counts[g]||0)+1
      return '| '+g+counts[g]+' | '+fields.join(' | ')+' |'
    })
    writeFileSync(new URL(file+'.md',output),
      '# BE-02 · '+file+' · '+new Date().toISOString()+'\n\n'+
      'C — кошик, O — замовлення, X — паралельні запити, D — PostgreSQL, S — доступ. HTTP-коди звірено з відповідями API. Стан перевірено повторним GET або SQL.\n\n'+
      '| ID | Перевірка | Очікування | Факт | Статус | Причина |\n| --- | --- | --- | --- | --- | --- |\n'+lines.join('\n')+'\n')
    for(const g of groups) console.log(g,...['PASS','FAIL','SKIP'].map(s=>rows.filter(r=>r[0]===g&&r[4]===s).length))
  }
}
async function run(){
  const product=(await http('GET','Product')).data?.find(p=>p.isAvailable)
  if(!product) throw Error('no product')
  const productId=product.id, pid=uuid(productId)
  const a=await register('Owner'), b=await register('Other')
  const uid=accounts[0].id
  const item=quantity=>({productId,quantity,specialRequests:null})
  const add=q=>http('POST','Cart/items',a,item(q))
  const put=q=>http('PUT','Cart/items/'+productId,a,{quantity:q,specialRequests:null})
  const cart=async()=>{
    const r=await http('GET','Cart',a)
    if(r.code!==200 || !r.data?.items) throw Error('cart read '+r.code)
    return r.data
  }
  const qty=c=>c.items.length===0?'empty':c.items.length===1&&c.items[0].productId===productId?c.items[0].quantity:'unexpected'
  const cartWhere=`"CartId" IN (SELECT "CartId" FROM "Cart" WHERE "UserId"=${uid}) AND "ProductId"=${pid}`
  async function race(values,codes,q) {
    const responses=await Promise.all(values.map(add))
    const db=sql('SELECT "Quantity" FROM "CartItem" WHERE '+cartWhere)
    test('X','POST '+values.join(' + '),codes+' GET/SQL '+q+'/'+q,
      responses.map(r=>r.code).sort().join(',')+' GET/SQL '+qty(await cart())+'/'+db)
  }
  await race([20,30],'200,200',50)
  await race([30,30],'200,400',80)
  async function change(fn,q,expected) {
    const before=await cart()
    const result=await fn(q), after=await cart()
    const ok=expected!==undefined
    const state=JSON.stringify(before)===JSON.stringify(after)?'без змін':'зміни'
    test('C',(fn===add?'POST ':'PUT ')+(q===undefined?'без quantity':JSON.stringify(q))+' (було '+qty(before)+')',
      ok?'200 GET '+expected:'400 без змін',result.code+' '+(ok?'GET '+qty(after):state))
  }
  await change(add,30)
  await change(put,0,'empty')
  await change(add,1,1)
  await change(add,99,100)
  await change(put,0,'empty')
  await change(add,100,100)
  await change(add,1)
  await change(put,99,99)
  await change(add,1,100)
  const bad=[-1,101,undefined,null,'1',true,1.5,2147483647,2147483648]
  for(const q of [0,...bad]) await change(add,q)
  await change(put,1,1)
  await change(put,100,100)
  for(const q of bad) await change(put,q)

  const order=items=>({items,expectedPickupTime:new Date(Date.now()+3600000).toISOString()})
  const create=q=>http('POST','Order',a,order([item(q)]))
  const first=await create(1)
  const id=first.data?.id
  if(!id) throw Error('create '+first.code)
  const path='Order/'+id
  const read=async()=>{
    const r=await http('GET',path,a)
    if(r.code!==200||!r.data) throw Error('order read '+r.code)
    return r.data
  }
  const summary=o=>qty(o)+' / '+o.totalAmount
  for(const [q,r] of [[1,first],[100,await create(100)]]) {
    const persisted=await http('GET','Order/'+r.data?.id,a)
    test('O','POST '+q+' / сума','201 '+q+' / '+Number((product.price*q).toFixed(2)),
      r.code+' '+(persisted.data?summary(persisted.data):'GET '+persisted.code))
  }
  const updated=await http('PUT',path,a,order([item(2)]))
  test('O','PUT 2 / сума','200 2 / '+Number((product.price*2).toFixed(2)),updated.code+' '+summary(await read()))
  const snapshot=async()=>{
    const r=await http('GET','Order/my',a)
    if(!Array.isArray(r.data)||r.data.length<2) throw Error('orders read '+r.code)
    return JSON.stringify(r.data.sort((x,y)=>x.id.localeCompare(y.id)))
  }
  for(const items of [...[0,...bad].map(q=>[item(q)]),[],null,undefined,[null],[item(1),item(1)]]) {
    for(const method of ['POST','PUT']){
      const before=await snapshot()
      const r=await http(method,method==='POST'?'Order':path,a,order(items))
      const label=items===undefined?'без items':JSON.stringify(items,(k,v)=>['productId','specialRequests'].includes(k)?undefined:v)
      test('O',method+' '+label,'400 без змін',r.code+' '+(before===await snapshot()?'без змін':'зміни'))
    }
  }

  const baseline=JSON.stringify(await read())
  for(const [method,url,user,expected,label] of [
    ['GET',path,a,200,'Власник'],['GET',path,b,403,'Інший користувач'],
    ['GET',path,null,401,'Анонім'],['GET','Order',b,403,'Усі замовлення'],
    ['PUT',path,b,403,'Чуже замовлення'],['PUT',path+'/status?orderStatus=Confirmed',b,403,'Зміна статусу'],
    ['DELETE',path,b,403,'Чуже замовлення'],['GET',path,a,200,'Збереження після відмови']
  ]){
    const r=await http(method,url,user,method==='PUT'?order([item(8)]):undefined)
    test('S',method+' '+label,expected+' без змін',r.code+' '+(baseline===JSON.stringify(await read())?'без змін':'зміни'))
  }
  // Use only with separate owner approval for this run.
  if(isolated || process.argv.includes('--temporary-admin')){
    const admin=await register('Admin')
    const single=await http('GET',path,admin)
    test('S','Admin GET замовлення','200 ID збігається',
      single.code+(single.data?.id===id?' ID збігається':' немає ID'))
    const list=await http('GET','Order',admin)
    test('S','Admin GET список','200 замовлення у списку',
      list.code+(list.data?.some(o=>o.id===id)?' замовлення у списку':' немає замовлення'))
  } else {
    for(const label of ['GET замовлення','GET список']) test('S','Admin '+label,200,'—','Немає погодженого облікового запису')
  }
  for(const [table,where] of [['CartItem',cartWhere],['OrderProduct','"OrderId"='+uuid(id)+' AND "ProductId"='+pid]]) {
    for(const n of [-1,0,101]){
      const constraint='CK_'+table+'_Quantity'
      const output=sql(`BEGIN;
        DO $$ DECLARE ck text;
        BEGIN
          UPDATE "${table}" SET "Quantity"=${n} WHERE ${where};
        EXCEPTION WHEN check_violation THEN
          GET STACKED DIAGNOSTICS ck = CONSTRAINT_NAME;
          PERFORM set_config('be02.constraint',ck,true);
        END $$;
        SELECT current_setting('be02.constraint',true);
        ROLLBACK;
        SELECT "Quantity" FROM "${table}" WHERE ${where};`)
      test('D',table+' '+n+' ROLLBACK',constraint+' '+(table==='CartItem'?100:2),output.replace(/\s+/g,' '))
    }
  }
  await change(put,0,'empty')
  for(const endpoint of ['Cart/items/'+productId,'Cart']){
    const added=await add(2)
    const removed=await http('DELETE',endpoint,a)
    test('C',endpoint==='Cart'?'Очистити кошик':'Видалити позицію','200 200 empty',
      added.code+' '+removed.code+' '+qty(await cart()))
  }
}
function cleanup(){
  for(const {email,id} of accounts.reverse()){
    const filter=`"UserId"=${id} AND lower("Email")=lower('${email}')`
    const owned=`"UserId" IN (SELECT "UserId" FROM "User" WHERE ${filter})`
    const left=sql(`BEGIN;
      DELETE FROM "Order" WHERE ${owned};
      DELETE FROM "Cart" WHERE ${owned};
      DELETE FROM "User" WHERE ${filter};
      COMMIT;
      SELECT count(*) FROM "User" WHERE "UserId"=${id};`)
    if(left!=='0') throw Error('cleanup incomplete')
  }
  console.log('cleaned',accounts.length)
}
try {
  await run()
  if (isolated && (results.length !== 84 || results.some(r => r[4] !== 'PASS'))) process.exitCode=1
  if(results.some(r=>r[4]==='FAIL')) process.exitCode=1
} catch(e) {
  console.error('Stopped',e instanceof Error && !e.message.includes('SQL') ? e.name : 'SQL error')
  process.exitCode=1
} finally {
  try { cleanup() } catch { console.error('cleanup failed',prefix);process.exitCode=1 }
  save()
}
