#!/bin/bash

# Vehicle Parking System - Startup Script for macOS/Linux

echo ""
echo "========================================"
echo "  Vehicle Parking System Startup"
echo "========================================"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "[ERROR] Node.js is not installed"
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "[ERROR] Python 3 is not installed"
    echo "Please install Python from https://www.python.org/"
    exit 1
fi

echo "[INFO] Starting Backend Server on port 5000..."
echo ""

# Start backend in background
cd backend
npm install > /dev/null 2>&1
npm start &
BACKEND_PID=$!

# Wait for backend to start
sleep 3

echo "[INFO] Starting Frontend Server on port 3000..."
echo ""

# Start frontend in background  
cd ../frontend
python3 -m http.server 3000 &
FRONTEND_PID=$!

sleep 2

echo ""
echo "========================================"
echo "  Servers Started!"
echo "========================================"
echo ""
echo "Backend:  http://localhost:5000"
echo "Frontend: http://localhost:3000"
echo ""

# Open in default browser if available
if command -v open &> /dev/null; then
    open http://localhost:3000
elif command -v xdg-open &> /dev/null; then
    xdg-open http://localhost:3000
fi

echo "Press Ctrl+C to stop the servers"
echo ""

# Wait for interrupt
wait

# Cleanup
kill $BACKEND_PID 2>/dev/null
kill $FRONTEND_PID 2>/dev/null
