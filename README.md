# Sage X3 LedgerPilot — Automatización Contable, Servidor MCP y Gobernanza HITL

Plataforma operativa lista para producción que automatiza procesos contables críticos sobre **Sage X3** mediante un servidor **MCP (Model Context Protocol)** tipado, un motor determinista de validación contable y fiscal, conectores duales (`mock` / `sage_x3`) y un flujo estricto de **Segregación de Funciones (SoD) y Human-in-the-Loop (HITL)**.

---

## 1. Arquitectura y Funcionamiento Real

### Componentes principales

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
   - **Idempotencia persistente**: cada operación de escritura registra su `idempotencyKey` en el almacén persistente (`lib/persistence/store.ts`, archivo `.data/erp-workbench-state.json`). Ante reintentos, devuelve la respuesta original (`idempotentReplay: true`) sin duplicar propuestas ni asientos.
   - **Bloqueo SoD en `post_journal_entry`**: impide contabilizar directamente cualquier propuesta marcada con `requiresHitl=true` si no existe una aprobación previa (`APPROVED`) en la cola HITL.
   - **Bitácora inmutable de auditoría**: registra cronológicamente cada llamada MCP, validaciones, claves de idempotencia y decisiones humanas.

3. **Conectores Sage X3 (`lib/sage-x3/config.ts`, `lib/sage-x3/connectors.ts`)**
   - **GraphQL API (Xtrem)** (`executeGraphQLQuery`)
   - **REST Web API Syracuse** (`executeRestRequest`)
   - **SOAP Web Services (`CAdxWebServiceXmlCC`)** (`executeSoapCall`, construcción de sobres XML `wss:save`)
   - **Import/Export & Batch (Modelo `GAS`)** (`buildGasBatchImportPayload`, `executeBatchImportExport`)
   - **Autenticación OAuth 2.0 Client Credentials** (con caché de token y renovación automática) o **Basic Auth**, con *timeouts* configurables y reintentos exponenciales seguros solo para lecturas o escrituras con `Idempotency-Key`.

4. **Agentes Orquestadores (`lib/agents/accounting-orchestrator.ts`)**
   - `runAccountsPayableWorkflow`: ejecuta el ciclo completo de Cuentas a Pagar y 3-Way Match.
   - `runBankReconciliationWorkflow`: ejecuta la conciliación bancaria y subledger.
   - `runClosingAccrualsWorkflow`: calcula y somete a HITL los devengos de cierre.
   - Si `GEMINI_API_KEY` está configurada en el servidor, añade una nota ejecutiva en español (`gemini-4-hydrogen`) sobre el asiento ya validado de forma determinista.

---

## 2. Arranque Rápido en Modo `mock` (Sin Credenciales)

Por defecto (`DATA_SOURCE_MODE=mock`), la aplicación funciona de extremo a extremo sin credenciales externas utilizando un dataset contable realista de una sociedad española (`SOC01` · *Iberia Industrial S.A.*, sitio `MAD01`).

```bash
# 1. Instalar dependencias
npm install

# 2. (Opcional) Copiar plantilla de variables de entorno
cp .env.example .env.local

# 3. Ejecutar pruebas unitarias del motor contable, HITL e idempotencia
npx --yes tsx --test lib/__tests__/accounting-engine.test.ts

# 4. Iniciar servidor de desarrollo en puerto 3000
npm run dev
```

Abre `http://localhost:3000` en tu navegador. El estado persistente se guarda automáticamente en `.data/erp-workbench-state.json` y puedes restaurarlo en cualquier momento con el botón **Restaurar demo**.

---

## 3. Manual Operativo Paso a Paso

### A. Cuentas a Pagar (AP / 3-Way Match)
1. En la pestaña **Cuentas a Pagar**, verás 4 facturas de prueba con distintos escenarios:
   - `FAC-2026-0141` (`1.754,50 €`): coincidencia exacta con `PO-2026-0891` y recepción `REC-2026-1101` → simula, valida y **contabiliza automáticamente** (`POSTED`).
   - `FAC-2026-0142` (`2.826,56 €`): desviación de precio `+0,69%` dentro de tolerancia (`<= 1,5%`) → **contabiliza automáticamente**.
   - `FAC-2026-0143` (`9.776,80 €`): desviación de cantidad (4 facturadas vs. 3 recibidas), precio fuera de tolerancia, importe > `5.000 €` y proveedor con cambio reciente de IBAN sin verificar → **escala obligatoriamente a Cola HITL**.
   - `FAC-2026-0144` (`8.712,00 €`): imputada al periodo `2026-11` (`PRE_CLOSE`) y superior al umbral → **escala obligatoriamente a Cola HITL**.
