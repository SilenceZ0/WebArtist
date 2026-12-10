@echo off
rem Abre el editor de publicaciones: arranca el servidor local (si no lo está) y abre el navegador.
cd /d "%~dp0"
powershell -NoProfile -Command "try { (Invoke-WebRequest -UseBasicParsing -TimeoutSec 1 http://localhost:8765/__publish) | Out-Null; exit 0 } catch { exit 1 }"
if errorlevel 1 (
  start "WebArtist - servidor local (cierra esta ventana para apagarlo)" python serve.py
  timeout /t 2 /nobreak >nul
)
start "" http://localhost:8765/admin.html
