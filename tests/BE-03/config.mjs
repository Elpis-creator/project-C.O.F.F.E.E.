import {spawnSync} from 'node:child_process'
import {existsSync,readFileSync} from 'node:fs'
const git=(...args)=>spawnSync('git',args,{encoding:'utf8',windowsHide:true})
const check=(name,ok)=>{
  console.log(name,ok?'PASS':'FAIL')
  if(!ok)process.exitCode=1
}
const files=git('ls-files','-co','--exclude-standard','-z')
if(files.status!==0)throw Error('git ls-files failed')
const paths=files.stdout.split('\0').filter(Boolean)
const ignored=file=>git('check-ignore','--no-index','-q',file).status===0
const publicOnly=process.argv.includes('--public-only')
check('env excluded',!paths.includes('.env')&&ignored('.env'))
if(!publicOnly)check('local configuration present',existsSync('.env.local'))
check('local ignored',!paths.includes('.env.local')&&ignored('.env.local'))
check('example visible',paths.includes('.env.example')&&!ignored('.env.example'))
const sample=readFileSync('.env.example','utf8')
const compose=readFileSync('docker-compose.yml','utf8')
const keys=[...compose.matchAll(/\$\{(\w+)/g)].map(m=>m[1])
check('all compose inputs',keys.length>0&&keys.every(k=>sample.includes(k+'=')))
check('example placeholders',/^JWT_SIGNING_KEY=REPLACE_ME_RANDOM_SIGNING_KEY\r?$/m.test(sample)&&
  /^POSTGRES_PASSWORD=REPLACE_ME_DATABASE_PASSWORD\r?$/m.test(sample))
check('loopback bindings',(compose.match(/"127\.0\.0\.1:/g)||[]).length===4)
check('local variants and keys',['project.env','.env.test','Backend/secrets.local.json','private.pem','cert.pfx'].every(ignored))
if(!publicOnly){
  const trackedConfigs=paths.filter(p=>/appsettings.*json$|ApplicationDbContextFactory.cs$|docker-compose.yml$|\.env\.example$/.test(p))
  const known=Object.fromEntries(readFileSync('.env.local','utf8').split(/\r?\n/)
    .filter(line=>/^(POSTGRES_PASSWORD|JWT_SIGNING_KEY)=/.test(line))
    .map(line=>[line.split('=')[0],line.slice(line.indexOf('=')+1).trim().replace(/^['"]|['"]$/g,'')]))
  check('no embedded credentials',!!known.JWT_SIGNING_KEY&&!!known.POSTGRES_PASSWORD&&trackedConfigs.every(file=>{
    const data=readFileSync(file,'utf8')
    return !/;\s*(password|pwd)\s*=|"SigningKey"\s*:\s*"[^"]+"/i.test(data)&&
      !data.includes(known.JWT_SIGNING_KEY)&&!data.split(/\r?\n/).some(line=>
        /POSTGRES_PASSWORD\s*[:=]/.test(line)&&line.includes(known.POSTGRES_PASSWORD))
  }))
}
check('no local env in build contexts',['Backend','Frontend'].every(folder=>
  readFileSync(folder+'/.dockerignore','utf8').includes('**/.env')))