2. Pulsa **Ejecutar flujo** en cualquier factura e inspecciona debajo el **Detalle contable** (contexto evaluado, checklist de validaciones, comparativa 3-Way Match y tabla Debe/Haber).

### B. Conciliación Bancaria
1. Accede a **Conciliación Bancaria** para ver el extracto `EXT-2026-12-BBVA` y las partidas abiertas del subledger.
2. Pulsa **Conciliar** sobre:
   - `BTX-2026-901` (`4.840,00 €`): emparejamiento exacto con `FV-2026-0982` → **conciliado automáticamente** y partida abierta cerrada.
   - `BTX-2026-902` (`6.238,50 €`): diferencia de `11,50 €` frente a `FV-2026-0995` (`6.250,00 €`), imputada a comisiones (`626000`) → **derivado a Cola HITL**.
   - `BTX-2026-903` (`-1.950,00 €`): cargo no identificado → propuesto a cuenta transitoria restringida `555000` y **derivado a Cola HITL**.

### C. Cierre y Devengos
1. Accede a **Cierre y Devengos**.
2. Cambia el selector **Periodo objetivo** para probar las reglas de control:
   - Si seleccionas **`2026-10` (Cerrado)** y pulsas **Calcular devengo**, el motor bloqueará la operación con error explícito.
   - Si seleccionas **`2026-12` (Abierto)** o **`2026-11` (Precierre)**, calculará el prorrateo diario exacto, generará el asiento borrador cuadrado y lo enviará a la **Cola HITL**.

### D. Cola HITL (Aprobación y Rechazo)
1. Entra en **Cola HITL** para filtrar propuestas (`Pendientes`, `Aprobadas`, `Rechazadas`).
2. Selecciona un elemento pendiente y revisa los motivos exactos de escalado y el asiento contable.
3. Introduce el identificador del revisor responsable y elige:
   - **Aprobar y contabilizar en Sage X3**: registra la decisión y ejecuta `post_journal_entry` generando el número de asiento ERP (`X3-...`).
   - **Rechazar propuesta**: exige un motivo obligatorio (mínimo 5 caracteres) y bloquea el asiento dejando rastro en auditoría.

### E. Auditoría y Conectores MCP
1. En **Auditoría y Conectores**, revisa el estado de conexión dual (`mock` vs `sage_x3`), la disponibilidad de los 4 protocolos (`GraphQL`, `REST`, `SOAP`, `Batch GAS`) y la bitácora inmutable completa.
2. Utiliza el **Inspector de Servidor MCP** para invocar directamente cualquiera de las herramientas JSON-RPC 2.0 sobre `POST /api/mcp`.

---

## 4. Sustitución de Valores de Prueba (Fake) por Valores Reales de Sage X3

Para pasar de modo prueba (`mock`) a tu entorno real de **Sage X3**, sustituye **únicamente** los valores de prueba indicados en la siguiente tabla (en `.env.local` o en la configuración de despliegue del servidor).

### Tabla Completa de Sustitución

