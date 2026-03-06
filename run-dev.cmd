@echo off
cd /d "%~dp0"
if exist ".next\dev\lock" del /f /q ".next\dev\lock"
if exist ".next\cache" rmdir /s /q ".next\cache"
npm run dev
pause
