@echo off
setlocal
cd /d "%~dp0"
node -e "fetch('http://127.0.0.1:5178/',{signal:AbortSignal.timeout(2500)}).then(r=>r.text()).then(s=>process.exit(s.includes('Sprachwerk')?0:1)).catch(()=>process.exit(1))"
if not errorlevel 1 (
  start "" "http://127.0.0.1:5178/#tutor"
  exit /b
)
if not exist "node_modules\.bin\vite.cmd" (
  call npm.cmd ci
  if errorlevel 1 goto failed
)
call npm.cmd run dev -- --open /#tutor
if errorlevel 1 goto failed
exit /b
:failed
echo Could not start. If Sprachwerk is already running, open http://127.0.0.1:5178/#tutor
pause
