#!/bin/bash

# Configuration
API_DIR="backend"
CLIENT_DIR="frontend"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
NC='\033[0m' # No Color

echo "🚀 Starting Quality Assurance Checks for DBOps Studio..."

# 1. Backend Linting (Ruff)
echo -e "\n🧹 Checking Backend Linting (Ruff)..."
if [ -d "$API_DIR" ]; then
    cd $API_DIR
    if [ -f ".venv/bin/activate" ]; then
        source .venv/bin/activate
    fi
    if command -v ruff &> /dev/null; then
        ruff check .
        LINT_STATUS=$?
    else
        echo -e "${RED}Ruff not found. Skipping...${NC}"
        LINT_STATUS=0
    fi
    cd ..
else
    echo "API directory not found."
    LINT_STATUS=0
fi

# 2. Backend Tests (Pytest)
echo -e "\n🧪 Running Backend Tests (Pytest)..."
if [ -d "$API_DIR" ]; then
    cd $API_DIR
    if [ -f ".venv/bin/activate" ]; then
        source .venv/bin/activate
    fi
    if command -v pytest &> /dev/null; then
        python -m pytest tests/
        TEST_STATUS=$?
    else
        echo -e "${RED}Pytest not found. Skipping...${NC}"
        TEST_STATUS=0
    fi
    cd ..
else
    TEST_STATUS=0
fi

# 3. Frontend Build
echo -e "\n🏗 Building Frontend (Vite)..."
if [ -d "$CLIENT_DIR" ]; then
    cd $CLIENT_DIR
    if [ -f "package.json" ]; then
        # Detect package manager
        if [ -f "pnpm-lock.yaml" ]; then
            PM="pnpm"
        else
            PM="npm"
        fi
        $PM run build
        BUILD_STATUS=$?
    else
        echo "No package.json found in client directory."
        BUILD_STATUS=0
    fi
    cd ..
else
    echo "Client directory not found."
    BUILD_STATUS=0
fi

# Summary
echo -e "\n-----------------------------------"
echo "📊 QA Summary:"

if [ $LINT_STATUS -eq 0 ]; then
    echo -e "✅ Backend Lint: ${GREEN}PASS${NC}"
else
    echo -e "❌ Backend Lint: ${RED}FAIL${NC}"
fi

if [ $TEST_STATUS -eq 0 ]; then
    echo -e "✅ Backend Tests: ${GREEN}PASS${NC}"
else
    echo -e "❌ Backend Tests: ${RED}FAIL${NC}"
fi

if [ $BUILD_STATUS -eq 0 ]; then
    echo -e "✅ Frontend Build: ${GREEN}PASS${NC}"
else
    echo -e "❌ Frontend Build: ${RED}FAIL${NC}"
fi

if [ $LINT_STATUS -eq 0 ] && [ $TEST_STATUS -eq 0 ] && [ $BUILD_STATUS -eq 0 ]; then
    echo -e "\n${GREEN}All checks passed! Prepared for Phase completion.${NC}"
    exit 0
else
    echo -e "\n${RED}Some checks failed. Please resolve them before committing.${NC}"
    exit 1
fi
