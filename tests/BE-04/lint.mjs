import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {relative} from 'node:path'
import {fileURLToPath} from 'node:url'

const frontend = new URL('../../Frontend/',import.meta.url)
const {ESLint} = createRequire(new URL('package.json',frontend))('eslint')
const cwd = fileURLToPath(frontend)
const lint = new ESLint({cwd})
const results = await lint.lintFiles(['.'])
const diagnostics = results.flatMap(file => file.messages.map(m => [
  relative(cwd,file.filePath).replaceAll('\\','/'),m.line,m.column,m.severity,m.ruleId
].join(':'))).sort()
console.log((await lint.loadFormatter('stylish')).format(results))
const baseline = JSON.parse(readFileSync(new URL('lint-baseline.json',import.meta.url)))
for (const key of diagnostics) {
  const index = baseline.indexOf(key)
  if (index < 0) {
    console.error('New diagnostic:',key)
    process.exitCode = 1
  } else baseline.splice(index,1)
}
if (baseline.length) console.warn('Review stale baseline entries:',baseline.length)
