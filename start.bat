@echo off
chcp 65001 >nul
title Yei Bot - WhatsApp
cd /d "%~dp0"

echo ========================================
echo          Iniciando Yei Bot...
echo ========================================
echo.

where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js no esta instalado o no esta agregado al PATH.
    echo Instala Node.js 22.13 o superior y vuelve a intentarlo.
    goto end
)

where npm.cmd >nul 2>nul
if errorlevel 1 (
    echo [ERROR] No se encontro npm.cmd. Reinstala Node.js y vuelve a intentarlo.
    goto end
)

if not exist "node_modules\@whiskeysockets\baileys\package.json" (
    echo [AVISO] Instalando las dependencias necesarias. Esto puede tardar unos minutos...
    echo.
    call npm.cmd install
    if errorlevel 1 goto install_failed
)

call npm.cmd start
if errorlevel 1 (
    echo.
    echo [ERROR] El bot se detuvo con un error.
)
goto end

:install_failed
echo.
echo [ERROR] No se pudieron instalar las dependencias.
echo Comprueba tu conexion a internet y vuelve a ejecutar start.bat.

:end
echo.
echo Presiona una tecla para cerrar esta ventana.
pause >nul
