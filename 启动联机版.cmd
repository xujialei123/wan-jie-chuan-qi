@echo off
chcp 65001 >nul
cd /d "%~dp0联机版"
node --no-warnings dist\serve.cjs
pause
