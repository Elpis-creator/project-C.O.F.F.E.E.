import {spawnSync} from 'node:child_process'

for (const project of ['Backend/project-coffee.csproj','tests/Backend.UnitTests/Backend.UnitTests.csproj']) {
  const result = spawnSync('dotnet', ['list',project,'package','--vulnerable','--include-transitive',
    '--no-restore','--format','json','--output-version','1'], {encoding:'utf8',timeout:120000})
  if (result.status !== 0) throw Error('NuGet audit failed: '+project)
  const report = JSON.parse(result.stdout)
  if (report.version !== 1 || report.projects?.length !== 1 || !report.sources?.length ||
      report.logs?.length || result.stderr.trim()) throw Error('Incomplete audit: '+project)
  const packages = (report.projects[0].frameworks ?? []).flatMap(f =>
    [...(f.topLevelPackages ?? []), ...(f.transitivePackages ?? [])])
  console.log(project, 'vulnerable packages:', packages.length)
  if (packages.length) process.exitCode = 1
}
