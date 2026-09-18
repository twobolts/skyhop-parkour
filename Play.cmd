@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Install Node.js from https://nodejs.org/ and open Play.cmd again.
  pause
  exit /b 1
)
powershell -NoProfile -Command "$gameFolder = (Get-Location).Path; $ready = $false; try { $reply = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:4173/' -TimeoutSec 2; $ready = $reply.Content.Contains('Skyhop') } catch {}; if (-not $ready) { Start-Process -FilePath 'node.exe' -ArgumentList 'server.mjs' -WorkingDirectory $gameFolder -WindowStyle Hidden }; for ($attempt=0; $attempt -lt 20; $attempt++) { try { $reply = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:4173/' -TimeoutSec 1; if ($reply.Content.Contains('Skyhop')) { Start-Process 'http://127.0.0.1:4173/'; exit 0 } } catch {}; Start-Sleep -Milliseconds 250 }; Write-Host 'Cannot start Skyhop. Port 4173 may be in use.'; exit 1"
if errorlevel 1 pause
