$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

$projectRoot = Split-Path -Parent $PSScriptRoot

Write-Host "Running backend tests..."
Push-Location (Join-Path $projectRoot "backend")
try {
    & ".\.venv\Scripts\python.exe" -m pytest -q
    & ".\.venv\Scripts\python.exe" -m compileall -q app tests
}
finally {
    Pop-Location
}

Write-Host "Running frontend checks..."
Push-Location (Join-Path $projectRoot "frontend")
try {
    npm run lint
    npm run typecheck
    npm run build
}
finally {
    Pop-Location
}

Write-Host "All checks passed."
