$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot\..

Write-Host "Installing Node workspaces..."
npm install

Write-Host "Python venv (optional)..."
python -m venv ml-service\.venv
& ml-service\.venv\Scripts\pip install -r ml-service\requirements.txt

Write-Host "Copy .env.example to .env if missing"
if (-not (Test-Path .env)) { Copy-Item .env.example .env }

Write-Host "Done. Start MongoDB, then: npm run dev:ml, npm run dev -w backend, npm run dev -w frontend"
