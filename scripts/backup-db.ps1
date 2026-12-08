# ============================================================================
# Script de Backup Consistente do Banco MySQL (RNF 20 / Glossário: Backup)
# Gera dump completo (dados + triggers + procedures + views) em backups/
# ============================================================================

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$EnvFile = Join-Path $ProjectRoot ".env"
$BackupDir = Join-Path $ProjectRoot "backups"

if (-not (Test-Path $BackupDir)) {
    New-Item -ItemType Directory -Path $BackupDir | Out-Null
}

$envVars = @{}
if (Test-Path $EnvFile) {
    Get-Content $EnvFile | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
            $parts = $line.Split("=", 2)
            $envVars[$parts[0].Trim()] = $parts[1].Trim()
        }
    }
}

$DbUser = if ($env:DB_USERNAME) { $env:DB_USERNAME } elseif ($envVars["DB_USERNAME"]) { $envVars["DB_USERNAME"] } else { "root" }
$DbPass = if ($env:DB_PASSWORD) { $env:DB_PASSWORD } elseif ($envVars["DB_PASSWORD"]) { $envVars["DB_PASSWORD"] } else { $null }

$DumpExe = $null
$cmd = Get-Command "mysqldump" -ErrorAction SilentlyContinue
if ($cmd) {
    $DumpExe = $cmd.Source
} else {
    $candidates = @(
        "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqldump.exe",
        "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysqldump.exe",
        "C:\xampp\mysql\bin\mysqldump.exe"
    )
    foreach ($c in $candidates) {
        if (Test-Path $c) { $DumpExe = $c; break }
    }
}

if (-not $DumpExe) {
    Write-Error "mysqldump.exe não encontrado."
    exit 1
}

if (-not $DbPass -or $DbPass -eq "troque-a-senha") {
    $sec = Read-Host "Digite a senha do usuário MySQL '$DbUser' (digitação oculta)" -AsSecureString
    $DbPass = [Net.NetworkCredential]::new("", $sec).Password
}

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$outFile = Join-Path $BackupDir "dump_gerenciamento_equipamentos_$timestamp.sql"

try {
    $env:MYSQL_PWD = $DbPass
    & $DumpExe --user=$DbUser --default-character-set=utf8mb4 --single-transaction --routines --triggers --databases gerenciamento_equipamentos --result-file=$outFile
    if ($LASTEXITCODE -ne 0) {
        throw "Erro ao executar mysqldump (código $LASTEXITCODE)."
    }
    Write-Host "Backup gerado com sucesso em: $outFile" -ForegroundColor Green
} finally {
    Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue
}
