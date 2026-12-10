# ============================================================================
# Script para instalar dependências e iniciar o Frontend React + Vite
# ============================================================================

param(
    [switch]$BuildOnly,
    [switch]$InstallOnly
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$FrontendDir = Join-Path $ProjectRoot "frontend"

Push-Location $FrontendDir
try {
    if (-not (Test-Path (Join-Path $FrontendDir "node_modules"))) {
        Write-Host "Instalando dependências do frontend (npm install) ..." -ForegroundColor Cyan
        & npm.cmd install
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    }

    if ($InstallOnly) {
        & npm.cmd install
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
        return
    }

    if ($BuildOnly) {
        & npm.cmd run build
    } else {
        Write-Host "Iniciando Frontend em http://localhost:5173 ..." -ForegroundColor Green
        & npm.cmd run dev
    }
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} finally {
    Pop-Location
}
