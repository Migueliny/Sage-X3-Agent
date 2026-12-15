# Sage X3 MCP Agent — Automatización Contable, Servidor MCP y Gobernanza HITL / Accounting Automation, MCP Server & HITL Governance

> **[🇪🇸 Leer en Español](#-parte-i--español)** · **[🇬🇧 Read in English](#-part-ii--english)**
>
> **Acceso rápido / Quick jump:**
> - 🇪🇸 [Invitación a probar y colaborar](#-1-repositorio-público-invitación-a-probar-y-llamada-a-mejoras) · [Guía paso a paso NO-IT](#-2-guía-de-instalación-paso-a-paso-para-usuarios-no-it) · [Guía técnica IT y Sage X3](#-3-guía-técnica-de-instalación-seguridad-y-conexión-sage-x3-para-usuarios-it) · [Tabla de sustitución Fake → Real](#-tabla-completa-de-sustitución-de-valores-fake-por-reales)
> - 🇬🇧 [Try & Contribute](#-1-public-repository-try-it-now--call-for-contributions) · [Non-IT Step-by-Step Guide](#-2-step-by-step-installation-guide-for-non-it-users) · [IT Technical & Sage X3 Guide](#-3-technical-installation-security--sage-x3-connection-guide-for-it-users) · [Fake → Real Substitution Matrix](#-complete-fake-to-real-substitution-table)

---

# 🇪🇸 PARTE I — ESPAÑOL

## 1. Repositorio Público, Invitación a Probar y Llamada a Mejoras

**Sage X3 MCP Agent** pasa a ser un **repositorio público**. Es una plataforma operativa completa y bilingüe (`ES | EN`) que automatiza flujos contables críticos para **Sage X3** (Cuentas a Pagar / *3-Way Match*, Conciliación Bancaria y Cierre / Devengos) mediante un servidor **MCP (Model Context Protocol)** tipado, un motor contable determinista y una cola de aprobación **Human-in-the-Loop (HITL)** con trazabilidad e idempotencia.

### Pruébalo en minutos sin servidor Sage X3 ni riesgos
No necesitas acceso a un ERP real ni experiencia avanzada en programación para evaluar la aplicación:
- Arranca por defecto en **modo simulación (`DATA_SOURCE_MODE=mock`)** con un juego de datos contables realista (sociedad `SOC01` · *Iberia Industrial S.A.*, sitio `MAD01`, facturas, pedidos, recepciones, extracto bancario BBVA, partidas abiertas y periodos abiertos/precierre/cerrados).
- Nada se envía fuera de tu ordenador ni toca datos productivos mientras `DATA_SOURCE_MODE` sea `mock`.

### ¡El proyecto está abierto a propuestas de mejora!
Invitamos a **contables, controllers financieros, consultores funcionales de Sage X3, arquitectos ERP y desarrolladores** a ayudarnos a hacer crecer esta herramienta:
- **¿Eres perfil contable o consultor ERP?** Puedes proponer nuevas reglas fiscales o contables, tolerancias sectoriales, casos de prueba de *3-Way Match*, mejoras de terminología en español/inglés o reportes de usabilidad abriendo un *Issue*.
- **¿Eres desarrollador o arquitecto?** Puedes enviar mejoras mediante *commits* en *Pull Requests*: adaptadores reales ampliados para GraphQL/REST/SOAP/`GAS`, nuevos idiomas, validaciones, cobertura de tests o mejoras de interfaz.

#### Flujo rápido de colaboración
1. Haz un **Fork** del repositorio en GitHub.
2. Crea una rama descriptiva (`git checkout -b feat/mi-mejora`).
3. Prueba tus cambios en modo `mock` y ejecuta la batería de tests (`npx --yes tsx --test lib/__tests__/accounting-engine.test.ts`).
4. Haz un **commit** claro y abre un **Pull Request** describiendo el cambio. Consulta [`CONTRIBUTING.md`](./CONTRIBUTING.md) para ver la guía completa.

---

## 2. Guía de Instalación Paso a Paso para Usuarios NO-IT

*(Pensada para perfiles contables, financieros, auditores, consultores funcionales de Sage X3 o responsables de administración sin experiencia en programación).*

### Antes de empezar: 4 conceptos explicados en palabras sencillas
1. **Terminal o Consola**: Es una ventana donde escribes comandos cortos de texto para darle instrucciones al ordenador (en Windows se llama *Símbolo del sistema* o *Terminal*; en Mac, *Terminal*). Solo tendrás que copiar y pegar 4 líneas.
2. **Descargar ZIP vs. Clonar**: "Descargar ZIP" es bajar una carpeta comprimida desde la web, igual que cualquier archivo. "Clonar" es hacer lo mismo pero usando un comando. Si no usas Git, **usa la opción ZIP**.
3. **Archivo `.env`**: Es un bloc de notas de configuración con opciones de encendido/apagado para la aplicación (por ejemplo, decirle que use datos ficticios de prueba).
4. **Modo `mock` (simulación sin riesgo)**: Significa que la aplicación usa una empresa ficticia de ejemplo guardada en tu propio ordenador. Puedes aprobar, rechazar y equivocarte todas las veces que quieras: no afecta a ningún sistema real.

---

### Paso 0 — Qué necesitas antes de empezar
Necesitas un ordenador (Windows, Mac o Linux) con conexión a internet y **un único programa gratuito** llamado **Node.js** (que es el motor que permite ejecutar esta aplicación web en tu equipo).

1. **Comprueba en 10 segundos si ya lo tienes instalado**:
   - Abre la Terminal (en Windows pulsa la tecla `Windows`, escribe `cmd` y pulsa `Enter`; en Mac pulsa `Cmd + Espacio`, escribe `Terminal` y pulsa `Enter`).
   - Escribe lo siguiente y pulsa `Enter`:
     ```bash
     node -v
     ```
   - Si ves algo como `v20.x.x` o `v22.x.x`, ¡ya lo tienes! Comprueba también `npm -v` (debe mostrar un número como `10.x.x`) y pasa al **Paso 1**.
   - Si dice *"no se reconoce como un comando"* o *"command not found"*:
2. **Instala Node.js (versión LTS recomendada)**:
   - Ve a [https://nodejs.org/](https://nodejs.org/) y descarga el botón verde que dice **LTS** (v20 o v22).
   - Ejecuta el instalador haciendo clic en **Siguiente / Next** hasta finalizar (deja todas las opciones por defecto).
   - **Importante**: Cuando termine la instalación, cierra la terminal si la tenías abierta y ábrela de nuevo para que reconozca el programa.

---

### Paso 1 — Obtener el proyecto y abrir la carpeta en la terminal

#### Opción A (Más fácil, sin instalar Git): Descargar como ZIP
1. En la página principal del repositorio en GitHub, pulsa el botón verde **`<> Code`** y selecciona **`Download ZIP`**.
2. Busca el archivo descargado (normalmente en tu carpeta *Descargas*) y descomprímelo (clic derecho → *Extraer todo...* en Windows, o doble clic en Mac).
3. Entra dentro de la carpeta extraída (verás archivos como `README.md` y `package.json`).

#### Opción B (Si ya usas Git): Clonar el repositorio
```bash
git clone https://github.com/<tu-usuario>/sage-x3-mcp-agent.git
cd sage-x3-mcp-agent
```

#### Cómo abrir la terminal exactamente dentro de esa carpeta
- **En Windows 10/11**:
  - Entra en la carpeta del proyecto con el Explorador de archivos.
  - Haz clic en la barra de dirección de arriba (donde pone la ruta de la carpeta), escribe **`cmd`** y pulsa **`Enter`**. Se abrirá la consola ya situada dentro del proyecto.
  - *(Alternativa: `Shift + clic derecho` en un espacio vacío de la carpeta → "Abrir en Terminal").*
- **En macOS**:
  - Haz clic derecho sobre la carpeta del proyecto (sin entrar en ella) → *Servicios* → **Nuevo Terminal en la carpeta**.
  - *(O abre Terminal, escribe `cd ` con un espacio al final, arrastra la carpeta del proyecto dentro de la ventana de Terminal y pulsa `Enter`).*
- **En Linux**:
  - Clic derecho dentro de la carpeta → **Abrir en una terminal** (o tecla `F4` en KDE/Dolphin).

---

### Paso 2 — Preparar el entorno de prueba sin riesgo (`.env`)
El proyecto trae una plantilla segura llamada `.env.example`. Vamos a crear una copia llamada `.env` para que la aplicación arranque configurada en modo simulación (`mock`).

- **Opción rápida por comando** (escribe el que corresponda a tu sistema y pulsa `Enter`):
  - **Windows (CMD)**:
    ```cmd
    copy .env.example .env
    ```
  - **Mac / Linux / Windows PowerShell**:
    ```bash
    cp .env.example .env
    ```
- **Opción visual (sin comandos)**:
  - Copia y pega el archivo `.env.example` dentro de la misma carpeta y cámbiale el nombre a `.env` (sin extensión `.txt`).
- **Verificación de seguridad**: Si abres `.env` con el Bloc de notas / TextEdit, verás la línea:
  ```env
  DATA_SOURCE_MODE="mock"
  ```
  Esto garantiza que la aplicación trabajará al 100% con datos ficticios de demostración. *(Nota: `GEMINI_API_KEY` viene como texto de ejemplo; no necesitas añadir ninguna clave de IA para probar todos los flujos contables).*

---

### Paso 3 — Instalar y arrancar la aplicación en dos comandos
En la misma ventana de terminal abierta dentro de la carpeta del proyecto, ejecuta estos dos comandos **uno después de otro**:

1. **Instalar los componentes necesarios** (tarda unos 30–60 segundos la primera vez):
   ```bash
   npm install
   ```
2. **Arrancar la aplicación**:
   ```bash
   npm run dev
   ```

Cuando veas en pantalla un mensaje parecido a `Ready in ...` y `http://localhost:3000`:
- Abre tu navegador web (Chrome, Edge, Firefox o Safari).
- Escribe en la barra de direcciones: **[http://localhost:3000](http://localhost:3000)** y pulsa `Enter`.
- En la parte superior derecha verás el selector **`ES | EN`** para cambiar al instante entre Español e Inglés.

---

### Paso 4 — Primer recorrido guiado para usuarios NO-IT
Ya dentro de la pantalla principal de **Sage X3 MCP Agent**, sigue este recorrido de 5 minutos para comprobar cómo trabaja el agente contable y la gobernanza:

1. **Probar Cuentas a Pagar (*3-Way Match*)**:
   - En la pestaña **Cuentas a Pagar**, pulsa **Ejecutar flujo** en **`FAC-2026-0141`** (`1.754,50 €`). Comprobarás que el sistema cruza Factura + Pedido + Recepción, verifica que el Debe y el Haber cuadran al céntimo y la contabiliza automáticamente (`Contabilizado`).
   - Ahora pulsa **Ejecutar flujo** en **`FAC-2026-0143`** (`9.776,80 €`). Verás que el sistema **NO contabiliza** y la envía a **Pendiente HITL**, explicando los 4 motivos reales: solo se recibieron 3 de 4 unidades, el precio supera la tolerancia, el importe excede `5.000 €` y el proveedor cambió su IBAN recientemente sin verificar.
2. **Probar Conciliación Bancaria**:
   - Ve a la pestaña **Conciliación Bancaria**.
   - Pulsa **Conciliar** en **`BTX-2026-901`** (`4.840,00 €`): empareja de forma exacta con `FV-2026-0982` y cierra la partida abierta automáticamente.
   - Pulsa **Conciliar** en **`BTX-2026-902`** (`6.238,50 €`): detecta `11,50 €` de comisión bancaria respecto a la factura de `6.250,00 €`, propone imputarla a la cuenta `626000` y la envía a revisión humana (HITL).
3. **Probar Cierre y Devengos (y bloqueo de periodos cerrados)**:
   - Ve a **Cierre y Devengos**.
   - Cambia el selector **Periodo objetivo** a **`2026-10 (Cerrado)`** y pulsa **Calcular devengo**: comprobarás que el motor bloquea el cálculo con una alerta clara para proteger el cierre contable.
   - Cámbialo a **`2026-12 (Abierto)`** y pulsa **Calcular devengo**: generará el borrador prorrateado por días y lo enviará a la Cola HITL.
4. **Aprobar o rechazar en la Cola HITL**:
   - Entra en **Cola HITL**, selecciona una propuesta pendiente e introduce tu identificador de revisor (por ejemplo, `maria.garcia`).
   - Si pulsas **Rechazar propuesta**, el sistema te obligará a escribir un motivo claro (mínimo 5 caracteres).
   - Si pulsas **Aprobar y contabilizar en Sage X3**, generará el número de asiento (`X3-...`).
5. **Revisar la Auditoría y reiniciar la demo**:
   - En **Auditoría y Conectores** puedes ver cada validación, decisión humana y clave antiduplicados registrada en la bitácora inmutable.
   - Cuando quieras volver a empezar las pruebas desde cero, pulsa el botón **Restaurar demo** arriba a la derecha.

---

### Solución rápida de problemas comunes para NO-IT
- **"Port 3000 is already in use" (puerto ocupado)**: Otro programa está usando el puerto 3000. Cierra otras terminales abiertas o arranca en otro puerto con `PORT=3001 npm run dev` (en Windows CMD: `set PORT=3001 && npm run dev`) y abre `http://localhost:3001`.
- **Error al ejecutar `npm install`**:
  1. Verifica tu conexión a internet.
  2. Si acabas de instalar Node.js, **cierra y vuelve a abrir la terminal**.
  3. Ejecuta `npm cache clean --force`, borra la carpeta `node_modules` si se creó a medias y repite `npm install`.
- **Cómo cerrar / detener la aplicación**: Vuelve a la ventana de la terminal y pulsa las teclas **`Ctrl + C`** (en Windows puede preguntarte `¿Desea terminar el trabajo por lotes (S/N)?` → escribe `S` y pulsa `Enter`).
- **La página no carga en el navegador**: Confirma que la terminal sigue abierta y muestra el texto `Ready`. Si usas VPN corporativa, prueba `http://127.0.0.1:3000` en lugar de `localhost:3000`.

---

## 3. Guía Técnica de Instalación, Seguridad y Conexión Sage X3 para Usuarios IT

*(Dirigida a desarrolladores, administradores de sistemas, arquitectos ERP y DevOps).*

### 3.1. Requisitos Técnicos, Stack y Estructura del Proyecto
- **Runtime**: Node.js `>= 20.x LTS` (recomendado `v20` o `v22`; `@types/node: ^20`, Next.js `15.4.9`, React `19.2.1`, TypeScript `5.9.3`, Zod `4.6.7`).
- **Gestor de paquetes**: `npm` (incluido con Node.js).
- **Puerto por defecto**: `3000` (`http://localhost:3000`). Configurado vía `PORT` en entornos de servidor.
- **Almacenamiento local de estado (modo demo / auditoría local)**: `.data/erp-workbench-state.json` (`lib/persistence/store.ts`). En despliegues *serverless* con disco efímero aplica fallback en memoria; para alta disponibilidad se recomienda persistencia externa.

#### Estructura principal de carpetas
```text
├── app/
│   ├── layout.tsx & globals.css          # Layout raíz con I18nProvider y Tailwind CSS v4
│   ├── page.tsx                          # Entrada principal (SSR + LedgerWorkbench)
│   └── api/
│       ├── workbench/                    # GET estado, POST reset
│       ├── workflows/{ap,reconciliation,accruals}/ # Endpoints de los 3 flujos contables
│       ├── hitl/[id]/decision/           # POST aprobación / rechazo HITL
│       └── mcp/route.ts                  # Servidor MCP JSON-RPC 2.0 (GET catálogo / POST RPC)
├── components/                           # Vistas modulares, inspector contable y switcher ES|EN
├── lib/
│   ├── accounting-math.ts                # Motor determinista: cuadre, 3-Way Match, conciliación, devengos, HITL
│   ├── agents/accounting-orchestrator.ts # Orquestación de flujos + nota ejecutiva opcional Gemini
│   ├── i18n/index.ts                     # Diccionarios tipados ES/EN (UI + motor + MCP)
│   ├── mcp/server.ts                     # Registro MCP, Zod schemas, idempotencia y SoD
│   ├── mock-dataset.ts                   # Dataset contable realista SOC01 / MAD01
│   ├── persistence/store.ts              # Persistencia atómica e idempotencia en disco
│   ├── sage-x3/
│   │   ├── config.ts                     # Lectura/validación de variables y estado saneado
│   │   └── connectors.ts                 # Clientes GraphQL, REST, SOAP, Batch GAS + OAuth2/Basic
│   └── __tests__/accounting-engine.test.ts # Suite ejecutable con node:test
├── .env.example                          # Plantilla documentada sin secretos
├── CONTRIBUTING.md                       # Guía de contribución bilingüe
└── README.md                             # Documentación completa bilingüe
```

---

### 3.2. Variables de Entorno (Obligatorias y Opcionales)
Next.js carga automáticamente `.env` y `.env.local` (con prioridad de `.env.local` sobre `.env`).

| Variable | Obligatoria en `mock` | Obligatoria en `sage_x3` | Descripción |
| :--- | :--- | :--- | :--- |
| `DATA_SOURCE_MODE` | No (defecto `mock`) | **Sí** (`sage_x3`) | Cambia entre el dataset local (`mock`) y las llamadas reales al ERP (`sage_x3`). |
| `GEMINI_API_KEY` | No (opcional) | No (opcional) | Solo servidor. Si está configurada con una clave válida de Gemini, añade una nota ejecutiva (`gemini-4-hydrogen`) en el idioma activo sobre asientos ya validados de forma determinista. |
| `APP_URL` | No | Recomendada | URL pública donde se aloja la aplicación. |
| `SAGE_X3_BASE_URL` | No | **Sí** | URL base HTTPS de Syracuse (ej. `https://erp.miempresa.com:8443`). |
| `SAGE_X3_PRIMARY_PROTOCOL` | No (defecto `graphql`) | **Sí** | Conector principal: `graphql`, `rest`, `soap` o `batch`. |
| `SAGE_X3_AUTH_MODE` | No (defecto `oauth2`) | **Sí** | Modo de autenticación hacia Syracuse: `oauth2` o `basic`. |
| `SAGE_X3_DEFAULT_COMPANY` / `_SITE` / `_CURRENCY` | No (`SOC01`/`MAD01`/`EUR`) | **Sí** | Parámetros organizativos por defecto de Sage X3. |
| `SAGE_X3_TECH_USER` | No | **Sí** | Código de usuario técnico mapeado en Sage X3 (`AUS`). |
| `SAGE_X3_AUTO_APPROVE_LIMIT`, `_PRICE_TOLERANCE_PCT`, `_QTY_TOLERANCE_PCT`, `_BANK_FEE_TOLERANCE` | No | Recomendadas | Reglas de umbral HITL y tolerancias contables. |
| `SAGE_X3_TIMEOUT_MS`, `_MAX_RETRIES`, `_ENABLE_FALLBACK_ON_MISSING_CONFIG` | No | Recomendadas | Control de *timeouts* HTTP, reintentos idempotentes y *fallback* seguro. |
| `STATE_SIGNING_SECRET` | No | Opcional (Vercel) | Secreto HMAC-SHA256 para firmar snapshots de sesión entre funciones serverless en despliegues como Vercel (sin base de datos externa). |

---

### 3.3. Comandos Exactos: Instalación, Build, Producción, Linting, Tests y MCP

```bash
# 1. Instalación limpia reproducible (ideal para CI/CD y servidores)
npm ci

# 2. Copiar plantilla de entorno
cp .env.example .env.local

# 3. Verificación estática (ESLint + Next.js rules)
npm run lint

# 4. Compilación de producción (incluye chequeo estricto de TypeScript)
npm run build

# 5. Ejecutar suite de pruebas unitarias e integración (node:test via tsx)
npx --yes tsx --test lib/__tests__/accounting-engine.test.ts

# 6. Arrancar en desarrollo (puerto 3000)
npm run dev

# 7. Arrancar en producción (tras npm run build)
npm run start
```

#### Pruebas directas contra el Servidor MCP (`POST /api/mcp`)
```bash
# Descubrir herramientas y estado del gateway
curl -s "http://localhost:3000/api/mcp?locale=es" | jq .

# Invocar tools/list por JSON-RPC 2.0
curl -s -X POST http://localhost:3000/api/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{"locale":"es"}}' | jq .

# Invocar get_catalogs por JSON-RPC 2.0
curl -s -X POST http://localhost:3000/api/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"get_catalogs","arguments":{"company":"SOC01"},"locale":"es"}}' | jq .
```

---

### 3.4. Arquitectura y Funcionamiento Real del Motor Contable

1. **Motor Contable y de Gobernanza (`lib/accounting-math.ts`)**
   - **Cuadre estricto**: valida `SUM(Debe) == SUM(Haber)` con redondeo decimal controlado por la precisión de la divisa de la sociedad (`roundCurrency`). Cualquier desviación mínima (`0,01`) bloquea la simulación y la contabilización.
   - **Control de periodos fiscales**: verifica la fecha contable contra los periodos vigentes (`OPEN`, `PRE_CLOSE`, `CLOSED`). Los periodos `CLOSED` bloquean simulación y escritura; los periodos `PRE_CLOSE` exigen aprobación HITL obligatoria.
   - **Validación de catálogos maestros**: comprueba que cada cuenta contable, código de IVA y dimensión analítica exista y esté activa en Sage X3, rechazando códigos inexistentes.
   - **Motor 3-Way Match**: compara línea a línea **Factura de Proveedor vs. Pedido de Compra (PO) vs. Albaranes de Recepción**, evaluando desviación porcentual de precio unitario, cantidad recibida y coincidencia de IVA frente a tolerancias configurables.
   - **Motor de Conciliación Bancaria**: empareja movimientos del extracto bancario contra partidas abiertas de subledger (clientes y proveedores), clasificando coincidencia exacta, diferencia por comisión bancaria dentro de tolerancia (cuenta `626000`) o partida no identificada (cuenta transitoria `555000` con escalado HITL).
   - **Motor de Cierre y Devengos (*Accruals*)**: calcula periodificaciones proporcionales por días naturales dentro del periodo objetivo y genera asientos borrador cuadrados (sujetos siempre a revisión HITL por SoD).
   - **Política HITL y SoD**: evalúa umbral de importe automático, discrepancias fuera de tolerancia, cambios recientes/no verificados de IBAN, cuentas restringidas, ventanas de precierre y ajustes manuales de cierre.

2. **Servidor MCP y Tool Gateway (`lib/mcp/server.ts`, `app/api/mcp/route.ts`)**
   - Expone el protocolo **MCP JSON-RPC 2.0** (`initialize`, `tools/list`, `tools/call`) validado con **Zod**.
   - **10 herramientas MCP obligatorias**:
     - Lectura: `get_catalogs`, `get_fiscal_periods`, `get_purchase_orders_and_receipts`, `get_open_items`, `get_bank_transactions`, `get_audit_log`.
     - Escritura y gobernanza: `simulate_journal_entry`, `submit_for_approval`, `approve_or_reject_item`, `post_journal_entry`.
   - **Idempotencia persistente**: cada operación de escritura registra su `idempotencyKey` en el almacén persistente (`lib/persistence/store.ts`, archivo `.data/erp-workbench-state.json`). Ante reintentos, devuelve la respuesta original (`idempotentReplay: true`) y sincroniza el estado vivo de la propuesta sin duplicar asientos ni revertir estados contabilizados.
   - **Bloqueo SoD en `post_journal_entry`**: impide contabilizar directamente cualquier propuesta marcada con `requiresHitl=true` si no existe una aprobación previa (`APPROVED`) en la cola HITL, y bloquea dobles contabilizaciones o envíos de ítems `REJECTED`/`EXCEPTION_FLAGGED`.
   - **Bitácora inmutable de auditoría**: registra cronológicamente cada llamada MCP, validaciones, bloqueos de periodo, claves de idempotencia y decisiones humanas.

3. **Conectores Sage X3 (`lib/sage-x3/config.ts`, `lib/sage-x3/connectors.ts`)**
   - **GraphQL API (Xtrem)** (`executeGraphQLQuery`)
   - **REST Web API Syracuse** (`executeRestRequest`)
   - **SOAP Web Services (`CAdxWebServiceXmlCC`)** (`executeSoapCall`, construcción de sobres XML `wss:save`)
   - **Import/Export & Batch (Modelo `GAS`)** (`buildGasBatchImportPayload`, `executeBatchImportExport`)
   - **Autenticación OAuth 2.0 Client Credentials** (con caché de token en servidor y renovación automática) o **Basic Auth**, con *timeouts* configurables y reintentos exponenciales seguros solo para lecturas o escrituras con `Idempotency-Key`.

4. **Agentes Orquestadores (`lib/agents/accounting-orchestrator.ts`)**
   - `runAccountsPayableWorkflow`, `runBankReconciliationWorkflow`, `runClosingAccrualsWorkflow`.
   - Si `GEMINI_API_KEY` está configurada en el servidor, añade una nota ejecutiva bilingüe (`gemini-4-hydrogen`) en el idioma activo (`es` / `en`) sobre el asiento ya validado de forma determinista.

---

### 3.5. Auditoría de Seguridad Previa a Publicación o Despliegue
Antes de publicar un *fork*, hacer un *push* a un repositorio público o desplegar en un entorno conectado a Sage X3, verifica obligatoriamente esta lista:

1. **Auditoría de `.gitignore`**:
   - Verifica que `.env*` (con excepción de `!.env.example`), `node_modules/`, `.next/` y `*.log` están excluidos en `.gitignore`.
   - **Recomendación para repositorios públicos**: si ejecutas pruebas locales antes de hacer `git push`, evita incluir cambios de prueba en `.data/erp-workbench-state.json` (puedes añadir `.data/` a tu `.gitignore` o restaurar el estado limpio antes de hacer commit).
2. **Cero secretos o credenciales en el código e historial Git**:
   - Nunca guardes claves reales de `GEMINI_API_KEY`, `SAGE_X3_OAUTH_CLIENT_SECRET`, contraseñas de usuario técnico, certificados ni URLs privadas de tu ERP dentro de `.env.example` o del código fuente.
   - Ejecuta una búsqueda rápida antes de publicar:
     ```bash
     git grep -nEI "(AIza|sk-|BEGIN PRIVATE KEY|client_secret|password=)" -- ':!.env.example' ':!README.md' ':!CONTRIBUTING.md'
     ```
   - Si alguna vez se subió un secreto por error al historial de Git, **róta la credencial inmediatamente** y limpia el historial con `git filter-repo` antes de abrir el repositorio al público.
3. **Aislamiento estricto cliente/servidor**:
   - Todas las credenciales (`GEMINI_API_KEY`, `SAGE_X3_OAUTH_CLIENT_SECRET`, `SAGE_X3_BASIC_PASSWORD`) viven únicamente en `process.env` en rutas API de servidor (`/app/api/*`). Nunca uses el prefijo `NEXT_PUBLIC_` para secretos.
   - El endpoint de estado (`getSanitizedSageX3Status`) sanea las URLs y nunca expone tokens ni contraseñas al navegador.
4. **Seguridad en conexión real a Sage X3**:
   - Usa **HTTPS obligatorio** con certificados válidos hacia tu nodo Syracuse / API Gateway.
   - Prefiere **OAuth 2.0 Client Credentials** con *scopes* mínimos (`api.read api.write`) y un usuario técnico (`SAGE_X3_TECH_USER`) dedicado con permisos acotados exclusivamente a los módulos `COMPT`, `ACH` y `TRESO`.

---

### 3.6. Tabla Completa de Sustitución de Valores Fake por Reales

Para pasar de modo prueba (`mock`) a tu entorno real de **Sage X3**, sustituye **únicamente** los valores de prueba indicados en la siguiente tabla (en `.env.local` o en las variables secretas del servidor).

| Clave / Ubicación exacta | Valor *fake* actual | Qué valor real de Sage X3 poner | Cómo obtenerlo en Sage X3 | Obligatorio para modo real |
| :--- | :--- | :--- | :--- | :--- |
| `DATA_SOURCE_MODE` (`.env.local`) | `mock` | `sage_x3` | Configura `sage_x3` cuando todos los campos obligatorios inferiores estén listos. | **Sí** |
| `SAGE_X3_BASE_URL` (`.env.local`) | `https://TODO_SAGE_X3_HOST.example.com` | URL base HTTPS de tu servidor Syracuse (ej. `https://erp.miempresa.com:8443`) | Administración Syracuse → Endpoints / URL de acceso web de Sage X3. | **Sí** |
| `SAGE_X3_PRIMARY_PROTOCOL` (`.env.local`) | `graphql` | `graphql`, `rest`, `soap` o `batch` según el conector principal activo | Define qué protocolo usará el Tool Gateway por defecto. | **Sí** |
| `SAGE_X3_GRAPHQL_ENDPOINT` (`.env.local`) | `https://TODO_SAGE_X3_HOST.example.com/xtrem/graphql` | Endpoint GraphQL de Sage X3 Xtrem / Syracuse | Administración → Web Services → API GraphQL (`.../xtrem/graphql`). | **Sí** (si usas `graphql`) |
| `SAGE_X3_REST_BASE_URL` (`.env.local`) | `https://TODO_SAGE_X3_HOST.example.com/api1/x3/erp/SEED` | URL base REST sustituyendo `SEED` por el nombre real de tu dossier/carpeta X3 | Administración → Endpoints → Nombre del dossier/carpeta X3 (ej. `PROD`, `TEST`). | **Sí** (si usas `rest` o `batch`) |
| `SAGE_X3_SOAP_WSDL_URL` (`.env.local`) | `https://TODO_SAGE_X3_HOST.example.com/soap-wsdl/syracuse/collaboration/syracuse/CAdxWebServiceXmlCC?wsdl` | URL real del WSDL `CAdxWebServiceXmlCC` en Syracuse | Administración → Web Services → Pools SOAP Classic → URL WSDL. | **Sí** (si usas `soap`) |
| `SAGE_X3_SOAP_POOL_ALIAS` (`.env.local`) | `SEED` | Alias del pool SOAP publicado en Syracuse | Administración → Web Services → Configuración de Pool Classic (`Pool Alias`). | **Sí** (si usas `soap`) |
| `SAGE_X3_IMPORT_EXPORT_URL` (`.env.local`) | `https://TODO_SAGE_X3_HOST.example.com/api1/x3/erp/SEED/GAS` | Endpoint REST / Importación de plantilla `GAS` en tu dossier X3 | Parámetros → Uso → Import/Export → Modelo `GAS` + carpeta X3. | **Sí** (si usas `batch` o `GAS`) |
| `SAGE_X3_AUTH_MODE` (`.env.local`) | `oauth2` | `oauth2` (Sage X3 Cloud/Online) o `basic` (entorno on-premise controlado) | Configuración de seguridad de Syracuse (`Authentication providers`). | **Sí** |
| `SAGE_X3_OAUTH_TOKEN_URL` (`.env.local`) | `https://TODO_SAGE_X3_AUTH.example.com/oauth/token` | Endpoint `/oauth/token` del proveedor OAuth2 de Sage X3 | Administración → OAuth2 Clients / Azure AD / Okta / Sage ID vinculado a Syracuse. | **Sí** (si `oauth2`) |
| `SAGE_X3_OAUTH_CLIENT_ID` (`.env.local`) | `TODO_SAGE_X3_CLIENT_ID` | Client ID registrado para la integración contable | Administración → OAuth2 Clients → ID de cliente. | **Sí** (si `oauth2`) |
| `SAGE_X3_OAUTH_CLIENT_SECRET` (`.env.local`) | `TODO_SAGE_X3_CLIENT_SECRET` | Secreto de cliente OAuth2 (solo servidor, nunca en frontend) | Administración → OAuth2 Clients → Secreto generado al registrar la app. | **Sí** (si `oauth2`) |
| `SAGE_X3_OAUTH_SCOPE` (`.env.local`) | `api.read api.write` | Scopes exactos autorizados en tu servidor OAuth2 | Perfil de permisos del cliente OAuth2 en Syracuse / IdP. | No (recomendado) |
| `SAGE_X3_BASIC_USERNAME` (`.env.local`) | `TODO_SAGE_X3_BASIC_USER` | Usuario técnico web service en Sage X3 | Parámetros → Usuarios → Usuarios (`AUS`) con rol de integración. | **Sí** (si `basic`) |
| `SAGE_X3_BASIC_PASSWORD` (`.env.local`) | `TODO_SAGE_X3_BASIC_PASSWORD` | Contraseña del usuario técnico | Credencial asignada al usuario técnico de web services. | **Sí** (si `basic`) |
| `SAGE_X3_TECH_USER` (`.env.local`) | `MOCK_X3_API_USER` | Código de usuario técnico mapeado en Sage X3 (ej. `WS_CONTA`) | Parámetros → Usuarios → Código usuario X3 (`AUS`) con permisos en `COMPT`, `ACH`, `TRESO`. | **Sí** |
| `SAGE_X3_DEFAULT_COMPANY` (`.env.local`) | `SOC01` | Código real de sociedad en Sage X3 (ej. `FR10`, `ES01`) | Datos base → Tablas generales → Sociedades (`GESCPY`). | **Sí** |
| `SAGE_X3_DEFAULT_SITE` (`.env.local`) | `MAD01` | Código real de planta/sitio en Sage X3 (ej. `ES011`) | Datos base → Tablas generales → Plantas (`GESFCY`). | **Sí** |
| `SAGE_X3_DEFAULT_CURRENCY` (`.env.local`) | `EUR` | Divisa contable principal de la sociedad (ISO 4217) | Sociedad (`GESCPY`) → Pestaña Contabilidad → Divisa gestión. | **Sí** |
| `SAGE_X3_LOCALE` (`.env.local`) | `es-ES` | Locale por defecto para llamadas al ERP (`es-ES`, `en-US`, `fr-FR`) | Configuración regional de la sociedad en Syracuse. | No |
| `SAGE_X3_AUTO_APPROVE_LIMIT` (`.env.local`) | `5000` | Umbral máximo de importe bruto para contabilización automática sin HITL | Política interna de control financiero y aprobaciones de la empresa. | No (recomendado) |
| `SAGE_X3_PRICE_TOLERANCE_PCT` (`.env.local`) | `1.5` | Tolerancia % de precio unitario en 3-Way Match | Parametrización compras Sage X3 / Política de tolerancias AP. | No (recomendado) |
| `SAGE_X3_QTY_TOLERANCE_PCT` (`.env.local`) | `2.0` | Tolerancia % de cantidad en 3-Way Match | Parametrización compras Sage X3 / Política de recepciones. | No (recomendado) |
| `SAGE_X3_BANK_FEE_TOLERANCE` (`.env.local`) | `15.00` | Diferencia máxima atribuible a comisiones bancarias en conciliación | Política de tesorería y conciliación bancaria. | No (recomendado) |
| `SAGE_X3_TIMEOUT_MS` / `_MAX_RETRIES` | `12000` / `2` | Timeout HTTP (ms) y número máximo de reintentos idempotentes | Ajustar según latencia de red/VPN hacia tu servidor Syracuse. | No |
| `SAGE_X3_ENABLE_FALLBACK_ON_MISSING_CONFIG` | `false` | Mantener en `false` en producción (solo `true` si deseas fallback a `mock` ante error de config) | Control de seguridad operacional del Tool Gateway. | No |
| `lib/mock-dataset.ts` (`getMockCatalogs`, `getMockFiscalPeriods`, etc.) | Cuentas PGC ejemplo (`400000`, `600000`, `IVA21`, `CC-PROD`, `SOC01`) | En `sage_x3` se obtienen dinámicamente vía `get_catalogs` y `get_fiscal_periods`. Edita `lib/mock-dataset.ts` solo si quieres personalizar las pruebas locales con tu plan contable. | Contabilidad → Plan de cuentas (`GESGAC`), Impuestos (`GESTVT`), Dimensiones (`GESCCE`), Periodos (`GESPER`). | No (solo pruebas locales) |

#### Protocolo de Validación Recomendado antes de Producción
1. **Fase 1 — Pruebas en carpeta `SEED` / `TEST` (Sandbox)**:
   - Apunta `SAGE_X3_REST_BASE_URL` y `SAGE_X3_SOAP_POOL_ALIAS` exclusivamente a tu carpeta **TEST/SEED** (nunca a producción).
   - Cambia `DATA_SOURCE_MODE="sage_x3"` y valida primero las lecturas desde el **Inspector MCP** (`get_catalogs`, `get_fiscal_periods`).
2. **Fase 2 — Simulación y Cola HITL**:
   - Ejecuta un flujo de Cuentas a Pagar y verifica que la plantilla `GAS` (o subprograma SOAP / mutación GraphQL) coincide con los campos obligatorios de tu legislación contable (`GACCENTRY` / `GACCENTRYD`).
   - Comprueba en **Auditoría y Conectores** que las claves `idempotencyKey` evitan duplicados ante reintentos.
3. **Fase 3 — Paso a Producción**:
   - Actualiza el dossier/carpeta de `SEED` a tu dossier productivo y ajusta `SAGE_X3_AUTO_APPROVE_LIMIT` de forma conservadora (ej. `500` o `0` la primera semana) para supervisar cada asiento en la **Cola HITL** antes de habilitar la contabilización automática.

---

## 4. Manual Operativo Detallado y Reglas de Gobernanza (ES)

### Escenarios de Prueba Incluidos en Modo `mock`
- **Cuentas a Pagar (AP / 3-Way Match)**:
  - `FAC-2026-0141` (`1.754,50 €`): coincidencia exacta con `PO-2026-0891` y recepción `REC-2026-1101` → simula, valida y **contabiliza automáticamente** (`POSTED`).
  - `FAC-2026-0142` (`2.826,56 €`): desviación de precio `+0,69%` dentro de tolerancia (`<= 1,5%`) → **contabiliza automáticamente**.
  - `FAC-2026-0143` (`9.776,80 €`): desviación de cantidad (4 facturadas vs. 3 recibidas), precio fuera de tolerancia, importe > `5.000 €` y proveedor con cambio reciente de IBAN sin verificar → **escala obligatoriamente a Cola HITL**.
  - `FAC-2026-0144` (`8.712,00 €`): imputada al periodo `2026-11` (`PRE_CLOSE`) y superior al umbral → **escala obligatoriamente a Cola HITL**.
- **Conciliación Bancaria (`EXT-2026-12-BBVA`)**:
  - `BTX-2026-901` (`4.840,00 €`): emparejamiento exacto con `FV-2026-0982` → **conciliado automáticamente** y partida abierta cerrada.
  - `BTX-2026-902` (`6.238,50 €`): diferencia de `11,50 €` frente a `FV-2026-0995` (`6.250,00 €`), imputada a comisiones (`626000`) → **derivado a Cola HITL**.
  - `BTX-2026-903` (`-1.950,00 €`): cargo no identificado → propuesto a cuenta transitoria restringida `555000` y **derivado a Cola HITL**.
- **Cierre y Devengos**:
  - Periodo `2026-10` (`CLOSED`): bloqueo explícito de simulación y contabilización con registro en auditoría.
  - Periodos `2026-11` (`PRE_CLOSE`) y `2026-12` (`OPEN`): prorrateo diario exacto, asiento borrador cuadrado (`SUM(Debe) == SUM(Haber)`) y envío obligatorio a Cola HITL.
- **Cola HITL y Auditoría**:
  - Aprobación (`APPROVED` → `post_journal_entry` → asiento `X3-...`), rechazo obligatorio con motivo (`>= 5` caracteres), prevención de doble contabilización y consulta/invocación directa vía **Inspector MCP**.

---
---

# 🇬🇧 PART II — ENGLISH

## 1. Public Repository, Try-It-Now & Call for Contributions

**Sage X3 MCP Agent** is now a **public repository**. It is a full-featured, bilingual (`ES | EN`) accounting automation platform for **Sage X3** (Accounts Payable / 3-Way Match, Bank & Subledger Reconciliation, and Period Close / Accruals) powered by a typed **MCP (Model Context Protocol)** server, a deterministic accounting & compliance engine, and a strict **Segregation of Duties (SoD) + Human-in-the-Loop (HITL)** approval workflow.

### Try it immediately with zero Sage X3 server and zero risk
You do not need access to a live ERP environment or advanced programming skills to test the platform:
- It starts out of the box in **simulation mode (`DATA_SOURCE_MODE=mock`)** with a realistic accounting dataset (Company `SOC01` · *Iberia Industrial S.A.*, Site `MAD01`, supplier invoices, purchase orders, goods receipts, BBVA bank statement, open items, and Open / Pre-Close / Closed fiscal periods).
- Nothing leaves your computer or touches production records while `DATA_SOURCE_MODE` is set to `mock`.

### We welcome community contributions and improvement proposals!
We warmly invite **accountants, financial controllers, Sage X3 functional consultants, ERP architects, and software engineers** to help improve the project:
- **Accounting or ERP functional background?** Propose new tax/accounting rules, regional compliance checks, 3-Way Match scenarios, ES/EN terminology refinements, or UX improvements by opening an *Issue*.
- **Developer or ERP integration engineer?** Submit improvements via *commits* in *Pull Requests*: extended Sage X3 GraphQL/REST/SOAP/`GAS` adapters, automated tests, additional languages, or UI enhancements.

#### Simple Collaboration Workflow
1. **Fork** the repository on GitHub.
2. Create a descriptive branch (`git checkout -b feat/my-improvement`).
3. Test your changes in `mock` mode and run the test suite (`npx --yes tsx --test lib/__tests__/accounting-engine.test.ts`).
4. Make a clear **commit** and open a **Pull Request** explaining what changed. See [`CONTRIBUTING.md`](./CONTRIBUTING.md) for details.

---

## 2. Step-by-Step Installation Guide for NON-IT Users

*(Designed for accountants, finance managers, auditors, Sage X3 functional consultants, and business users with no programming background).*

### Before you start: 4 basic concepts in plain English
1. **Terminal / Command Prompt**: A simple text window where you type short instructions for your computer (called *Command Prompt* or *Terminal* on Windows, and *Terminal* on Mac). You will only need to copy and paste 4 short commands.
2. **Download ZIP vs. Clone**: "Download ZIP" downloads a normal compressed folder from the website. "Clone" does the same thing using a command. If you don't use Git, **just use Download ZIP**.
3. **`.env` file**: A plain-text settings file that turns application options on or off (for instance, keeping the app in safe practice mode).
4. **`mock` mode (risk-free test mode)**: Means the app uses a realistic fictional demo company stored locally on your machine. You can test, approve, reject, and experiment freely without affecting any live ERP system.

---

### Step 0 — What you need before starting
You need a computer (Windows, macOS, or Linux) with internet access and **one free program** called **Node.js** (the engine that runs this web application locally).

1. **Check in 10 seconds whether Node.js is already installed**:
   - Open your Terminal (on Windows press the `Windows` key, type `cmd`, and press `Enter`; on Mac press `Cmd + Space`, type `Terminal`, and press `Enter`).
   - Type the following and press `Enter`:
     ```bash
     node -v
     ```
   - If you see something like `v20.x.x` or `v22.x.x`, you already have it! Check `npm -v` as well (it should print a version number like `10.x.x`) and skip to **Step 1**.
   - If it says *"not recognized"* or *"command not found"*:
2. **Install Node.js (LTS version recommended)**:
   - Go to [https://nodejs.org/](https://nodejs.org/) and click the green **LTS** download button (v20 or v22).
   - Run the installer and click **Next** through the default options until finished.
   - **Important**: After installation finishes, close any open Terminal window and open a fresh one so your computer picks up the new program.

---

### Step 1 — Get the project and open its folder in your Terminal

#### Option A (Easiest, no Git needed): Download ZIP
1. On the GitHub repository page, click the green **`<> Code`** button and choose **`Download ZIP`**.
2. Open your *Downloads* folder and extract/unzip the file (right-click → *Extract All...* on Windows, or double-click on Mac).
3. Open the extracted folder (you should see files like `README.md` and `package.json` inside).

#### Option B (If you use Git): Clone the repository
```bash
git clone https://github.com/<your-username>/sage-x3-mcp-agent.git
cd sage-x3-mcp-agent
```

#### How to open the Terminal directly inside that folder
- **On Windows 10/11**:
  - Open the project folder in File Explorer.
  - Click the top address bar (showing the folder path), type **`cmd`**, and press **`Enter`**. The Command Prompt opens directly inside the project folder.
  - *(Alternative: hold `Shift + right-click` on empty space inside the folder → "Open in Terminal").*
- **On macOS**:
  - Right-click the project folder (from its parent folder) → *Services* → **New Terminal at Folder**.
  - *(Or open Terminal, type `cd ` with a trailing space, drag and drop the project folder onto the Terminal window, and press `Enter`).*
- **On Linux**:
  - Right-click inside the folder → **Open in Terminal** (or press `F4` in KDE/Dolphin).

---

### Step 2 — Set up the risk-free test configuration (`.env`)
The project includes a safe template called `.env.example`. Let's copy it to `.env` so the app runs in safe simulation (`mock`) mode.

- **Quick command option** (type the line matching your computer and press `Enter`):
  - **Windows (CMD)**:
    ```cmd
    copy .env.example .env
    ```
  - **Mac / Linux / Windows PowerShell**:
    ```bash
    cp .env.example .env
    ```
- **Visual option (no commands)**:
  - Duplicate `.env.example` inside the same folder and rename the copy to `.env` (make sure Windows does not add `.txt` at the end).
- **Safety check**: If you open `.env` in Notepad / TextEdit, confirm it contains:
  ```env
  DATA_SOURCE_MODE="mock"
  ```
  This guarantees 100% offline/local demo data. *(Note: `GEMINI_API_KEY` starts with a placeholder value; you do not need an AI key to test any of the accounting workflows).*

---

### Step 3 — Install and start the app in two commands
In the Terminal window open inside the project folder, run these two commands **one after the other**:

1. **Install required packages** (takes ~30–60 seconds the first time):
   ```bash
   npm install
   ```
2. **Start the application**:
   ```bash
   npm run dev
   ```

Once the Terminal shows `Ready in ...` and `http://localhost:3000`:
- Open your web browser (Chrome, Edge, Firefox, or Safari).
- Navigate to **[http://localhost:3000](http://localhost:3000)**.
- Use the **`ES | EN`** switch in the top-right header to toggle seamlessly between English and Spanish.

---

### Step 4 — Guided 5-minute walkthrough for NON-IT users
Inside **Sage X3 MCP Agent**, try these scenarios right away:

1. **Accounts Payable & 3-Way Match**:
   - In the **Accounts Payable** tab, click **Run workflow** on **`FAC-2026-0141`** (`€1,754.50`). It matches Invoice + Purchase Order + Goods Receipt, verifies balanced Debit/Credit lines, and posts automatically (`Posted`).
   - Now click **Run workflow** on **`FAC-2026-0143`** (`€9,776.80`). The governance engine **blocks auto-posting** and routes it to **Pending HITL**, listing 4 exact exceptions: quantity mismatch (4 invoiced vs. 3 received), unit price above tolerance, gross total above `€5,000`, and an unverified recent supplier IBAN change.
2. **Bank & Subledger Reconciliation**:
   - Open the **Bank Reconciliation** tab.
   - Click **Reconcile** on **`BTX-2026-901`** (`€4,840.00`): exact match with `FV-2026-0982` → reconciled automatically and open item closed.
   - Click **Reconcile** on **`BTX-2026-902`** (`€6,238.50`): detects an `€11.50` bank fee vs. invoice `€6,250.00`, proposes expense account `626000`, and routes to HITL.
3. **Period Close & Accruals (and closed-period protection)**:
   - Open **Closing & Accruals**.
   - Change **Target period** to **`2026-10 (Closed)`** and click **Calculate accrual**: the engine blocks the operation with an explicit ERP policy error.
   - Switch back to **`2026-12 (Open)`** and click **Calculate accrual**: calculates exact daily proration, builds a balanced draft journal entry, and submits it to the HITL Queue.
4. **HITL Queue (Approve or Reject with traceability)**:
   - Go to **HITL Queue**, select a pending item, inspect the escalation reasons and Debit/Credit table, and enter your reviewer ID (e.g., `john.doe`).
   - Click **Reject proposal** without a reason to verify mandatory justification (`>= 5` characters), or enter a clear reason to reject.
   - Pick another pending item and click **Approve & post to Sage X3** to generate the ERP journal entry number (`X3-...`).
5. **Audit Trail & Demo Reset**:
   - Open **Audit & Connectors** to review every logged MCP call, idempotency key, and human decision.
   - Click **Reset demo** in the header anytime to restore the clean initial dataset.

---

### Quick Troubleshooting for NON-IT Users
- **"Port 3000 is already in use"**: Another app is using port 3000. Close other terminal windows or run on another port with `PORT=3001 npm run dev` (Windows CMD: `set PORT=3001 && npm run dev`) and visit `http://localhost:3001`.
- **`npm install` fails**:
  1. Check your internet connection.
  2. If you just installed Node.js, **close and reopen your Terminal** before running `npm`.
  3. Run `npm cache clean --force`, delete the `node_modules` folder if partially created, and run `npm install` again.
- **How to stop the application**: Return to the Terminal window and press **`Ctrl + C`** (on Windows, if prompted `Terminate batch job (Y/N)?`, press `Y` and `Enter`).
- **Browser page does not load**: Confirm the Terminal window is still open and shows `Ready`. If behind a corporate VPN/proxy, try `http://127.0.0.1:3000` instead of `localhost:3000`.

---

## 3. Technical Installation, Security & Sage X3 Connection Guide for IT Users

*(For software engineers, system administrators, Sage X3 architects, and DevOps teams).*

### 3.1. Technical Requirements, Stack & Project Structure
- **Runtime**: Node.js `>= 20.x LTS` (recommended `v20` or `v22`; Next.js `15.4.9`, React `19.2.1`, TypeScript `5.9.3`, Zod `4.6.7`, `@google/genai ^2.4.0`, Tailwind CSS v4).
- **Package Manager**: `npm`.
- **Default Port**: `3000` (`http://localhost:3000`, configurable via `PORT`).
- **Local State Store**: `.data/erp-workbench-state.json` (`lib/persistence/store.ts`), with automatic in-memory fallback on read-only/ephemeral filesystems.

#### Directory Tree
```text
├── app/
│   ├── layout.tsx & globals.css          # Root layout with I18nProvider and Tailwind v4
│   ├── page.tsx                          # App entry point (SSR + LedgerWorkbench)
│   └── api/
│       ├── workbench/                    # GET workbench state, POST demo reset
│       ├── workflows/{ap,reconciliation,accruals}/ # Workflow API endpoints
│       ├── hitl/[id]/decision/           # POST HITL approve / reject decision
│       └── mcp/route.ts                  # MCP JSON-RPC 2.0 server (GET catalog / POST RPC)
├── components/                           # Modular views, proposal inspector, ES|EN switcher
├── lib/
│   ├── accounting-math.ts                # Deterministic engine: balance, 3-Way Match, recon, accruals, HITL
│   ├── agents/accounting-orchestrator.ts # Agent workflows + optional Gemini executive summary
│   ├── i18n/index.ts                     # Typed ES/EN dictionaries (UI + math engine + MCP)
│   ├── mcp/server.ts                     # MCP tool registry, Zod schemas, idempotency, SoD
│   ├── mock-dataset.ts                   # Realistic mock ERP dataset (SOC01 / MAD01)
│   ├── persistence/store.ts              # Atomic disk persistence & idempotency registry
│   ├── sage-x3/
│   │   ├── config.ts                     # Env var loader & sanitized status builder
│   │   └── connectors.ts                 # GraphQL, REST, SOAP, Batch GAS clients + OAuth2/Basic
│   └── __tests__/accounting-engine.test.ts # Executable node:test suite
├── .env.example                          # Secret-free documented env template
├── CONTRIBUTING.md                       # Bilingual contribution guidelines
└── README.md                             # Bilingual documentation
```

---

### 3.2. Environment Variables (Required & Optional)
Next.js loads `.env` and `.env.local` automatically (`.env.local` overrides `.env`).

| Variable | Required in `mock` | Required in `sage_x3` | Purpose |
| :--- | :--- | :--- | :--- |
| `DATA_SOURCE_MODE` | No (default `mock`) | **Yes** (`sage_x3`) | Switches between local realistic dataset (`mock`) and live Sage X3 adapters (`sage_x3`). |
| `GEMINI_API_KEY` | No (optional) | No (optional) | Server-only. When set, appends a bilingual executive note (`gemini-4-hydrogen`) to already-validated journal proposals. |
| `APP_URL` | No | Recommended | Public hosting URL of the application. |
| `SAGE_X3_BASE_URL` | No | **Yes** | HTTPS base URL of your Syracuse server (e.g., `https://erp.mycompany.com:8443`). |
| `SAGE_X3_PRIMARY_PROTOCOL` | No (default `graphql`) | **Yes** | Active primary connector: `graphql`, `rest`, `soap`, or `batch`. |
| `SAGE_X3_AUTH_MODE` | No (default `oauth2`) | **Yes** | Syracuse authentication mode: `oauth2` or `basic`. |
| `SAGE_X3_DEFAULT_COMPANY` / `_SITE` / `_CURRENCY` | No (`SOC01`/`MAD01`/`EUR`) | **Yes** | Default Sage X3 company, site, and functional currency. |
| `SAGE_X3_TECH_USER` | No | **Yes** | Mapped Sage X3 technical user code (`AUS`). |
| `SAGE_X3_AUTO_APPROVE_LIMIT`, `_PRICE_TOLERANCE_PCT`, `_QTY_TOLERANCE_PCT`, `_BANK_FEE_TOLERANCE` | No | Recommended | Governance thresholds and matching tolerances. |
| `SAGE_X3_TIMEOUT_MS`, `_MAX_RETRIES`, `_ENABLE_FALLBACK_ON_MISSING_CONFIG` | No | Recommended | HTTP timeout, idempotent retries, and strict missing-config behavior. |
| `STATE_SIGNING_SECRET` | No | Optional (Vercel) | HMAC-SHA256 secret used to sign session state snapshots across stateless serverless functions (e.g., Vercel without an external DB). |

---

### 3.3. Clean Install, Build, Production Start, Lint, Tests & MCP Verification

```bash
# 1. Clean reproducible install (CI/CD & production)
npm ci

# 2. Copy environment template
cp .env.example .env.local

# 3. Static checks (ESLint + Next.js rules)
npm run lint

# 4. Production build (includes strict TypeScript check)
npm run build

# 5. Run automated unit & end-to-end engine tests (node:test via tsx)
npx --yes tsx --test lib/__tests__/accounting-engine.test.ts

# 6. Start development server (port 3000)
npm run dev

# 7. Start production server (after npm run build)
npm run start
```

#### Direct MCP Server Verification (`POST /api/mcp`)
```bash
# Discover MCP tool catalog and gateway status
curl -s "http://localhost:3000/api/mcp?locale=en" | jq .

# Call tools/list over JSON-RPC 2.0
curl -s -X POST http://localhost:3000/api/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{"locale":"en"}}' | jq .

# Call get_catalogs over JSON-RPC 2.0
curl -s -X POST http://localhost:3000/api/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"get_catalogs","arguments":{"company":"SOC01"},"locale":"en"}}' | jq .
```

---

### 3.4. Core Architecture & Accounting Governance Engine

1. **Accounting & Governance Engine (`lib/accounting-math.ts`)**
   - **Strict Debit/Credit Balance**: enforces `SUM(Debit) == SUM(Credit)` using currency-precision rounding (`roundCurrency`). Even a `0.01` imbalance blocks simulation and posting.
   - **Fiscal Period Enforcement**: validates accounting dates against `OPEN`, `PRE_CLOSE`, and `CLOSED` periods. `CLOSED` periods reject both simulation and posting; `PRE_CLOSE` periods mandate HITL approval.
   - **Master Catalog Verification**: validates that every account code, tax/VAT code, and analytical dimension exists and is active in Sage X3.
   - **3-Way Match Engine**: compares **Supplier Invoice vs. Purchase Order (PO) vs. Goods Receipts** line by line, checking unit price variance %, received quantity, and VAT code against configurable tolerances.
   - **Bank & Subledger Reconciliation**: matches bank statement lines against open AR/AP items, handling exact matches, bank fee differences within tolerance (account `626000`), and unidentified items (restricted suspense account `555000` with mandatory HITL).
   - **Period Close & Accruals Engine**: computes calendar-day proration within the target period and generates balanced draft journal entries (always routed to HITL under SoD).
   - **HITL & SoD Policy**: triggers mandatory human review for amount thresholds, tolerance breaches, recent unverified supplier IBAN changes, restricted accounts, pre-close windows, and manual closing accruals.

2. **MCP Server & Tool Gateway (`lib/mcp/server.ts`, `app/api/mcp/route.ts`)**
   - Exposes **MCP JSON-RPC 2.0** (`initialize`, `tools/list`, `tools/call`) validated with **Zod**.
   - **10 Typed MCP Tools**:
     - Read: `get_catalogs`, `get_fiscal_periods`, `get_purchase_orders_and_receipts`, `get_open_items`, `get_bank_transactions`, `get_audit_log`.
     - Write & Governance: `simulate_journal_entry`, `submit_for_approval`, `approve_or_reject_item`, `post_journal_entry`.
   - **Persistent Idempotency**: every write operation stores its `idempotencyKey` in `.data/erp-workbench-state.json`. Retries return `idempotentReplay: true` and synchronize live proposal status without duplicating entries or reverting posted statuses.
   - **SoD Guard in `post_journal_entry`**: rejects direct posting of any `requiresHitl=true` proposal lacking prior `APPROVED` HITL sign-off, and prevents double-posting or submitting `REJECTED`/`EXCEPTION_FLAGGED` items.
   - **Immutable Audit Trail**: logs every MCP invocation, period block, validation result, idempotency key, and human decision.

3. **Sage X3 Protocol Connectors (`lib/sage-x3/config.ts`, `lib/sage-x3/connectors.ts`)**
   - **GraphQL API (Xtrem)** (`executeGraphQLQuery`)
   - **REST Web API Syracuse** (`executeRestRequest`)
   - **SOAP Web Services (`CAdxWebServiceXmlCC`)** (`executeSoapCall`, `wss:save` XML envelope builder)
   - **Import/Export & Batch (`GAS` Template)** (`buildGasBatchImportPayload`, `executeBatchImportExport`)
   - **Authentication**: server-side **OAuth 2.0 Client Credentials** (token cache + refresh) or **Basic Auth**, with configurable timeouts and safe exponential retries for reads or `Idempotency-Key` writes.

---

### 3.5. Pre-Publication & Deployment Security Audit
Before making a fork public, pushing commits, or connecting a live Sage X3 tenant, complete this checklist:

1. **Audit `.gitignore`**:
   - Confirm `.env*` (except `!.env.example`), `node_modules/`, `.next/`, and `*.log` remain ignored.
   - **Public-repo tip**: if you tested locally before committing, reset or exclude `.data/erp-workbench-state.json` (or add `.data/` to `.gitignore`) so temporary local test artifacts are not pushed.
2. **Verify zero secrets in source code or Git history**:
   - Never place real `GEMINI_API_KEY`, `SAGE_X3_OAUTH_CLIENT_SECRET`, technical passwords, private certificates, or internal ERP hostnames in `.env.example` or source files.
   - Run a quick secret scan before publishing:
     ```bash
     git grep -nEI "(AIza|sk-|BEGIN PRIVATE KEY|client_secret|password=)" -- ':!.env.example' ':!README.md' ':!CONTRIBUTING.md'
     ```
   - If a secret was ever committed to Git history, **rotate the credential immediately** and rewrite history with `git filter-repo` before opening the repository publicly.
3. **Server-Side Secret Isolation**:
   - Secrets (`GEMINI_API_KEY`, `SAGE_X3_OAUTH_CLIENT_SECRET`, `SAGE_X3_BASIC_PASSWORD`) are read strictly on the server via `process.env` inside `/app/api/*`. Never prefix secrets with `NEXT_PUBLIC_`.
   - `getSanitizedSageX3Status` strips credentials and secrets before sending status previews to the browser.
4. **Live Sage X3 Hardening**:
   - Enforce valid **HTTPS/TLS** certificates to Syracuse / API Gateway.
   - Prefer **OAuth 2.0 Client Credentials** with least-privilege scopes (`api.read api.write`) and a dedicated `SAGE_X3_TECH_USER` restricted to `COMPT`, `ACH`, and `TRESO`.

---

### 3.6. Complete Fake-to-Real Substitution Table

To switch from simulation (`mock`) to your live **Sage X3** environment, replace **only** the placeholder values listed below (in `.env.local` or your server secret manager).

| Exact Key / Location | Current *Fake* Value | Real Sage X3 Value to Provide | Where to Find It in Sage X3 | Required for Live Mode |
| :--- | :--- | :--- | :--- | :--- |
| `DATA_SOURCE_MODE` (`.env.local`) | `mock` | `sage_x3` | Set to `sage_x3` once all required fields below are configured. | **Yes** |
| `SAGE_X3_BASE_URL` (`.env.local`) | `https://TODO_SAGE_X3_HOST.example.com` | Base HTTPS URL of your Syracuse server (e.g., `https://erp.mycompany.com:8443`) | Syracuse Administration → Endpoints / Web access URL. | **Yes** |
| `SAGE_X3_PRIMARY_PROTOCOL` (`.env.local`) | `graphql` | `graphql`, `rest`, `soap`, or `batch` | Active primary protocol used by the Tool Gateway. | **Yes** |
| `SAGE_X3_GRAPHQL_ENDPOINT` (`.env.local`) | `https://TODO_SAGE_X3_HOST.example.com/xtrem/graphql` | Sage X3 Xtrem / Syracuse GraphQL endpoint | Administration → Web Services → GraphQL API (`.../xtrem/graphql`). | **Yes** (if `graphql`) |
| `SAGE_X3_REST_BASE_URL` (`.env.local`) | `https://TODO_SAGE_X3_HOST.example.com/api1/x3/erp/SEED` | REST base URL replacing `SEED` with your real X3 Folder name | Administration → Endpoints → Folder name (e.g., `PROD`, `TEST`). | **Yes** (if `rest` or `batch`) |
| `SAGE_X3_SOAP_WSDL_URL` (`.env.local`) | `https://TODO_SAGE_X3_HOST.example.com/soap-wsdl/syracuse/collaboration/syracuse/CAdxWebServiceXmlCC?wsdl` | Live `CAdxWebServiceXmlCC` WSDL URL on Syracuse | Administration → Web Services → Classic SOAP Pools → WSDL URL. | **Yes** (if `soap`) |
| `SAGE_X3_SOAP_POOL_ALIAS` (`.env.local`) | `SEED` | Published SOAP pool alias in Syracuse | Administration → Web Services → Classic Pool Configuration (`Pool Alias`). | **Yes** (if `soap`) |
| `SAGE_X3_IMPORT_EXPORT_URL` (`.env.local`) | `https://TODO_SAGE_X3_HOST.example.com/api1/x3/erp/SEED/GAS` | REST / Batch import endpoint for the `GAS` template in your X3 folder | Setup → Usage → Imports/Exports → `GAS` template + X3 folder. | **Yes** (if `batch` or `GAS`) |
| `SAGE_X3_AUTH_MODE` (`.env.local`) | `oauth2` | `oauth2` (Sage X3 Cloud/Online) or `basic` (controlled on-premise) | Syracuse Security → Authentication providers. | **Yes** |
| `SAGE_X3_OAUTH_TOKEN_URL` (`.env.local`) | `https://TODO_SAGE_X3_AUTH.example.com/oauth/token` | `/oauth/token` endpoint of your Sage X3 OAuth2 provider | Administration → OAuth2 Clients / Azure AD / Okta / Sage ID linked to Syracuse. | **Yes** (if `oauth2`) |
| `SAGE_X3_OAUTH_CLIENT_ID` (`.env.local`) | `TODO_SAGE_X3_CLIENT_ID` | Registered OAuth2 Client ID | Administration → OAuth2 Clients → Client ID. | **Yes** (if `oauth2`) |
| `SAGE_X3_OAUTH_CLIENT_SECRET` (`.env.local`) | `TODO_SAGE_X3_CLIENT_SECRET` | OAuth2 Client Secret (server-side only, never exposed to UI) | Administration → OAuth2 Clients → Generated client secret. | **Yes** (if `oauth2`) |
| `SAGE_X3_OAUTH_SCOPE` (`.env.local`) | `api.read api.write` | Exact scopes granted by your OAuth2 authorization server | OAuth2 client permission profile in Syracuse / IdP. | No (recommended) |
| `SAGE_X3_BASIC_USERNAME` (`.env.local`) | `TODO_SAGE_X3_BASIC_USER` | Technical web-service username in Sage X3 | Setup → Users → Users (`AUS`) with integration role. | **Yes** (if `basic`) |
| `SAGE_X3_BASIC_PASSWORD` (`.env.local`) | `TODO_SAGE_X3_BASIC_PASSWORD` | Technical user password | Credential assigned to the web-service user. | **Yes** (if `basic`) |
| `SAGE_X3_TECH_USER` (`.env.local`) | `MOCK_X3_API_USER` | Mapped X3 technical user code (e.g., `WS_ACCTG`) | Setup → Users → X3 User Code (`AUS`) authorized for `COMPT`, `ACH`, `TRESO`. | **Yes** |
| `SAGE_X3_DEFAULT_COMPANY` (`.env.local`) | `SOC01` | Live Sage X3 company code (e.g., `US10`, `FR10`, `ES01`) | Common Data → General Tables → Companies (`GESCPY`). | **Yes** |
| `SAGE_X3_DEFAULT_SITE` (`.env.local`) | `MAD01` | Live Sage X3 site/plant code (e.g., `US011`) | Common Data → General Tables → Sites (`GESFCY`). | **Yes** |
| `SAGE_X3_DEFAULT_CURRENCY` (`.env.local`) | `EUR` | Primary company ledger currency (ISO 4217) | Company (`GESCPY`) → Accounting tab → Management currency. | **Yes** |
| `SAGE_X3_LOCALE` (`.env.local`) | `es-ES` | Default ERP request locale (`es-ES`, `en-US`, `fr-FR`) | Company regional settings in Syracuse. | No |
| `SAGE_X3_AUTO_APPROVE_LIMIT` (`.env.local`) | `5000` | Maximum gross amount eligible for auto-posting without HITL | Corporate financial control & approval matrix. | No (recommended) |
| `SAGE_X3_PRICE_TOLERANCE_PCT` (`.env.local`) | `1.5` | Unit price % tolerance in 3-Way Match | Sage X3 Purchasing setup / AP tolerance policy. | No (recommended) |
| `SAGE_X3_QTY_TOLERANCE_PCT` (`.env.local`) | `2.0` | Received quantity % tolerance in 3-Way Match | Sage X3 Purchasing setup / Receiving policy. | No (recommended) |
| `SAGE_X3_BANK_FEE_TOLERANCE` (`.env.local`) | `15.00` | Max variance attributed to bank fees during reconciliation | Treasury & bank reconciliation policy. | No (recommended) |
| `SAGE_X3_TIMEOUT_MS` / `_MAX_RETRIES` | `12000` / `2` | HTTP timeout (ms) and max idempotent retries | Tune according to VPN/network latency to Syracuse. | No |
| `SAGE_X3_ENABLE_FALLBACK_ON_MISSING_CONFIG` | `false` | Keep `false` in production (only `true` to fall back to `mock` on config error) | Operational safety control in Tool Gateway. | No |
| `lib/mock-dataset.ts` (`getMockCatalogs`, `getMockFiscalPeriods`, etc.) | Sample accounts (`400000`, `600000`, `IVA21`, `CC-PROD`, `SOC01`) | In `sage_x3` mode, fetched dynamically via `get_catalogs` & `get_fiscal_periods`. Edit `lib/mock-dataset.ts` only to customize local mock tests to your chart of accounts. | Financials → Chart of Accounts (`GESGAC`), Taxes (`GESTVT`), Dimensions (`GESCCE`), Periods (`GESPER`). | No (local testing only) |

#### Recommended Rollout Protocol Before Production
1. **Phase 1 — Sandbox (`SEED` / `TEST` Folder)**:
   - Point `SAGE_X3_REST_BASE_URL` and `SAGE_X3_SOAP_POOL_ALIAS` strictly to your **TEST/SEED** folder (never production).
   - Set `DATA_SOURCE_MODE="sage_x3"` and test read tools first from the **MCP Inspector** (`get_catalogs`, `get_fiscal_periods`).
2. **Phase 2 — Simulation & HITL Verification**:
   - Run an Accounts Payable flow and confirm the `GAS` template (or SOAP subprogram / GraphQL mutation) matches your legislation's mandatory fields (`GACCENTRY` / `GACCENTRYD`).
   - Verify in **Audit & Connectors** that `idempotencyKey` prevents duplicate entries across retries.
3. **Phase 3 — Production Cutover**:
   - Switch folder references from `SEED` to your production folder and set a conservative `SAGE_X3_AUTO_APPROVE_LIMIT` (e.g., `500` or `0` during week 1) so every journal entry is reviewed in the **HITL Queue** before enabling automated posting.

---

## 4. Detailed Operational Manual & Accounting Governance Rules (EN)

### Built-In `mock` Test Scenarios
- **Accounts Payable (AP / 3-Way Match)**:
  - `FAC-2026-0141` (`€1,754.50`): exact match with `PO-2026-0891` and receipt `REC-2026-1101` → simulates, validates, and **auto-posts** (`POSTED`).
  - `FAC-2026-0142` (`€2,826.56`): `+0.69%` price delta within tolerance (`<= 1.5%`) → **auto-posts**.
  - `FAC-2026-0143` (`€9,776.80`): quantity mismatch (4 invoiced vs. 3 received), price out of tolerance, gross total > `€5,000`, and unverified recent IBAN change → **mandatory HITL escalation**.
  - `FAC-2026-0144` (`€8,712.00`): posted to `2026-11` (`PRE_CLOSE`) and above threshold → **mandatory HITL escalation**.
- **Bank Reconciliation (`EXT-2026-12-BBVA`)**:
  - `BTX-2026-901` (`€4,840.00`): exact match with `FV-2026-0982` → **auto-reconciled** and open item settled.
  - `BTX-2026-902` (`€6,238.50`): `€11.50` variance vs. `FV-2026-0995` (`€6,250.00`), booked to bank fees (`626000`) → **routed to HITL Queue**.
  - `BTX-2026-903` (`-€1,950.00`): unidentified debit → proposed to restricted suspense account `555000` and **routed to HITL Queue**.
- **Period Close & Accruals**:
  - Period `2026-10` (`CLOSED`): simulation and posting explicitly blocked and logged in audit trail.
  - Periods `2026-11` (`PRE_CLOSE`) and `2026-12` (`OPEN`): exact daily proration, balanced draft entry (`SUM(Debit) == SUM(Credit)`), and mandatory HITL routing.
- **HITL Queue & Audit Trail**:
  - Approve (`APPROVED` → `post_journal_entry` → ERP voucher `X3-...`), reject with mandatory justification (`>= 5` chars), prevent double-posting, and inspect/invoke MCP tools live via the **MCP Inspector**.