| Clave / Ubicación exacta | Valor *fake* actual | Qué valor real de Sage X3 poner | Cómo obtenerlo en Sage X3 | Obligatorio para modo real (Sí/No) |
| :--- | :--- | :--- | :--- | :--- |
| `DATA_SOURCE_MODE` (`.env.local`) | `mock` | `sage_x3` | Configura `sage_x3` cuando todos los campos obligatorios inferiores estén listos. | **Sí** |
| `SAGE_X3_BASE_URL` (`.env.local`) | `https://TODO_SAGE_X3_HOST.example.com` | URL base HTTPS de tu servidor Syracuse (ej. `https://erp.miempresa.com:8443`) | Administración Syracuse → Endpoints / URL de acceso web de Sage X3. | **Sí** |
| `SAGE_X3_PRIMARY_PROTOCOL` (`.env.local`) | `graphql` | `graphql`, `rest`, `soap` o `batch` según el conector principal activo | Define qué protocolo usará el Tool Gateway por defecto. | **Sí** |
| `SAGE_X3_GRAPHQL_ENDPOINT` (`.env.local`) | `https://TODO_SAGE_X3_HOST.example.com/xtrem/graphql` | Endpoint GraphQL de Sage X3 Xtrem / Syracuse | Administración → Web Services → API GraphQL (`.../xtrem/graphql`). | **Sí** (si usas `graphql`) |
| `SAGE_X3_REST_BASE_URL` (`.env.local`) | `https://TODO_SAGE_X3_HOST.example.com/api1/x3/erp/SEED` | URL base REST sustituyendo `SEED` por el nombre real de tu carpeta (Folder) X3 | Administración → Endpoints → Nombre del dossier/carpeta X3 (ej. `PROD`, `TEST`). | **Sí** (si usas `rest` o `batch`) |
| `SAGE_X3_SOAP_WSDL_URL` (`.env.local`) | `https://TODO_SAGE_X3_HOST.example.com/soap-wsdl/syracuse/collaboration/syracuse/CAdxWebServiceXmlCC?wsdl` | URL real del WSDL `CAdxWebServiceXmlCC` en Syracuse | Administración → Web Services → Pools SOAP Classic → URL WSDL. | **Sí** (si usas `soap`) |
| `SAGE_X3_SOAP_POOL_ALIAS` (`.env.local`) | `SEED` | Alias del pool SOAP publicado en Syracuse | Administración → Web Services → Configuración de Pool Classic (`Pool Alias`). | **Sí** (si usas `soap`) |
| `SAGE_X3_IMPORT_EXPORT_URL` (`.env.local`) | `https://TODO_SAGE_X3_HOST.example.com/api1/x3/erp/SEED/GAS` | Endpoint REST / Importación de plantilla `GAS` en tu dossier X3 | Parámetros → Uso → Import/Export → Modelo `GAS` + carpeta X3. | **Sí** (si usas `batch` o contabilización `GAS`) |
| `SAGE_X3_AUTH_MODE` (`.env.local`) | `oauth2` | `oauth2` (Sage X3 Cloud/Online) o `basic` (entorno on-premise controlado) | Configuración de seguridad de Syracuse (`Authentication providers`). | **Sí** |
| `SAGE_X3_OAUTH_TOKEN_URL` (`.env.local`) | `https://TODO_SAGE_X3_AUTH.example.com/oauth/token` | Endpoint `/oauth/token` del proveedor OAuth2 de Sage X3 | Administración → OAuth2 Clients / Azure AD / Okta / Sage ID vinculado a Syracuse. | **Sí** (si `oauth2`) |
| `SAGE_X3_OAUTH_CLIENT_ID` (`.env.local`) | `TODO_SAGE_X3_CLIENT_ID` | Client ID registrado para la integración contable | Administración → OAuth2 Clients → ID de cliente. | **Sí** (si `oauth2`) |
| `SAGE_X3_OAUTH_CLIENT_SECRET` (`.env.local`) | `TODO_SAGE_X3_CLIENT_SECRET` | Secreto de cliente OAuth2 (solo servidor, nunca en frontend) | Administración → OAuth2 Clients → Secreto generado al registrar la app. | **Sí** (si `oauth2`) |
| `SAGE_X3_OAUTH_SCOPE` (`.env.local`) | `api.read api.write` | Scopes exactos autorizados en tu servidor OAuth2 | Perfil de permisos del cliente OAuth2 en Syracuse / IdP. | No (recomendado) |
| `SAGE_X3_BASIC_USERNAME` (`.env.local`) | `TODO_SAGE_X3_BASIC_USER` | Usuario técnico web service en Sage X3 | Parámetros → Usuarios → Usuarios (`AUS`) con rol de integración. | **Sí** (si `basic`) |
| `SAGE_X3_BASIC_PASSWORD` (`.env.local`) | `TODO_SAGE_X3_BASIC_PASSWORD` | Contraseña del usuario técnico | Credencial asignada al usuario técnico de web services. | **Sí** (si `basic`) |
| `SAGE_X3_TECH_USER` (`.env.local`) | `MOCK_X3_API_USER` | Código de usuario técnico mapeado en Sage X3 (ej. `WS_CONTA`) | Parámetros → Usuarios → Código usuario X3 (`AUS`) con permisos en módulos `COMPT`, `ACH`, `TRESO`. | **Sí** |
| `SAGE_X3_DEFAULT_COMPANY` (`.env.local`) | `SOC01` | Código real de sociedad en Sage X3 (ej. `FR10`, `ES01`) | Datos base → Tablas generales → Sociedades (`GESCPY`). | **Sí** |
| `SAGE_X3_DEFAULT_SITE` (`.env.local`) | `MAD01` | Código real de planta/sitio en Sage X3 (ej. `ES011`) | Datos base → Tablas generales → Plantas (`GESFCY`). | **Sí** |
| `SAGE_X3_DEFAULT_CURRENCY` (`.env.local`) | `EUR` | Divisa contable principal de la sociedad (ISO 4217) | Sociedad (`GESCPY`) → Pestaña Contabilidad → Divisa gestión. | **Sí** |
| `SAGE_X3_AUTO_APPROVE_LIMIT` (`.env.local`) | `5000` | Umbral máximo de importe bruto para contabilización automática sin HITL | Política interna de control financiero y aprobaciones de la empresa. | No (recomendado) |
| `SAGE_X3_PRICE_TOLERANCE_PCT` (`.env.local`) | `1.5` | Tolerancia % de precio unitario en 3-Way Match | Parametrización compras Sage X3 / Política de tolerancias AP. | No (recomendado) |
| `SAGE_X3_QTY_TOLERANCE_PCT` (`.env.local`) | `2.0` | Tolerancia % de cantidad en 3-Way Match | Parametrización compras Sage X3 / Política de recepciones. | No (recomendado) |
| `SAGE_X3_BANK_FEE_TOLERANCE` (`.env.local`) | `15.00` | Diferencia máxima atribuible a comisiones bancarias en conciliación | Política de tesorería y conciliación bancaria. | No (recomendado) |
| `SAGE_X3_TIMEOUT_MS` / `SAGE_X3_MAX_RETRIES` | `12000` / `2` | Timeout HTTP (ms) y número máximo de reintentos idempotentes | Ajustar según latencia de red/VPN hacia tu servidor Syracuse. | No |
| `lib/mock-dataset.ts` (`getMockCatalogs`, `getMockFiscalPeriods`, etc.) | Cuentas PGC ejemplo (`400000`, `600000`, `IVA21`, `CC-PROD`, `SOC01`) | En `DATA_SOURCE_MODE=sage_x3`, estos datos se obtienen dinámicamente vía `get_catalogs` y `get_fiscal_periods`. Solo modifica `lib/mock-dataset.ts` si deseas adaptar el entorno de pruebas local al plan contable específico de tu empresa. | Contabilidad → Plan de cuentas (`GESGAC`), Impuestos (`GESTVT`), Dimensiones (`GESCCE`), Periodos (`GESPER`). | No (solo para pruebas locales personalizadas) |

