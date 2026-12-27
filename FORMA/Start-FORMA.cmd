@echo off
setlocal
cd /d "%~dp0"
where.exe npm.cmd >nul 2>&1
if errorlevel 1 (
  echo Please install Node.js 24, then reopen this launcher.
  pause
  exit /b 1
)
if not exist "node_modules\.bin\vite.cmd" (
  call npm.cmd ci --no-audit --no-fund
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
call npm.cmd run dev -- --host 127.0.0.1 --open
if errorlevel 1 pause
