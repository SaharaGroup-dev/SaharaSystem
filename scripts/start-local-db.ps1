$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$local = Join-Path $root '.ara-local'
$version = '11.4.10'
$port = 13306
$distribution = "mariadb-$version-winx64"
$binary = Join-Path $local "$distribution/bin"
$server = Join-Path $binary 'mariadbd.exe'
$data = Join-Path $local 'mariadb-data'
$temporary = Join-Path $local 'mariadb-tmp'
$admin = Join-Path $local 'mariadb-admin.cnf'
$provisioned = Join-Path $local 'mariadb-provisioned'
$environment = Join-Path $root '.env'

if ([System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture.ToString() -ne 'X64') {
    throw 'Paket MariaDB portabel ini memerlukan Windows x64.'
}
New-Item -ItemType Directory -Force $local, $temporary | Out-Null

function New-LocalPassword {
    $bytes = New-Object byte[] 24
    $random = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $random.GetBytes($bytes) } finally { $random.Dispose() }
    return [BitConverter]::ToString($bytes).Replace('-', '').ToLowerInvariant()
}

if (!(Test-Path -LiteralPath $server)) {
    $baseUrl = "https://archive.mariadb.org/mariadb-$version/winx64-packages"
    $zip = Join-Path $local "$distribution.zip"
    $sums = curl.exe -fsSL --max-time 30 "$baseUrl/sha256sums.txt"
    if ($LASTEXITCODE -ne 0) { throw 'Checksum MariaDB tidak tersedia.' }
    $expected = (($sums | Where-Object { $_ -like "*$distribution.zip" }) -split '\s+')[0]
    if (!(Test-Path -LiteralPath $zip) -or (Get-FileHash -LiteralPath $zip).Hash -ne $expected) {
        curl.exe -fsSL --max-time 480 --continue-at - "$baseUrl/$distribution.zip" -o $zip
        if ($LASTEXITCODE -ne 0) { throw 'Unduhan MariaDB gagal.' }
    }
    if ((Get-FileHash -LiteralPath $zip).Hash -ne $expected) { throw 'Checksum MariaDB tidak cocok.' }
    tar -xf $zip -C $local
    if ($LASTEXITCODE -ne 0) { throw 'Ekstraksi MariaDB gagal.' }
}

if (!(Test-Path -LiteralPath $data)) {
    $rootPassword = New-LocalPassword
    & (Join-Path $binary 'mariadb-install-db.exe') "--datadir=$data" "--password=$rootPassword" "--port=$port" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Inisialisasi MariaDB gagal.' }
    @('[client]', 'user=root', "password=$rootPassword", 'host=127.0.0.1', "port=$port") |
        Set-Content -LiteralPath $admin -Encoding ASCII
}

$listener = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
if ($listener) {
    foreach ($socket in $listener) {
        $process = Get-Process -Id $socket.OwningProcess -ErrorAction SilentlyContinue
        if ($process.Path -ne $server -or $socket.LocalAddress -ne '127.0.0.1') {
            throw "Port $port sudah dipakai proses lain."
        }
    }
} else {
    $arguments = "--no-defaults --datadir=`"$data`" --tmpdir=`"$temporary`" --port=$port --bind-address=127.0.0.1 --console"
    $database = Start-Process -FilePath $server -ArgumentList $arguments -WindowStyle Hidden -PassThru `
        -RedirectStandardOutput (Join-Path $local 'mariadb.log') -RedirectStandardError (Join-Path $local 'mariadb-error.log')
    for ($attempt = 1; $attempt -le 20; $attempt++) {
        if ($database.HasExited) { throw 'MariaDB berhenti. Periksa .ara-local/mariadb-error.log.' }
        $listener = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
        if ($listener.OwningProcess -eq $database.Id) { break }
        Start-Sleep -Milliseconds 500
    }
    if ($listener.OwningProcess -ne $database.Id) { throw 'MariaDB belum membuka port lokal.' }
}

if (!(Test-Path -LiteralPath $provisioned)) {
    if (!(Test-Path -LiteralPath $admin)) { throw 'Konfigurasi admin MariaDB lokal tidak ditemukan.' }
    $envLines = if (Test-Path -LiteralPath $environment) { @(Get-Content -LiteralPath $environment) } else { @() }
    if ($envLines -match '^\s*DATABASE_URL\s*=\s*\S') { throw 'DATABASE_URL sudah diisi. Pertahankan konfigurasi yang ada.' }
    $appPassword = New-LocalPassword
    $sql = @"
CREATE DATABASE IF NOT EXISTS ara_dev CHARACTER SET utf8mb4;
CREATE USER IF NOT EXISTS 'ara_app'@'127.0.0.1' IDENTIFIED BY '$appPassword';
ALTER USER 'ara_app'@'127.0.0.1' IDENTIFIED BY '$appPassword';
GRANT ALL PRIVILEGES ON ara_dev.* TO 'ara_app'@'127.0.0.1';
"@
    $sql | & (Join-Path $binary 'mariadb.exe') "--defaults-file=$admin"
    if ($LASTEXITCODE -ne 0) { throw 'Provisioning database development gagal.' }
    $updated = @($envLines | Where-Object { $_ -notmatch '^\s*DATABASE_URL\s*=' })
    $updated += "DATABASE_URL=mysql://ara_app:${appPassword}@127.0.0.1:$port/ara_dev"
    [System.IO.File]::WriteAllLines($environment, [string[]]$updated, [System.Text.UTF8Encoding]::new($false))
    New-Item -ItemType File -Path $provisioned | Out-Null
}

$envLines = @(Get-Content -LiteralPath $environment -ErrorAction SilentlyContinue)
$localUrl = $envLines | Where-Object { $_ -match "^DATABASE_URL=mysql://ara_app:[a-f0-9]+@127\.0\.0\.1:$port/ara_dev$" }
if ($localUrl -and !($envLines -match '^\s*SHADOW_DATABASE_URL\s*=\s*\S')) {
    @"
CREATE DATABASE IF NOT EXISTS ara_dev_shadow CHARACTER SET utf8mb4;
GRANT ALL PRIVILEGES ON ara_dev_shadow.* TO 'ara_app'@'127.0.0.1';
"@ | & (Join-Path $binary 'mariadb.exe') "--defaults-file=$admin"
    if ($LASTEXITCODE -ne 0) { throw 'Provisioning database shadow gagal.' }
    $updated = @($envLines | Where-Object { $_ -notmatch '^\s*SHADOW_DATABASE_URL\s*=' })
    $updated += 'SHADOW_' + $localUrl + '_shadow'
    [System.IO.File]::WriteAllLines($environment, [string[]]$updated, [System.Text.UTF8Encoding]::new($false))
}

# Database uji otomatis. Dibuat dan dihapus oleh pengujian, tidak pernah dipakai untuk bekerja.
$testing = Join-Path $local 'mariadb-uji'
if (!(Test-Path -LiteralPath $testing)) {
    @"
GRANT ALL PRIVILEGES ON ``ara\_uji\_%``.* TO 'ara_app'@'127.0.0.1';
"@ | & (Join-Path $binary 'mariadb.exe') "--defaults-file=$admin"
    if ($LASTEXITCODE -ne 0) { throw 'Provisioning database uji gagal.' }
    New-Item -ItemType File -Path $testing | Out-Null
}

Write-Output "MariaDB development tersedia di 127.0.0.1:$port."
