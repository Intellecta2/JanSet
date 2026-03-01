#!/bin/bash

echo "🚀 Starting JanSetu SUVIDHA System..."

# Kill any existing node instances on common ports for clean startup
lsof -ti:3000,5173,5174 | xargs kill -9 2>/dev/null

echo "📦 Starting Backend API (Port 3000)..."
cd backend
npm run dev &
BACKEND_PID=$!

echo "🖥️ Starting Citizen Kiosk (Port 5173)..."
cd ../frontend-kiosk
npm run dev -- --port 5173 &
KIOSK_PID=$!

echo "🛡️ Starting Admin Dashboard (Port 5174)..."
cd ../admin-dashboard
npm run dev -- --port 5174 &
ADMIN_PID=$!

echo "✅ All systems running! Press CTRL+C to stop."
echo "🔗 Backend: http://localhost:3000"
echo "🔗 Kiosk: http://localhost:5173"
echo "🔗 Admin: http://localhost:5174"

# Wait for all processes
wait
