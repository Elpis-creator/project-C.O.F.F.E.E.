import {execFileSync} from 'node:child_process'

const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:64*1024*1024,stdio:['ignore','pipe','ignore']})
const patterns=[
  ['PostgreSQL',/(?:POSTGRES_PASSWORD\s*[:=]\s*|;(?:password|pwd)\s*=\s*)(?!\$\{|randomUUID|["']?\s*\$)[^\s;"'{}]{2,}/i],
  ['JWT signing key',/(?:JWT_SIGNING_KEY\s*=\s*|["']SigningKey["']\s*:\s*["'])(?!\$\{|<)[^\s"']{5,}/i],
  ['Private key',/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ['Access token',/\b(?:gh[pousr]_[\w]{25,}|github_pat_[\w]{30,}|AKIA[A-Z0-9]{16}|eyJ[\w-]{12,}\.[\w-]{10,}\.[\w-]{10,})/],
  ['Credential',/(?:password|api[_-]?key|client[_-]?secret|access[_-]?token)["']?\s*[:=]\s*["'][^"'$\s]{5,}["']/i]
]
const hits=new Map()
let sha,path
for(const line of git('log','--all','--no-renames','--format=commit:%H','--no-ext-diff','-p','-U0').split('\n')){
  if(line.startsWith('commit:'))sha=line.slice(7)
  if(line.startsWith('+++ b/'))path=line.slice(6)
  if(!path||!line.startsWith('+')||line.startsWith('+++'))continue
  for(const [type,rx] of patterns)if(rx.test(line) && !line.includes("${POSTGRES_PASSWORD"))hits.set([sha,path,type].join('|'),{sha,path,type})
}
for(const hit of hits.values())console.log(hit.type,hit.path,hit.sha)
console.log('Grouped findings',hits.size)
