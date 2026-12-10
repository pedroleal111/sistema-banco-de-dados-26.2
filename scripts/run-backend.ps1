param(
    [switch]$CompileOnly,
    [switch]$TestOnly
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$BackendDir = Join-Path $ProjectRoot "backend"
$EnvFile = Join-Path $ProjectRoot ".env"

if (Test-Path $EnvFile) {
    Get-Content $EnvFile | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
            $parts = $line.Split("=", 2)
            [System.Environment]::SetEnvironmentVariable($parts[0].Trim(), $parts[1].Trim(), "Process")
        }
    }
}

$JdkPath = $null
if ($env:JAVA_HOME -and (Test-Path (Join-Path $env:JAVA_HOME "bin\javac.exe"))) {
    $JdkPath = $env:JAVA_HOME
} else {
    $jdkCandidates = @(
        "C:\Program Files\Java\jdk-21",
        "C:\Program Files\Eclipse Adoptium\jdk-21*",
        "C:\Program Files\Microsoft\jdk-21*"
    )
    foreach ($pattern in $jdkCandidates) {
        $found = Get-Item $pattern -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($found -and (Test-Path (Join-Path $found.FullName "bin\javac.exe"))) {
            $JdkPath = $found.FullName
            break
        }
    }
}

if (-not $JdkPath) {
    Write-Error "JDK 21 não encontrado. Instale o Java 21 ou defina JAVA_HOME."
    exit 1
}

$env:JAVA_HOME = $JdkPath
$env:PATH = "$(Join-Path $JdkPath 'bin');$env:PATH"

$MvnCmd = $null
$globalMvn = Get-Command "mvn" -ErrorAction SilentlyContinue
if ($globalMvn) {
    $MvnCmd = $globalMvn.Source
} else {
    $ToolsDir = Join-Path $ProjectRoot ".tools"
    $LocalMvn = Join-Path $ToolsDir "apache-maven-3.9.9\bin\mvn.cmd"
    if (-not (Test-Path $LocalMvn)) {
        Write-Host "Baixando Maven local em .tools/ ..." -ForegroundColor Cyan
        New-Item -ItemType Directory -Force -Path $ToolsDir | Out-Null
        $ZipPath = Join-Path $ToolsDir "maven.zip"
        Invoke-WebRequest -Uri "https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/3.9.9/apache-maven-3.9.9-bin.zip" -OutFile $ZipPath
        Expand-Archive -Path $ZipPath -DestinationPath $ToolsDir -Force
        Remove-Item $ZipPath -Force
    }
    $MvnCmd = $LocalMvn
}

Push-Location $BackendDir
try {
    if ($TestOnly) {
        & $MvnCmd -B test
    } elseif ($CompileOnly) {
        & $MvnCmd -B test-compile
    } else {
        Write-Host "Iniciando backend em http://localhost:8080 ..." -ForegroundColor Green
        & $MvnCmd spring-boot:run
    }
    if ($LASTEXITCODE -ne 0) {
        exit $LASTEXITCODE
    }
} finally {
    Pop-Location
}
