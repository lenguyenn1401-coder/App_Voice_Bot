@echo off
cd /d "%~dp0"
if not exist node_modules (
  echo Chay setup.cmd truoc.
  pause
  exit /b 1
)
echo Mo trinh duyet tai http://localhost:3000
call npm run dev
pause
