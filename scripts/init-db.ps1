param(
    [switch]$SkipSeed
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$EnvFile = Join-Path $ProjectRoot ".env"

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
$DbHost = "localhost"
$DbPort = "3306"

$DbUrl = if ($env:DB_URL) { $env:DB_URL } elseif ($envVars["DB_URL"]) { $envVars["DB_URL"] } else { "" }
if ($DbUrl -match "jdbc:mysql://([^:/]+)(?::(\d+))?/") {
    $DbHost = $Matches[1]
    if ($Matches[2]) { $DbPort = $Matches[2] }
}

$MysqlExe = $null
$cmd = Get-Command "mysql" -ErrorAction SilentlyContinue
if ($cmd) {
    $MysqlExe = $cmd.Source
} else {
    $candidates = @(
        "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe",
        "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe",
        "C:\xampp\mysql\bin\mysql.exe"
    )
    foreach ($c in $candidates) {
        if (Test-Path $c) { $MysqlExe = $c; break }
    }
}

if (-not $MysqlExe) {
    Write-Error "mysql.exe não encontrado. Verifique a instalação do MySQL Server."
    exit 1
}

if (-not $DbPass -or $DbPass -eq "troque-a-senha") {
    $sec = Read-Host "Digite a senha do usuário MySQL '$DbUser' (digitação oculta)" -AsSecureString
    $DbPass = [Net.NetworkCredential]::new("", $sec).Password
}

$scripts = @(
    "01_schema.sql",
    "02_triggers.sql",
    "03_procedures.sql",
    "04_views_relatorios.sql"
)
if (-not $SkipSeed) {
    $scripts += "05_seed.sql"
}

try {
    $env:MYSQL_PWD = $DbPass
    foreach ($scriptName in $scripts) {
        $scriptPath = Join-Path (Join-Path $ProjectRoot "database") $scriptName
        Write-Host "Executando $scriptName ..." -ForegroundColor Cyan

        # Envia bytes UTF-8 direto ao mysql.exe para preservar acentuação no PowerShell 5.1
        $sqlText = [System.IO.File]::ReadAllText($scriptPath, [System.Text.Encoding]::UTF8)
        $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
        $sqlBytes = $utf8NoBom.GetBytes($sqlText)

        $psi = New-Object System.Diagnostics.ProcessStartInfo
        $psi.FileName = $MysqlExe
        $psi.Arguments = "--host=$DbHost --port=$DbPort --user=$DbUser --default-character-set=utf8mb4"
        $psi.UseShellExecute = $false
        $psi.RedirectStandardInput = $true
        $psi.RedirectStandardOutput = $true
        $psi.RedirectStandardError = $true
        $psi.StandardOutputEncoding = $utf8NoBom
        $psi.StandardErrorEncoding = $utf8NoBom

        $proc = [System.Diagnostics.Process]::Start($psi)
        $proc.StandardInput.BaseStream.Write($sqlBytes, 0, $sqlBytes.Length)
        $proc.StandardInput.Close()

        $stdout = $proc.StandardOutput.ReadToEnd()
        $stderr = $proc.StandardError.ReadToEnd()
        $proc.WaitForExit()

        if ($stdout) { Write-Host $stdout }
        if ($proc.ExitCode -ne 0) {
            if ($stderr) { Write-Error $stderr }
            throw "Falha ao executar $scriptName (código $($proc.ExitCode))."
        }
    }
    Write-Host "Banco 'gerenciamento_equipamentos' pronto!" -ForegroundColor Green
} finally {
    Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue
}
