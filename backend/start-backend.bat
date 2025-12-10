@echo off
REM change to script directory
cd /d "%~dp0"

REM optional: ensure dependencies
if not exist node_modules (
  echo Installing dependencies...
  npm install
)

echo Starting backend...
node server.js
