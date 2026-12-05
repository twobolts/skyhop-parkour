@echo off
setlocal
cd /d "%~dp0"
title Skyhop - Local network
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Install Node.js from https://nodejs.org/ and open Play-LAN.cmd again.
  pause
  exit /b 1
)
node server.mjs --lan
if errorlevel 1 pause
