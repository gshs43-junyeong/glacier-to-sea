@echo off
cd /d "%~dp0"
if not exist "site\index.html" (echo Extract the whole zip first, then run this file again. & pause & exit /b 1)
echo Close this window to stop.
powershell -NoProfile -ExecutionPolicy Bypass -File "server\serve.ps1" -Root "site"
if errorlevel 1 (echo Could not start. Use the single-file version: glacier-to-sea.html & pause)
