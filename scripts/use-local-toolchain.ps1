$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$nodeVersion = (Get-Content -LiteralPath (Join-Path $root '.node-version') -Raw).Trim()
$manifest = Get-Content -LiteralPath (Join-Path $root 'package.json') -Raw | ConvertFrom-Json
$pnpmVersion = $manifest.packageManager.Split('@')[1]
$architecture = [System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture.ToString().ToLowerInvariant()
if ($architecture -notin @('x64', 'arm64')) { throw 'Toolchain lokal mendukung Windows x64 dan arm64.' }
$toolchain = Join-Path $root '.ara-local/toolchain'
$nodeBin = Join-Path $toolchain "node_modules/node-win-$architecture/bin"
$pnpmBin = Join-Path $toolchain 'node_modules/.bin'
$node = Join-Path $nodeBin 'node.exe'
$pnpm = Join-Path $pnpmBin 'pnpm.cmd'

if (!(Test-Path -LiteralPath $node) -or !(Test-Path -LiteralPath $pnpm) -or
    (& $node --version) -ne "v$nodeVersion" -or (& $pnpm --version) -ne $pnpmVersion) {
    npm.cmd install --prefix $toolchain --cache (Join-Path $root '.ara-local/npm-cache') --save-exact --ignore-scripts --no-audit --no-fund "node-win-${architecture}@${nodeVersion}" "pnpm@${pnpmVersion}"
    if ($LASTEXITCODE -ne 0) { throw 'Pemasangan toolchain lokal gagal.' }
}

$env:Path = "$nodeBin;$pnpmBin;$env:Path"
node --version
pnpm.cmd --version
