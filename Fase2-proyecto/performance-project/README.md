
# Framework de Pruebas de Performance — k6

**Autor:** Martin Leonel Romero  
**Fecha:** 2025-12-07  

---

## Objetivo
Implementar un **framework de pruebas de performance** para simular escenarios de carga sobre un flujo de registro, con **configuración externa**, **data-driven**, **aserciones funcionales** y **Performance Gate** en CI/CD.

Incluye dos modos:
- **DemoQA (por defecto):** apunta a `https://demoqa.com/automation-practice-form` para demostrar integración sin hardcode.
- **Mock (opcional):** valida `201 Created` para cumplir aserción estricta.

---

## Características clave
- Framework modular en **k6** (JavaScript).
- **Data-driven**: CSV + generación dinámica si no hay archivo.
- **Aserciones funcionales** por rango (`EXPECT_RANGE`).
- **Thresholds** de latencia y error (Performance Gate).
- **Configuración externa** vía `.env` o `k6.config.json`.
- **CI/CD dual** con GitHub Actions (demoqa y mock).

---

## Estructura
```
performance-project-demoqa-dual/
├─ src/
│  ├─ config.js               # Lee variables externas
│  ├─ main.js                 # Selección de escenario
│  ├─ helpers/
│  │  ├─ http.js              # Cliente HTTP
│  │  └─ assertions.js        # Validación por rango
│  └─ scenarios/
│     ├─ smoke.test.js        # Smoke Test (5 VU / 60s)
│     └─ load.test.js         # Load Test (ramping VUs)
├─ data/students.csv          # Datos data-driven
├─ mock-server/server.js      # Mock opcional (201 Created)
├─ .github/workflows/
│  ├─ perf-demoqa.yml         # CI contra demoqa
│  └─ perf-mock.yml           # CI con mock y gate estricto
├─ .env.example               # Config demoqa por defecto
├─ k6.config.json             # Config alternativa persistente
├─ README.md                  # Documentación completa
└─ package.json               # Script para mock
```

---

## Modos de ejecución

### DemoQA (por defecto)
- **BASE_URL:** `https://demoqa.com`
- **EXPECT_RANGE:** `200-499` (acepta 404 del sitio)

**Comandos (PowerShell):**
```powershell
cd "<ruta>\performance-project-demoqa-dual"

# Smoke Test
k6 run src\main.js

# Load Test
$env:SCENARIO="load"
k6 run src\main.js
```

### Mock (validación estricta 201)
1. Levanta el mock en puerto 3001:
```powershell
$env:PORT="3001"
node mock-server/server.js
```
2. Apunta k6 al mock y exige `201`:
```powershell
$env:BASE_URL="http://localhost:3001"
$env:EXPECT_RANGE="201-201"

# Smoke
k6 run src\main.js

# Load
$env:SCENARIO="load"
k6 run src\main.js
```

---

## Configuración externa
Usa `.env` o `k6.config.json` para evitar hardcode:
```env
BASE_URL=https://demoqa.com
API_PATH=/automation-practice-form
VU=5
DURATION=60s
RAMP_UP=30s
SCENARIO=smoke
THRESH_P95_MS=300
THRESH_ERRORS=1
EXPECT_RANGE=200-499
```

---

## Thresholds y Performance Gate
- **Latencia:** `p(95) < 300 ms`
- **Error rate:** `< 1%`
- **Aserción funcional:** status en `EXPECT_RANGE`

Si no se cumplen, k6 devuelve **exit code ≠ 0**, fallando la build en CI.

---

## CI/CD con GitHub Actions
### Workflow DemoQA
Ejecuta Smoke contra demoqa:
```yaml
name: Performance CI (demoqa)
on:
  workflow_dispatch:
  push:
    branches: [ "feature/*" ]
jobs:
  k6-demoqa:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4
      - name: Setup k6
        uses: grafana/setup-k6-action@v1
      - name: Run Smoke (demoqa)
        env:
          BASE_URL: https://demoqa.com
          API_PATH: /automation-practice-form
          VU: 5
          DURATION: 60s
          RAMP_UP: 30s
          SCENARIO: smoke
          THRESH_P95_MS: 300
          THRESH_ERRORS: 1
          EXPECT_RANGE: 200-499
        run: |
          k6 run src/main.js
```

### Workflow Mock
Levanta mock y valida `201` estricto:
```yaml
name: Performance CI (mock)
on:
  workflow_dispatch:
jobs:
  mock-and-k6:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4
      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: '18'
      - name: Start mock server
        run: |
          node mock-server/server.js &
          sleep 2
      - name: Setup k6
        uses: grafana/setup-k6-action@v1
      - name: Run Smoke (mock, 201 strict)
        env:
          BASE_URL: http://localhost:3000
          API_PATH: /automation-practice-form
          VU: 5
          DURATION: 60s
          SCENARIO: smoke
          THRESH_P95_MS: 300
          THRESH_ERRORS: 1
          EXPECT_RANGE: 201-201
        run: |
          k6 run src/main.js
```

---

## Git Flow
```bash
git init
git remote add origin <URL_REPO>
git checkout -b feature/perf-auth-form

# Commit 1: estructura base
git add .
git commit -m "feat(k6): estructura base + config demoqa"

# Commit 2: data-driven y helpers
git add src data
git commit -m "feat(data): CSV + assertions por rango"

# Commit 3: CI/CD workflows
git add .github README.md
git commit -m "feat(ci): workflows demoqa + mock con gate"

git push -u origin feature/perf-auth-form
```

---

## Troubleshooting
- **EADDRINUSE:** otro proceso usa el puerto. Mata el PID o usa `PORT=3001`.
- **404 en demoqa:** normal; ajusta `EXPECT_RANGE=200-499`.
- **No encuentra main.js:** ejecuta desde la raíz o usa ruta absoluta.

---
