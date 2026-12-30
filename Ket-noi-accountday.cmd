@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -File "%~dp0accountday-tunnel.ps1" -Setup
if errorlevel 1 echo Chua xac nhan duoc ket noi.
pause
