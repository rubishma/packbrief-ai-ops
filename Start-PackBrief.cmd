@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
echo PackBrief local service - keep this window open while using the app.
echo Use the printed URL in your browser. Press Ctrl+C to stop.
powershell.exe -NoLogo -NoProfile -Command "$ErrorActionPreference='Stop'; $node=(Get-Command node.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1).Source; if(-not $node){$node=Get-AppxPackage -Name 'OpenAI.CodexPrimaryRuntime*' | Sort-Object Version -Descending | ForEach-Object {Join-Path $_.InstallLocation 'dependencies\node\bin\node.exe'} | Where-Object {Test-Path -LiteralPath $_} | Select-Object -First 1}; if(-not $node){throw 'Node 22.13+ or 24 LTS is required. For offline mode open docs/index.html.'}; & $node server/main.cjs; exit $LASTEXITCODE"
if errorlevel 1 pause
endlocal
