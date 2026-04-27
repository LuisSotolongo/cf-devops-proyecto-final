#!/bin/bash
set -e

# ===== Todo App — Load Testing Runner =====
# Usage:
#   ./loadtest/run.sh              # Run full load test
#   ./loadtest/run.sh smoke        # Run smoke test (quick)
#   ./loadtest/run.sh stress       # Run stress test (aggressive)
#   ./loadtest/run.sh all          # Run all tests sequentially

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
RESULTS_DIR="${SCRIPT_DIR}/results"
BASE_URL="${BASE_URL:-http://localhost:3000}"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
RED='\033[0;31m'
NC='\033[0m'

mkdir -p "$RESULTS_DIR"

echo -e "${CYAN}╔══════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║   🚀 Todo App — Load Testing with k6    ║${NC}"
echo -e "${CYAN}╚══════════════════════════════════════════╝${NC}"
echo ""
echo -e "${YELLOW}Target:${NC} $BASE_URL"
echo ""

# Check if app is reachable
echo -e "${YELLOW}Checking app availability...${NC}"
if ! curl -sf "$BASE_URL/health" > /dev/null 2>&1; then
    echo -e "${RED}✗ App is not reachable at $BASE_URL${NC}"
    echo -e "${YELLOW}  Start it with: docker compose up -d${NC}"
    exit 1
fi
echo -e "${GREEN}✓ App is running${NC}"
echo ""

run_test() {
    local test_name=$1
    local script=$2
    local desc=$3

    echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${GREEN}▶ Running: ${desc}${NC}"
    echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo ""

    docker run --rm \
        --network="host" \
        -v "${SCRIPT_DIR}/scripts:/scripts:ro" \
        -v "${RESULTS_DIR}:/results" \
        -e BASE_URL="$BASE_URL" \
        grafana/k6:latest \
        run "/scripts/${script}"

    echo ""
    echo -e "${GREEN}✓ ${desc} — Complete${NC}"
    echo ""
}

TEST_TYPE="${1:-load}"

case "$TEST_TYPE" in
    smoke)
        run_test "smoke" "smoke-test.js" "Smoke Test (30s, 5 VUs)"
        echo -e "${GREEN}📄 Report: ${RESULTS_DIR}/smoke-report.html${NC}"
        ;;
    load)
        run_test "load" "load-test.js" "Load Test (~5 min, up to 100 VUs)"
        echo -e "${GREEN}📄 Report: ${RESULTS_DIR}/report.html${NC}"
        ;;
    stress)
        run_test "stress" "stress-test.js" "Stress Test (~6 min, up to 200 VUs)"
        echo -e "${GREEN}📄 Report: ${RESULTS_DIR}/stress-report.html${NC}"
        ;;
    all)
        run_test "smoke" "smoke-test.js" "Smoke Test (30s, 5 VUs)"
        sleep 5
        run_test "load" "load-test.js" "Load Test (~5 min, up to 100 VUs)"
        sleep 5
        run_test "stress" "stress-test.js" "Stress Test (~6 min, up to 200 VUs)"
        echo -e "${GREEN}📄 Reports in: ${RESULTS_DIR}/${NC}"
        ;;
    *)
        echo -e "${RED}Unknown test type: $TEST_TYPE${NC}"
        echo "Usage: $0 [smoke|load|stress|all]"
        exit 1
        ;;
esac

echo ""
echo -e "${CYAN}╔══════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║   ✅ Load testing finished!              ║${NC}"
echo -e "${CYAN}╚══════════════════════════════════════════╝${NC}"
echo ""
echo -e "${YELLOW}Open the HTML report in your browser to see results.${NC}"
echo -e "${YELLOW}Check Grafana at http://localhost:3001 for live metrics.${NC}"
