@echo off
REM Vehicle Parking System - Startup Script

echo.
echo ===============================================
echo   Vehicle Parking System Startup
echo ===============================================
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python is not installed or not in PATH
    echo Please install Python from https://www.python.org/
    pause
    exit /b 1
)

echo [INFO] Starting Backend Server...
echo [INFO] Backend will run on: http://localhost:5000
echo.

REM Start backend in a new window
start "Vehicle Parking - Backend" cmd /k "cd backend && npm install && npm start"

REM Wait a bit for backend to start
timeout /t 3 /nobreak

echo [INFO] Starting Frontend Server...
echo [INFO] Frontend will run on: http://localhost:3000
echo.

REM Start frontend in a new window
start "Vehicle Parking - Frontend" cmd /k "cd frontend && python -m http.server 3000"

timeout /t 2 /nobreak

echo.
echo ===============================================
echo   Servers Started!
echo ===============================================
echo.
echo Backend:  http://localhost:5000
echo Frontend: http://localhost:3000
echo.
echo Opening frontend in browser...

REM Open the application in default browser
start http://localhost:3000

echo.
echo To stop the application, close the backend and frontend windows.
echo.
pause