### Protocolo de Validación Recomendado antes de Producción

1. **Fase 1 — Pruebas en carpeta `SEED` / `TEST` (Sandbox)**:
   - Configura `SAGE_X3_REST_BASE_URL` y `SAGE_X3_SOAP_POOL_ALIAS` apuntando exclusivamente a tu carpeta **TEST/SEED** (nunca a producción).
   - Cambia `DATA_SOURCE_MODE="sage_x3"` y valida primero las lecturas desde el **Inspector MCP** (`get_catalogs`, `get_fiscal_periods`).
2. **Fase 2 — Simulación y Cola HITL**:
   - Ejecuta un flujo de Cuentas a Pagar y verifica que el modelo de plantilla `GAS` (o subprograma SOAP/mutación GraphQL) coincide con los campos obligatorios de tu legislación contable (`GACCENTRY` / `GACCENTRYD`).
   - Verifica en **Auditoría y Conectores** que los `idempotencyKey` evitan duplicados ante reintentos.
3. **Fase 3 — Paso a Producción**:
   - Actualiza el dossier/carpeta de `SEED` a tu dossier productivo, ajusta `SAGE_X3_AUTO_APPROVE_LIMIT` de forma conservadora (por ejemplo `500` o `0` durante la primera semana) para supervisar cada asiento en la **Cola HITL** antes de habilitar la contabilización automática.
