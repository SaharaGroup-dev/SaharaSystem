param([ValidateRange(1,65535)][int]$Port=5173)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
. (Join-Path $PSScriptRoot 'use-local-toolchain.ps1')
if (!(Test-Path 'apps/web/node_modules/vite')) {
    pnpm.cmd install --frozen-lockfile
    if ($LASTEXITCODE) { throw 'Pemasangan dependensi gagal.' }
}
$env:WEB_PORT = "$Port"
pnpm.cmd --filter @ara/web dev
exit $LASTEXITCODE
