import './local-target.mjs'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
const names=['08-http-test-results.md','09-database-constraints.md','10-security-regression.md']
const dir='report-evidence/BE-02/'
const out='report-evidence/BE-03/'
mkdirSync(dir,{recursive:true})
mkdirSync(out,{recursive:true})
const saved=names.map(n=>existsSync(dir+n)?readFileSync(dir+n):null)
try {
  const args=process.argv.includes('--temporary-admin')?['--temporary-admin']:[]
  const run=spawnSync(process.execPath,['tests/BE-02/BE-02-Tests.mjs',...args],{stdio:'inherit'})
  process.exitCode=run.status??1
  for(const [i,n] of names.entries()){
    const current=readFileSync(dir+n)
    if(saved[i]?.equals(current))throw Error('Missing new test results')
    writeFileSync(out+'regression-'+n,current)
  }
} finally {
  names.forEach((n,i)=>{if(saved[i])writeFileSync(dir+n,saved[i])})
}
