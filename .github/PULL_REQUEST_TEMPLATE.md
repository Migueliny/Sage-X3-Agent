## 🇪🇸 Español

### Resumen del cambio
Describe brevemente qué añade, corrige o mejora este *Pull Request* / *Merge Request*.

### Tipo de cambio
- [ ] Nueva funcionalidad / regla contable o de agente (`feat`)
- [ ] Corrección de error (`fix`)
- [ ] Mejora de conector Sage X3 o servidor MCP (`connector` / `mcp`)
- [ ] Mejora de gobernanza, seguridad o auditoría (`governance` / `security`)
- [ ] Traducciones (`ES / EN`) o documentación (`docs`)
- [ ] Pruebas automatizadas (`test`)

### Lista de verificación obligatoria antes de enviar
- [ ] **Sin secretos ni datos reales:** No se incluyen credenciales, tokens, claves privadas, URLs internas ni datos reales de clientes/proveedores.
- [ ] **Integridad contable preservada:** Se respetan el cuadre (`débito == crédito`), la validación de periodos, la idempotencia y los controles *Human-in-the-Loop* (HITL).
- [ ] **Modo `mock` operativo:** La aplicación arranca y los flujos funcionan en `DATA_SOURCE_MODE=mock`.
- [ ] **Pruebas ejecutadas:** Se han ejecutado las pruebas correspondientes y pasan sin errores.
- [ ] **Bilingüe y documentación:** Los textos visibles y la documentación (`README.md` o tablas de configuración) están actualizados en **Español e Inglés** cuando aplica.

### Issue relacionado
Closes #

---

## 🇬🇧 English

### Summary of changes
Briefly describe what this Pull Request / Merge Request adds, fixes, or improves.

### Type of change
- [ ] New feature / accounting or agent rule (`feat`)
- [ ] Bug fix (`fix`)
- [ ] Sage X3 connector or MCP server improvement (`connector` / `mcp`)
- [ ] Governance, security, or audit improvement (`governance` / `security`)
- [ ] Translations (`ES / EN`) or documentation (`docs`)
- [ ] Automated tests (`test`)

### Mandatory checklist before submitting
- [ ] **No secrets or real data:** No credentials, tokens, private keys, internal URLs, or real customer/vendor data are included.
- [ ] **Accounting integrity preserved:** Debit/credit balance, fiscal period validation, idempotency, and *Human-in-the-Loop* (HITL) controls are respected.
- [ ] **`mock` mode working:** The application starts and flows run cleanly under `DATA_SOURCE_MODE=mock`.
- [ ] **Tests passing:** Relevant test suites have been run and pass without errors.
- [ ] **Bilingual & documentation:** User-facing copy and documentation (`README.md` or configuration tables) are updated in **Spanish and English** where applicable.

### Related Issue
Closes #
