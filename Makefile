.PHONY: help build up down restart logs logs-app logs-mysql logs-prometheus logs-grafana \
       clean clean-all status health metrics test test-api \
       k6-smoke k6-load k6-stress report \
       shell-app shell-mysql

COMPOSE    = docker compose
COMPOSE_K6 = docker compose -f docker-compose.k6.yml
APP_URL    = http://localhost:3000
GRAFANA_URL = http://localhost:3001
PROMETHEUS_URL = http://localhost:9090

# ═══════════════════════════════════════════
# 📖 Ayuda
# ═══════════════════════════════════════════

help: ## Mostrar esta ayuda
	@echo ""
	@echo "\033[1m  Todo App — Comandos disponibles\033[0m"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-18s\033[0m %s\n", $$1, $$2}'
	@echo ""
	@echo "\033[1m  URLs:\033[0m"
	@echo "    App:        $(APP_URL)"
	@echo "    Grafana:    $(GRAFANA_URL)  (admin/admin)"
	@echo "    Prometheus: $(PROMETHEUS_URL)"
	@echo ""

# ═══════════════════════════════════════════
# 🐳 Docker — Stack (MySQL + App + Prometheus + Grafana)
# ═══════════════════════════════════════════

build: ## Construir imágenes
	$(COMPOSE) build

up: ## Levantar todo el stack
	$(COMPOSE) up -d --build
	@echo ""
	@echo "\033[32m✓ Stack levantado\033[0m"
	@echo "  App:        $(APP_URL)"
	@echo "  Grafana:    $(GRAFANA_URL)"
	@echo "  Prometheus: $(PROMETHEUS_URL)"

down: ## Detener todos los servicios
	$(COMPOSE) down

restart: down up ## Reiniciar todo el stack

status: ## Ver estado de los contenedores
	$(COMPOSE) ps

# ═══════════════════════════════════════════
# 📋 Logs
# ═══════════════════════════════════════════

logs: ## Ver logs de todos los servicios
	$(COMPOSE) logs -f

logs-app: ## Ver logs de la app
	$(COMPOSE) logs -f app

logs-mysql: ## Ver logs de MySQL
	$(COMPOSE) logs -f mysql

logs-prometheus: ## Ver logs de Prometheus
	$(COMPOSE) logs -f prometheus

logs-grafana: ## Ver logs de Grafana
	$(COMPOSE) logs -f grafana

# ═══════════════════════════════════════════
# 🔍 Diagnóstico
# ═══════════════════════════════════════════

health: ## Verificar health de la app
	@curl -sf $(APP_URL)/health 2>/dev/null || echo "\033[31m✗ App no disponible\033[0m"

metrics: ## Ver métricas de Prometheus (primeras 50 líneas)
	@curl -sf $(APP_URL)/metrics | head -50 || echo "\033[31m✗ Métricas no disponibles\033[0m"

test-api: ## Probar todos los endpoints del API
	@echo "\033[36m━━━ Health ━━━\033[0m"
	@curl -sf $(APP_URL)/health
	@echo ""
	@echo "\033[36m━━━ GET /items ━━━\033[0m"
	@curl -sf $(APP_URL)/items
	@echo ""
	@echo "\033[36m━━━ POST /items ━━━\033[0m"
	@ID=$$(curl -sf -X POST $(APP_URL)/items \
		-H "Content-Type: application/json" \
		-d '{"name":"Tarea de prueba Makefile"}' | node -e "process.stdin.on('data',d=>{process.stdout.write(JSON.parse(d).id)})") && \
	echo "  Creada: $$ID" && \
	echo "\033[36m━━━ PUT /items/$$ID ━━━\033[0m" && \
	curl -sf -X PUT $(APP_URL)/items/$$ID \
		-H "Content-Type: application/json" \
		-d '{"name":"Tarea completada","completed":true}' && echo "" && \
	echo "\033[36m━━━ DELETE /items/$$ID ━━━\033[0m" && \
	curl -sf -X DELETE $(APP_URL)/items/$$ID -w "Status: %{http_code}\n" -o /dev/null
	@echo ""
	@echo "\033[32m✓ Todos los endpoints OK\033[0m"

# ═══════════════════════════════════════════
# 🧪 Tests unitarios
# ═══════════════════════════════════════════

test: ## Ejecutar tests unitarios (jest en Docker)
	docker run --rm -v "$$(pwd)":/app -w /app node:22-alpine sh -c \
		"apk add --no-cache python3 make g++ > /dev/null 2>&1 && npm install --silent && npm test"

# ═══════════════════════════════════════════
# 🚀 Load Testing con k6
# ═══════════════════════════════════════════

k6-smoke: ## Load test rápido — smoke (30s, 5 VUs)
	$(COMPOSE_K6) run --rm k6-smoke
	@echo ""
	@echo "\033[32m📄 Reporte: loadtest/results/smoke-report.html\033[0m"
	@open loadtest/results/smoke-report.html 2>/dev/null || true

k6-load: ## Load test completo (~5 min, hasta 100 VUs)
	$(COMPOSE_K6) run --rm k6-load
	@echo ""
	@echo "\033[32m📄 Reporte: loadtest/results/report.html\033[0m"
	@open loadtest/results/report.html 2>/dev/null || true

k6-stress: ## Stress test (~6 min, hasta 200 VUs)
	$(COMPOSE_K6) run --rm k6-stress
	@echo ""
	@echo "\033[32m📄 Reporte: loadtest/results/stress-report.html\033[0m"
	@open loadtest/results/stress-report.html 2>/dev/null || true

report: ## Abrir el último reporte de load test
	@ls -t loadtest/results/*.html 2>/dev/null | head -1 | xargs open 2>/dev/null || \
		echo "\033[31m✗ No hay reportes. Ejecuta: make k6-smoke\033[0m"

# ═══════════════════════════════════════════
# 🐚 Shell interactivo
# ═══════════════════════════════════════════

shell-app: ## Abrir shell en el contenedor de la app
	docker exec -it todo-app sh

shell-mysql: ## Abrir cliente MySQL
	docker exec -it todo-mysql mysql -u todo_user -ptodo_password todos

# ═══════════════════════════════════════════
# 🧹 Limpieza
# ═══════════════════════════════════════════

clean: ## Detener y eliminar contenedores + volúmenes
	$(COMPOSE) down -v
	@echo "\033[32m✓ Limpieza completa\033[0m"

clean-all: clean ## Limpiar todo + imágenes locales + reportes
	$(COMPOSE) down -v --rmi local
	rm -f loadtest/results/*.html loadtest/results/*.json
	@echo "\033[32m✓ Limpieza total (imágenes + reportes eliminados)\033[0m"
