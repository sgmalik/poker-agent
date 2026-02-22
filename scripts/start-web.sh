#!/bin/bash
# Start the poker coach web app with remote access via ngrok
# Usage: ./scripts/start-web.sh [--tunnel]

set -e

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_ROOT"

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${GREEN}Starting Poker Coach Web App...${NC}"

# Kill any existing processes on our ports
echo -e "${YELLOW}Clearing ports 3000 and 8000...${NC}"
lsof -ti:3000,8000 2>/dev/null | xargs kill -9 2>/dev/null || true
sleep 1

# Start API server in background
echo -e "${YELLOW}Starting API server on port 8000...${NC}"
uv run uvicorn api.main:app --host 0.0.0.0 --port 8000 &
API_PID=$!

# Start Next.js dev server in background
echo -e "${YELLOW}Starting Next.js on port 3000...${NC}"
cd web && npm run dev -- -H 0.0.0.0 &
WEB_PID=$!
cd "$PROJECT_ROOT"

# Function to cleanup on exit
cleanup() {
    echo -e "\n${YELLOW}Shutting down...${NC}"
    kill $API_PID 2>/dev/null || true
    kill $WEB_PID 2>/dev/null || true
    [ -n "$NGROK_PID" ] && kill $NGROK_PID 2>/dev/null || true
    exit 0
}
trap cleanup SIGINT SIGTERM

# Wait for servers to start
sleep 3

# If --tunnel flag is passed, start ngrok
if [ "$1" = "--tunnel" ]; then
    if ! command -v ngrok &> /dev/null; then
        echo -e "${RED}ngrok not found. Install with: brew install ngrok${NC}"
        echo -e "${YELLOW}Then authenticate with: ngrok config add-authtoken YOUR_TOKEN${NC}"
        echo -e "${YELLOW}Get your token at: https://dashboard.ngrok.com/get-started/your-authtoken${NC}"
    elif ! ngrok config check &> /dev/null; then
        echo -e "${RED}ngrok not authenticated.${NC}"
        echo -e "${YELLOW}1. Sign up at: https://dashboard.ngrok.com/signup${NC}"
        echo -e "${YELLOW}2. Get token at: https://dashboard.ngrok.com/get-started/your-authtoken${NC}"
        echo -e "${YELLOW}3. Run: ngrok config add-authtoken YOUR_TOKEN${NC}"
    else
        echo -e "${YELLOW}Starting ngrok tunnel...${NC}"
        ngrok http 3000 &
        NGROK_PID=$!
        sleep 3
        # Get the public URL
        NGROK_URL=$(curl -s http://localhost:4040/api/tunnels | grep -o '"public_url":"https://[^"]*' | cut -d'"' -f4)
        if [ -n "$NGROK_URL" ]; then
            echo -e "${GREEN}==================================${NC}"
            echo -e "${GREEN}Public URL: ${NGROK_URL}${NC}"
            echo -e "${GREEN}==================================${NC}"
        else
            echo -e "${GREEN}Tunnel started! Get URL at: http://localhost:4040${NC}"
        fi
    fi
fi

echo -e "${GREEN}==================================${NC}"
echo -e "${GREEN}Poker Coach is running!${NC}"
echo -e "${GREEN}Local: http://localhost:3000${NC}"
echo -e "${GREEN}==================================${NC}"

# Wait for all processes
wait
