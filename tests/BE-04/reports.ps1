param([Parameter(Mandatory)][string]$Directory)
$ErrorActionPreference = 'Stop'
$trx = @(Get-ChildItem -LiteralPath $Directory -File -Filter '*.trx')
$coverage = @(Get-ChildItem -LiteralPath $Directory -Directory | ForEach-Object {
    Get-ChildItem -LiteralPath $_.FullName -File -Filter 'coverage.cobertura.xml'
})
if ($trx.Count -ne 1 -or $coverage.Count -ne 1) { throw 'Missing or ambiguous test reports' }
$run = ([xml](Get-Content -LiteralPath $trx[0].FullName -Raw)).TestRun
$counts = $run.ResultSummary.Counters
if ([int]$counts.total -lt 34 -or $counts.passed -ne $counts.total -or
    $run.ResultSummary.outcome -ne 'Completed') { throw 'Incomplete or unsuccessful test run' }
$metrics = ([xml](Get-Content -LiteralPath $coverage[0].FullName -Raw)).coverage
foreach ($kind in 'lines','branches') {
    $hit = [int]$metrics."$kind-covered"
    $total = [int]$metrics."$kind-valid"
    if ($hit -le 0 -or $hit -gt $total) { throw 'Invalid coverage' }
    Write-Output "$kind $hit/$total"
}
Write-Output "Passed $($counts.passed)"
