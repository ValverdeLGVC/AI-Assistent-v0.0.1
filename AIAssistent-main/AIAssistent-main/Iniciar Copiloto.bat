@echo off
setlocal
set "SCRIPT_DIR=%~dp0"
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT_DIR%Iniciar-Copiloto.ps1"
if errorlevel 1 (
    echo.
    echo O Copiloto nao conseguiu iniciar. Confira a mensagem acima.
    pause
)
