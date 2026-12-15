# Guía de Contribución / Contributing Guide — Sage X3 MCP Agent

> **[🇪🇸 Español](#-español)** · **[🇬🇧 English](#-english)**

---

# 🇪🇸 Español

¡Gracias por tu interés en mejorar **Sage X3 MCP Agent**! Este repositorio es público y **está abierto a propuestas de mejora de toda la comunidad**: desarrolladores, arquitectos ERP, consultores funcionales de Sage X3, auditores y profesionales de contabilidad y finanzas.

No necesitas acceso a un entorno real de Sage X3 para colaborar: puedes probar cualquier cambio al 100% en **modo simulación (`DATA_SOURCE_MODE=mock`)**.

## 1. ¿Cómo puedes contribuir?

- **Reglas contables, fiscales y de gobernanza HITL**: nuevas validaciones de *3-Way Match*, tolerancias, controles de cierre, reglas de conciliación bancaria o casuísticas de IVA/retenciones.
- **Conectores e integraciones Sage X3**: mejoras en los adaptadores GraphQL (Xtrem), REST (Syracuse), SOAP (`CAdxWebServiceXmlCC`) o plantillas Import/Export `GAS`.
- **Traducción y terminología ERP (`lib/i18n/index.ts`)**: perfeccionar la terminología contable en español e inglés o añadir nuevos idiomas.
- **Pruebas automatizadas (`lib/__tests__/accounting-engine.test.ts`)**: nuevos casos límite de redondeo, idempotencia, periodos cerrados o Segregación de Funciones (SoD).
- **Experiencia de usuario (UX) y documentación**: mejoras visuales, accesibilidad, guías para perfiles no técnicos y ejemplos reales anonimizados.

## 2. Flujo de trabajo paso a paso (Pull Requests)

1. **Haz un Fork** del repositorio a tu cuenta de GitHub y clónalo en tu equipo:
   ```bash
   git clone https://github.com/<tu-usuario>/sage-x3-mcp-agent.git
   cd sage-x3-mcp-agent
   ```
2. **Prepara el entorno en modo simulación (`mock`)**:
   ```bash
   cp .env.example .env.local
   npm install
   ```
   Asegúrate de que `DATA_SOURCE_MODE="mock"` está activo en `.env.local`.
3. **Crea una rama descriptiva** desde `main`:
   ```bash
   git checkout -b feat/mi-propuesta-de-mejora
   ```
4. **Implementa tus cambios y verifica todo antes de hacer commit**:
   ```bash
   # Linter y reglas Next.js
   npm run lint

   # Compilación de producción y tipos TypeScript estrictos
   npm run build

   # Suite de pruebas unitarias e integración
   npx --yes tsx --test lib/__tests__/accounting-engine.test.ts
   ```
5. **Haz un commit descriptivo** (recomendamos *Conventional Commits*, por ejemplo: `feat(accounting): add withholding tax check`, `fix(hitl): preserve replay status`, `docs: improve non-it guide`):
   ```bash
   git add <archivos-modificados>
   git commit -m "feat(scope): descripción clara de la mejora"
   ```
6. **Sube tu rama y abre un Pull Request (PR)** explicando:
   - Qué problema resuelve o qué mejora aporta.
   - Cómo probarlo en modo `mock`.
   - Capturas de pantalla si afecta a la interfaz web.

## 3. Reglas de calidad y seguridad obligatorias antes de enviar un PR

- **Cero secretos o datos reales de clientes**: nunca incluyas claves API (`GEMINI_API_KEY`), secretos OAuth (`SAGE_X3_OAUTH_CLIENT_SECRET`), contraseñas, URLs corporativas privadas, CIF/NIF reales ni IBAN reales en el código, commits o archivos de prueba.
- **No subas archivos temporales de estado**: evita incluir cambios accidentales en `.env.local` o `.data/erp-workbench-state.json` dentro de tus commits.
- **Invariantes contables intactos**:
  - Todo asiento debe cumplir estrictamente `SUM(Debe) == SUM(Haber)` sin redondeos silenciosos fuera de la precisión de divisa.
  - La IA (`gemini-4-hydrogen`) solo genera explicaciones sobre resultados ya validados de forma determinista; nunca debe omitir ni decidir por sí sola validaciones de cuadre, periodo o HITL.
  - Todo cambio de texto visible, error del motor o herramienta MCP debe mantener la paridad completa entre español (`es`) e inglés (`en`) en `lib/i18n/index.ts`.

## 4. ¿Prefieres proponer una idea o reportar un fallo sin programar?

Abre un **Issue** en GitHub indicando:
- **Si es una idea o regla contable**: contexto funcional (AP, Bancos, Cierre o Sage X3), comportamiento esperado y ejemplo numérico anonimizado.
- **Si es un fallo**: pasos para reproducirlo en modo `mock`, idioma seleccionado (`ES` o `EN`) y captura o mensaje mostrado.

---
---

# 🇬🇧 English

Thank you for your interest in improving **Sage X3 MCP Agent**! This is a public repository and **we warmly welcome improvement proposals from the entire community**: software engineers, ERP architects, Sage X3 functional consultants, auditors, and accounting/finance professionals.

You do not need access to a live Sage X3 server to contribute: everything can be developed and tested 100% safely in **simulation mode (`DATA_SOURCE_MODE=mock`)**.

## 1. How You Can Contribute

- **Accounting, Tax & HITL Governance Rules**: new *3-Way Match* checks, variance tolerances, period-close controls, bank reconciliation rules, or tax/withholding validations.
- **Sage X3 Connectors & Integrations**: improvements to GraphQL (Xtrem), REST (Syracuse), SOAP (`CAdxWebServiceXmlCC`), or `GAS` Import/Export adapters.
- **Localization & ERP Terminology (`lib/i18n/index.ts`)**: refining Spanish/English accounting terminology or adding support for additional languages.
- **Automated Tests (`lib/__tests__/accounting-engine.test.ts`)**: edge cases for currency rounding, idempotency replay, closed-period blocking, or Segregation of Duties (SoD).
- **UX & Documentation**: accessibility improvements, clearer Non-IT onboarding guides, or anonymized functional examples.

## 2. Step-by-Step Pull Request Workflow

1. **Fork** the repository to your GitHub account and clone it locally:
   ```bash
   git clone https://github.com/<your-username>/sage-x3-mcp-agent.git
   cd sage-x3-mcp-agent
   ```
2. **Set up the safe `mock` environment**:
   ```bash
   cp .env.example .env.local
   npm install
   ```
   Ensure `DATA_SOURCE_MODE="mock"` is active in `.env.local`.
3. **Create a descriptive branch** from `main`:
   ```bash
   git checkout -b feat/my-improvement
   ```
4. **Implement and verify your changes before committing**:
   ```bash
   # Linter and Next.js checks
   npm run lint

   # Production build & strict TypeScript verification
   npm run build

   # Unit & end-to-end engine test suite
   npx --yes tsx --test lib/__tests__/accounting-engine.test.ts
   ```
5. **Create a clear commit** (Conventional Commits recommended, e.g. `feat(accounting): add withholding tax check`, `fix(hitl): preserve replay status`, `docs: improve non-it guide`):
   ```bash
   git add <modified-files>
   git commit -m "feat(scope): clear description of your change"
   ```
6. **Push your branch and open a Pull Request (PR)** describing:
   - What problem it solves or what capability it adds.
   - How reviewers can verify it in `mock` mode.
   - Screenshots if UI changes are included.

## 3. Mandatory Quality & Security Checklist Before Opening a PR

- **Zero secrets or real company data**: never commit API keys (`GEMINI_API_KEY`), OAuth secrets (`SAGE_X3_OAUTH_CLIENT_SECRET`), passwords, private ERP hostnames, real tax IDs, or real bank IBANs in code, tests, or git history.
- **Do not commit local runtime artifacts**: exclude `.env.local` and temporary edits to `.data/erp-workbench-state.json` from your commits.
- **Preserve core accounting invariants**:
  - Every journal entry must strictly satisfy `SUM(Debit) == SUM(Credit)` under currency decimal precision.
  - AI (`gemini-4-hydrogen`) only writes executive narratives for deterministically validated entries; it must never bypass balance, fiscal period, or HITL controls.
  - Any user-facing copy, engine error, or MCP metadata change must maintain 100% parity between Spanish (`es`) and English (`en`) in `lib/i18n/index.ts`.

## 4. Want to Propose an Improvement or Report a Bug Without Writing Code?

Open a **GitHub Issue** including:
- **For a feature or accounting rule proposal**: functional area (AP, Bank Reconciliation, Period Close, or Sage X3), expected behavior, and an anonymized numerical example.
- **For a bug report**: steps to reproduce in `mock` mode, active UI language (`ES` or `EN`), and any error message or screenshot.
