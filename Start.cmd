@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 20 or newer first. & pause & exit /b 1)
set "SITE_AUTH_SECRET="
set "FTC_PORT=3002"
set "FTC_HOST=127.0.0.1"
node server.mjs
pause
