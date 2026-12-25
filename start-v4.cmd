@echo off
setlocal
cd /d "%~dp0"
set "AIRTS_MODE="
if /I "%~1"=="lan" set "AIRTS_MODE=--lan"
powershell.exe -NoProfile -Command "$node=(Get-Command node.exe -ErrorAction SilentlyContinue).Source; if(!$node){$node=Get-AppxPackage -Name 'OpenAI.CodexPrimaryRuntime*' | ForEach-Object {Join-Path $_.InstallLocation 'dependencies\node\bin\node.exe'} | Where-Object {Test-Path -LiteralPath $_} | Select-Object -First 1}; if(!$node){Write-Error 'Install Node.js 22.12 or later';exit 1}; if(!(Test-Path 'node_modules\ws\package.json')){Write-Error 'Run npm ci in this folder first';exit 1}; & $node server.js $env:AIRTS_MODE; exit $LASTEXITCODE"
if errorlevel 1 pause
