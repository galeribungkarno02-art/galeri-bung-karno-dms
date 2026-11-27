$ErrorActionPreference = "Stop"

# Konfigurasi Path & Timestamp
$ProjectRoot = "C:\Projects\galeri-bung-karno"
$Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$BackupDir = Join-Path $ProjectRoot "backups"
$TempDir = Join-Path $BackupDir "temp_$Timestamp"
$ZipPath = Join-Path $BackupDir "GBK_FullBackup_$Timestamp.zip"

# Baca konfigurasi database dari .env
$EnvVars = @{}
if (Test-Path "$ProjectRoot\.env") {
    Get-Content "$ProjectRoot\.env" | ForEach-Object {
        if ($_ -match "^\s*([^#][^=]+)=(.*)$") {
            $EnvVars[$matches[1].Trim()] = $matches[2].Trim()
        }
    }
}

$DbHost = if ($EnvVars["DB_HOST"]) { $EnvVars["DB_HOST"] } else { "127.0.0.1" }
$DbPort = if ($EnvVars["DB_PORT"]) { $EnvVars["DB_PORT"] } else { "3306" }
$DbName = if ($EnvVars["DB_NAME"]) { $EnvVars["DB_NAME"] } else { "db_galeri_bung_karno" }
$DbUser = if ($EnvVars["DB_USER"]) { $EnvVars["DB_USER"] } else { "root" }
$DbPass = $EnvVars["DB_PASS"]

# Cari lokasi mysqldump.exe secara otomatis (Laragon / XAMPP / MySQL Server / PATH)
$MysqldumpCandidates = @(
    (Get-Command mysqldump -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source),
    "C:\laragon\bin\mysql\mysql*\bin\mysqldump.exe",
    "C:\xampp\mysql\bin\mysqldump.exe",
    "C:\Program Files\MySQL\MySQL Server*\bin\mysqldump.exe"
)

$MysqldumpExe = $null
foreach ($Pattern in $MysqldumpCandidates) {
    if ($Pattern) {
        $Found = Resolve-Path $Pattern -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($Found) { $MysqldumpExe = $Found.Path; break }
    }
}

if (-not $MysqldumpExe) {
    throw "mysqldump.exe tidak ditemukan. Pastikan MySQL/Laragon/XAMPP terinstal atau tambahkan folder bin MySQL ke PATH Windows."
}

New-Item -ItemType Directory -Force -Path $TempDir | Out-Null
$SqlOutPath = Join-Path $TempDir "${DbName}_$Timestamp.sql"

Write-Host "[1/3] Mengekspor database MySQL '$DbName'..." -ForegroundColor Cyan
$DumpArgs = @("-h", $DbHost, "-P", $DbPort, "-u", $DbUser, "--single-transaction", "--routines", "--triggers", $DbName, "--result-file=$SqlOutPath")
if ($DbPass) {
    $env:MYSQL_PWD = $DbPass
}

& $MysqldumpExe @DumpArgs
$env:MYSQL_PWD = $null

if (-not (Test-Path $SqlOutPath) -or (Get-Item $SqlOutPath).Length -eq 0) {
    throw "Ekspor SQL gagal atau file SQL kosong."
}

Write-Host "[2/3] Menyalin folder penyimpanan privat (storage)..." -ForegroundColor Cyan
$StorageSrc = Join-Path $ProjectRoot "storage"
if (Test-Path $StorageSrc) {
    Copy-Item -Path $StorageSrc -Destination (Join-Path $TempDir "storage") -Recurse -Force
}

Write-Host "[3/3] Mengompresi hasil backup menjadi arsip ZIP..." -ForegroundColor Cyan
Compress-Archive -Path "$TempDir\*" -DestinationPath $ZipPath -CompressionLevel Optimal -Force

# Hapus folder sementara
Remove-Item -Path $TempDir -Recurse -Force

$SizeMB = [math]::Round((Get-Item $ZipPath).Length / 1MB, 2)
Write-Host "BACKUP SELESAI: $ZipPath ($SizeMB MB)" -ForegroundColor Green
