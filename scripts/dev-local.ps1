param([ValidateRange(1,65535)][int]$Port=5173)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)

# Periksa lock Vite milik workspace ini. Biarkan Vite menangani lock usang.
$webPid = $null
$webRoot = (Resolve-Path 'apps/web').Path.Replace('\', '/')
$url = "http://127.0.0.1:$Port/"
foreach ($file in Get-ChildItem 'apps/web/node_modules/.vite/lock/*.json' -ErrorAction SilentlyContinue) {
    try {
        $lock = Get-Content -LiteralPath $file.FullName -Raw -Encoding UTF8 | ConvertFrom-Json
        if ($lock.command -ne 'dev' -or $lock.root -ne $webRoot -or
            $lock.mode -ne 'development' -or $lock.urls.local -notcontains $url) { continue }
        $server = Get-Process -Id $lock.pid
        if ($server.ProcessName -ne 'node') { continue }
        $page = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 3 -MaximumRedirection 0
        if ($page.StatusCode -eq 200 -and $page.Content.Contains('/@vite/client') -and
            $page.Content.Contains('<title>ARA Innovation</title>')) {
            $webPid = $server.Id
            break
        }
    } catch {
        continue
    }
}

# Web tanpa API tidak bisa dipakai masuk, jadi keduanya diperiksa.
$apiReady = $false
try {
    $apiReady = (Invoke-WebRequest -Uri "${url}api/v1/public/katalog" -UseBasicParsing -TimeoutSec 8).StatusCode -eq 200
} catch { }
if ($webPid -and $apiReady) {
    Write-Host "ARA Innovation sudah berjalan (PID $webPid). Buka $url"
    exit 0
}

. (Join-Path $PSScriptRoot 'use-local-toolchain.ps1')
if (!(Test-Path 'apps/web/node_modules/vite')) {
    pnpm.cmd install --frozen-lockfile
    if ($LASTEXITCODE) { throw 'Pemasangan dependensi gagal.' }
}
& (Join-Path $PSScriptRoot 'start-local-db.ps1')
node scripts/siapkan.mjs
if ($LASTEXITCODE) { throw 'Database lokal belum siap.' }
$env:WEB_PORT = "$Port"
if ($webPid) {
    Write-Host "Web sudah berjalan (PID $webPid). Menyalakan API untuk $url"
    pnpm.cmd --filter '@ara/api' dev
    exit $LASTEXITCODE
}
pnpm.cmd exec concurrently --kill-others --names api,web "pnpm --filter @ara/api dev" "pnpm --filter @ara/web dev"
exit $LASTEXITCODE
