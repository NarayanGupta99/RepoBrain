# DevPilot backend launcher (Windows PowerShell).
#
# Loads credentials from .env.local (gitignored) into the process environment,
# then starts Spring Boot via the Maven wrapper.
#
# Usage:
#   .\run-backend.ps1            # start with .env.local values
#   .\run-backend.ps1 -SkipEnv   # start without loading .env.local
#
# Password/secret values are read from .env.local only; they are never printed.

param(
    [switch]$SkipEnv,
    [switch]$NoBuild
)

$ErrorActionPreference = 'Stop'
Set-Location -Path $PSScriptRoot

# ---- Load .env.local into the process environment ----
if (-not $SkipEnv) {
    $envFile = Join-Path $PSScriptRoot '.env.local'
    if (Test-Path $envFile) {
        Get-Content $envFile | ForEach-Object {
            $line = $_.Trim()
            if ($line -and -not $line.StartsWith('#')) {
                $idx = $line.IndexOf('=')
                if ($idx -gt 0) {
                    $name = $line.Substring(0, $idx).Trim()
                    $value = $line.Substring($idx + 1).Trim()
                    if ($value.Length -ge 2 -and $value[0] -eq '"' -and $value[-1] -eq '"') {
                        $value = $value.Substring(1, $value.Length - 2)
                    }
                    [Environment]::SetEnvironmentVariable($name, $value, 'Process')
                }
            }
        }
        Write-Host 'Loaded .env.local' -ForegroundColor Green
    } else {
        Write-Host 'WARNING: .env.local not found. Copy .env.example -> .env.local and fill in credentials.' -ForegroundColor Yellow
    }
}

# ---- Warn about missing credentials ----
if (-not $env:GEMINI_API_KEY) {
    Write-Host 'WARNING: GEMINI_API_KEY is not set (required for embeddings/chat).' -ForegroundColor Yellow
}

# ---- Launch Spring Boot ----
$mvnw = Join-Path $PSScriptRoot 'mvnw.cmd'
if (-not (Test-Path $mvnw)) {
    throw 'mvnw.cmd not found — run this script from the backend/ folder.'
}

if ($NoBuild) {
    & $mvnw spring-boot:run
} else {
    & $mvnw -DskipTests spring-boot:run
}

exit $LASTEXITCODE
