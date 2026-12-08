@echo off
cd /d "%~dp0"
echo Starting Santa Christmas Web Exhibition on http://127.0.0.1:5173/ ...
start "" /b cmd /c "timeout /t 2 /nobreak >nul & start "" http://127.0.0.1:5173/"
npm run dev
pause
