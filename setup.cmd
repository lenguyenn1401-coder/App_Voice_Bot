@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Can cai Node.js 22 tro len tu https://nodejs.org
  pause
  exit /b 1
)
call npm install
if errorlevel 1 exit /b 1
if not exist .env copy .env.example .env >nul
echo Da cai xong. Mo .env de dien GEMINI_API_KEY (neu co), sau do chay start.cmd.
pause
