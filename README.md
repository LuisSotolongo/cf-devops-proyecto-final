# ✅ Todo App — Full Stack con Enfoque DevOps

Aplicación Todo-List con backend Node.js/Express, base de datos MySQL, observabilidad con Prometheus + Grafana, load testing con k6, y todo orquestado con Docker Compose.

![Todo App](./docs/todo-list-01.png)

## Tabla de Contenidos

- [Arquitectura](#arquitectura)
- [Tech Stack](#tech-stack)
- [Requisitos](#requisitos)
- [Inicio Rápido](#inicio-rápido)
- [Comandos Disponibles](#comandos-disponibles)
- [Estructura del Proyecto](#estructura-del-proyecto)
- [API Endpoints](#api-endpoints)
- [Observabilidad](#observabilidad)
- [Load Testing](#load-testing)
- [Docker](#docker)

## Arquitectura

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Browser    │────▶│   Todo App  │────▶│    MySQL    │
│  (React UI) │     │  (Express)  │     │    9.3      │
└─────────────┘     └──────┬──────┘     └─────────────┘
                           │ /metrics
                    ┌──────▼──────┐
                    │  Prometheus │
                    │   v3.4.0   │
                    └──────┬──────┘
                    ┌──────▼──────┐     ┌─────────────┐
                    │   Grafana   │     │     k6      │
                    │  v11.6.0   │     │ Load Tests  │
                    └─────────────┘     └─────────────┘
```

## Tech Stack

| Componente | Tecnología | Versión |
|-----------|-----------|---------|
| Backend | Node.js + Express | 22 / 5.2.1 |
| Base de datos | MySQL | 9.3 |
| Frontend | React (CDN) | 16 |
| Métricas | prom-client | 15.1.3 |
| Monitoreo | Prometheus | 3.4.0 |
| Dashboards | Grafana | 11.6.0 |
| Load Testing | k6 | latest |
| Contenedores | Docker Compose | v2 |
| Tests | Jest | 30.3.0 |

## Requisitos

- **Docker** y **Docker Compose** v2
- **Make** (viene preinstalado en macOS y Linux)
- Puerto **3000** (app), **3001** (Grafana), **9090** (Prometheus) disponibles

## Inicio Rápido

```bash
# 1. Clonar el repositorio
git clone <url_del_repositorio>
cd todo-list-devops

# 2. Levantar todo el stack
make up

# 3. Abrir la app
open http://localhost:3000
```

Eso levanta 4 servicios: MySQL, la app, Prometheus y Grafana.

| Servicio | URL |
|----------|-----|
| App | http://localhost:3000 |
| Grafana | http://localhost:3001 (admin / admin) |
| Prometheus | http://localhost:9090 |

## Comandos Disponibles

Ejecuta `make help` para ver todos los comandos:

```
make up              Levantar todo el stack
make down            Detener todos los servicios
make restart         Reiniciar todo el stack
make status          Ver estado de los contenedores
make build           Construir imágenes

make logs            Ver logs de todos los servicios
make logs-app        Ver logs de la app
make logs-mysql      Ver logs de MySQL

make health          Verificar health de la app
make metrics         Ver métricas de Prometheus
make test-api        Probar todos los endpoints del API
make test            Ejecutar tests unitarios (jest)

make k6-smoke        Load test rápido (30s, 5 VUs)
make k6-load         Load test completo (~5 min, hasta 100 VUs)
make k6-stress       Stress test (~6 min, hasta 200 VUs)
make report          Abrir el último reporte de load test

make shell-app       Abrir shell en el contenedor de la app
make shell-mysql     Abrir cliente MySQL

make clean           Detener y eliminar contenedores + volúmenes
make clean-all       Limpiar todo + imágenes + reportes
```

## Estructura del Proyecto

```
.
├── src/
│   ├── index.js                 # Entry point — Express server
│   ├── metrics.js               # Métricas Prometheus (prom-client)
│   ├── persistence/
│   │   ├── index.js             # Selector MySQL / SQLite
│   │   ├── mysql.js             # Capa de datos MySQL
│   │   └── sqlite.js            # Capa de datos SQLite
│   ├── routes/
│   │   ├── addItem.js           # POST /items
│   │   ├── getItems.js          # GET /items
│   │   ├── updateItem.js        # PUT /items/:id
│   │   └── deleteItem.js        # DELETE /items/:id
│   └── static/                  # Frontend (HTML + CSS + React)
├── monitoring/
│   ├── prometheus/
│   │   └── prometheus.yml       # Config de scraping
│   └── grafana/
│       ├── dashboards/
│       │   └── todo-app.json    # Dashboard precargado
│       └── provisioning/        # Datasource + dashboard provider
├── loadtest/
│   ├── scripts/
│   │   ├── smoke-test.js        # Test rápido (30s)
│   │   ├── load-test.js         # Test de carga (~5 min)
│   │   └── stress-test.js       # Test de estrés (~6 min)
│   └── results/                 # Reportes HTML generados
├── spec/                        # Tests unitarios (Jest)
├── Dockerfile                   # Multi-stage build (Node 22 Alpine)
├── docker-compose.yml           # Stack completo
├── docker-compose.k6.yml        # Load testing con k6
├── Makefile                     # Comandos del proyecto
└── package.json
```

## API Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/items` | Listar todas las tareas |
| `POST` | `/items` | Crear una tarea |
| `PUT` | `/items/:id` | Actualizar una tarea |
| `DELETE` | `/items/:id` | Eliminar una tarea |
| `GET` | `/health` | Health check |
| `GET` | `/metrics` | Métricas Prometheus |

## Observabilidad

La app expone métricas en `/metrics` que Prometheus scrapea cada 15 segundos. Grafana viene con un dashboard precargado que se abre automáticamente al entrar.

![Dashboard de Grafana](./docs/todo-list-02.png)

### Métricas disponibles

**HTTP:**
- `todoapp_http_request_duration_seconds` — Histograma de latencia por ruta/método/status
- `todoapp_http_requests_total` — Contador de requests
- `todoapp_http_requests_in_flight` — Requests en proceso

**Negocio:**
- `todoapp_todos_created_total` — Tareas creadas
- `todoapp_todos_completed_total` — Tareas completadas
- `todoapp_todos_deleted_total` — Tareas eliminadas
- `todoapp_todos_current` — Tareas actuales (total/pendientes/completadas)

**Node.js** (automáticas):
- CPU, memoria heap, event loop lag, active handles, GC

### Dashboard

El dashboard tiene 4 secciones:
1. **Resumen General** — Stats de tareas, req/min, latencia p95, errores 5xx
2. **HTTP** — Request rate por ruta, latencia por percentil, status codes
3. **Negocio** — Tareas en el tiempo, actividad (creadas/completadas/eliminadas)
4. **Node.js** — Memoria heap, CPU, event loop lag, active handles

## Load Testing

Los tests de carga usan [k6](https://k6.io/) y corren en Docker. Cada test genera un reporte HTML interactivo.

![Reporte k6](./docs/todo-list-03.png)

```bash
# Primero levantar el stack
make up

# Smoke test (30s, 5 usuarios virtuales)
make k6-smoke

# Load test completo (~5 min, hasta 100 VUs con spike)
make k6-load

# Stress test (~6 min, hasta 200 VUs)
make k6-stress

# Abrir el último reporte generado
make report
```

Cada iteración simula un usuario real: lista tareas → crea 3 → las completa → las elimina → health check.

### Thresholds

| Métrica | Load Test | Stress Test |
|---------|-----------|-------------|
| HTTP p95 | < 500ms | < 1s |
| HTTP p99 | < 1s | < 2s |
| Error rate | < 5% | < 10% |

Los reportes quedan en `loadtest/results/` y se abren automáticamente en el navegador.

## Docker

### Dockerfile

Multi-stage build optimizado:
1. **Stage deps** — Instala dependencias con build tools (para sqlite3 nativo)
2. **Stage production** — Imagen limpia sin build tools, usuario non-root, health check

### Docker Compose

**`docker-compose.yml`** — Stack completo:
- `mysql` — Base de datos con health check
- `app` — La aplicación Node.js
- `prometheus` — Recolección de métricas
- `grafana` — Visualización con dashboard precargado

**`docker-compose.k6.yml`** — Load testing (se conecta a la red del stack principal):
- `k6-smoke` — Test rápido
- `k6-load` — Test de carga
- `k6-stress` — Test de estrés
