@echo off
title Hotel Annpurna POS Server (Offline LAN)
echo =======================================================
echo    HOTEL ANNPURNA - 100%% OFFLINE LAN POS SYSTEM
echo =======================================================
echo.

cd /d "%~dp0"

echo [1/3] Checking Node.js environment...
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed or not in PATH!
    echo Please install Node.js from https://nodejs.org
    pause
    exit /b 1
)

echo [2/3] Checking production build...
if not exist ".next" (
    echo [.next folder not found] Running initial production build...
    call npm run build
    if %errorlevel% neq 0 (
        echo [ERROR] Build failed! Check errors above.
        pause
        exit /b 1
    )
)

echo [3/3] Launching POS Server on 0.0.0.0:3000...
echo.
echo =======================================================
echo  POS Terminal:  http://localhost:3000/admin (PIN: 1234)
echo  Customer Menu: Connect phones to this laptop's Wi-Fi!
echo =======================================================
echo.

REM Open admin dashboard in browser after 2 seconds
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:3000/admin"

REM Run server bound to 0.0.0.0 so LAN phones can access it
call npm run start

pause
