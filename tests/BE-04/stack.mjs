import {spawnSync} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {readdirSync} from 'node:fs'
import {setTimeout as delay} from 'node:timers/promises'

// This binding can only be set by the owner of the newly created stack.
export let isolated

export async function withStack(run) {
  const nonce = randomBytes(16).toString('hex')
  const database = 'be04_' + nonce
  const project = 'be04-' + nonce
  const env = {
    ProgramFiles: process.env.ProgramFiles, ProgramData: process.env.ProgramData,
    SystemDrive: process.env.SystemDrive, PATHEXT: process.env.PATHEXT,
    PATH: process.env.PATH, HOME: process.env.HOME, SystemRoot: process.env.SystemRoot,
    USERPROFILE: process.env.USERPROFILE, APPDATA: process.env.APPDATA,
    LOCALAPPDATA: process.env.LOCALAPPDATA, TEMP: process.env.TEMP,
    COMPOSE_DISABLE_ENV_FILE: '1', BE04_DB: database,
    BE04_PASSWORD: randomBytes(24).toString('hex'), BE04_KEY: randomBytes(48).toString('hex')
  }
  function docker(args, input, timeout = 30000) {
    const r = spawnSync('docker', args, {env, input, timeout, encoding:'utf8', windowsHide:true})
    if (r.status !== 0) {
      // Do not echo Docker diagnostics, which may contain expanded configuration.
      throw Error('Docker failed: ' + (args[0] === 'compose' ? args[7] : args[0]) + ' ' + (r.error?.code ?? r.status))
    }
    return r.stdout.trim()
  }
  const compose = (args, input, timeout) => docker(['compose','--env-file','tests/BE-04/empty.env.example',
    '-p',project,'-f','tests/BE-04/compose.yml', ...args], input, timeout)
  const sql = input => compose(['exec','-T','base','sh','-c',
    'psql -X -qAt -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"'], input)
  const containers = () => docker(['ps','-aq','--filter','label=com.docker.compose.project='+project])
  const networks = () => docker(['network','ls','-q','--filter','label=com.docker.compose.project='+project])
  const endpoint = docker(['context','inspect','--format','{{.Endpoints.docker.Host}}'])
  if (!/^(unix|npipe):\/\//.test(endpoint) || containers() || networks()) throw Error('Unsafe Docker target')
  compose(['config','--quiet'])
  try {
    console.log('Starting isolated services')
    compose(['up','--build','--wait','--wait-timeout','90'], undefined, 600000)
    const address = compose(['port','backend','8080'])
    if (!/^127\.0\.0\.1:[1-9]\d{4}$/.test(address) ||
        sql('SELECT current_database(),current_user;') !== database+'|'+database ||
        compose(['exec','-T','redis','redis-cli','ping']) !== 'PONG') throw Error('Unexpected service identity')
    const api = 'http://' + address + '/api/'
    const deadline = Date.now()+60000
    while (true) {
      const response = await fetch(api+'Product',{redirect:'error',signal:AbortSignal.timeout(2500)}).catch(()=>null)
      if (response?.ok) break
      if (Date.now()>deadline) throw Error('API did not become ready')
      await delay(500)
    }
    const migrations = readdirSync('Backend/Migrations').filter(f=>/^\d+_\w+\.cs$/.test(f))
      .map(f=>f.slice(0,-3)).sort()
    if (!migrations.length || sql('SELECT "MigrationId" FROM "__EFMigrationsHistory" ORDER BY 1;') !== migrations.join('\n'))
      throw Error('Migration mismatch')
    const counts = 'SELECT (SELECT count(*) FROM "User"),(SELECT count(*) FROM "Cart"),(SELECT count(*) FROM "Order");'
    if (sql(counts)!=='0|0|0' || sql('SELECT count(*) FROM "Product";')!=='0') throw Error('Expected fresh database')
    sql(`WITH category AS (
      INSERT INTO "Category" ("CategoryId","Name","IsActive") VALUES (gen_random_uuid(),'Test',true)
      RETURNING "CategoryId")
      INSERT INTO "Product" ("ProductId","CategoryId","Name","Description","Price","IsAvailable","ImageUrl")
      SELECT gen_random_uuid(),"CategoryId",'Test','Test',10,true,'test.png' FROM category;`)
    console.log('API, PostgreSQL, Redis ready. Applied migrations:', migrations.length)
    isolated = Object.freeze({api,sql,compose})
    await run()
    if (sql(counts)!=='0|0|0') throw Error('Test data remains')
    console.log('No users, carts or orders remain')
  } finally {
    isolated = undefined
    compose(['down','--rmi','local','--timeout','10'], undefined, 90000)
    if (containers() || networks()) throw Error('Incomplete cleanup')
    console.log('Isolated containers and network removed')
  }
}
