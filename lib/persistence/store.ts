import fs from 'node:fs/promises';
import path from 'node:path';
import type { Locale } from '../i18n';
import {
  getMockAccrualItems,
  getMockBankTransactions,
  getMockGoodsReceipts,
  getMockOpenItems,
  getMockPurchaseOrders,
  getMockSupplierInvoices,
} from '../mock-dataset';
import type { AuditLogEntry, WorkbenchState } from '../types';

const DATA_DIR = path.join(process.cwd(), '.data');
const STATE_FILE = path.join(DATA_DIR, 'erp-workbench-state.json');

let memoryFallbackState: WorkbenchState | null = null;
let writeQueue: Promise<unknown> = Promise.resolve();

export function createInitialWorkbenchState(locale: Locale = 'es'): WorkbenchState {
  const now = new Date().toISOString();
  const initialAudit: AuditLogEntry = {
    auditId: 'AUD-INIT-0001',
    timestamp: now,
    actor: 'system.bootstrap',
    action: 'WORKBENCH_INITIALIZED',
    toolName: 'system_init',
    connectorProtocol: 'local_store',
    dataSourceMode: process.env.DATA_SOURCE_MODE === 'sage_x3' ? 'sage_x3' : 'mock',
    outcome: 'SUCCESS',
    summary:
      locale === 'en'
        ? 'Accounting workbench initialized with master catalogs, supplier invoices, bank statement, and period-close accruals.'
        : 'Entorno contable inicializado con catálogos maestros, facturas de proveedores, extracto bancario y devengos de cierre.',
  };

  return {
    initializedAt: now,
    invoices: getMockSupplierInvoices(),
    purchaseOrders: getMockPurchaseOrders(),
    goodsReceipts: getMockGoodsReceipts(),
    openItems: getMockOpenItems(),
    bankTransactions: getMockBankTransactions(),
    accruals: getMockAccrualItems(),
    proposals: [],
    hitlQueue: [],
    auditLog: [initialAudit],
    idempotencyRegistry: {},
  };
}

async function readStateFromDisk(): Promise<WorkbenchState> {
  try {
    const raw = await fs.readFile(STATE_FILE, 'utf8');
    return JSON.parse(raw) as WorkbenchState;
  } catch {
    if (memoryFallbackState) return memoryFallbackState;
    const initial = createInitialWorkbenchState();
    await writeStateToDisk(initial);
    return initial;
  }
}

async function writeStateToDisk(state: WorkbenchState): Promise<void> {
  memoryFallbackState = state;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmpFile = `${STATE_FILE}.tmp`;
    await fs.writeFile(tmpFile, JSON.stringify(state, null, 2), 'utf8');
    await fs.rename(tmpFile, STATE_FILE);
  } catch {
    // Keep memoryFallbackState if disk is read-only
  }
}

export async function getWorkbenchState(): Promise<WorkbenchState> {
  return readStateFromDisk();
}

export async function mutateWorkbenchState<T>(
  mutator: (state: WorkbenchState) => Promise<T> | T
): Promise<T> {
  const run = writeQueue.then(async () => {
    const current = await readStateFromDisk();
    const cloned = structuredClone(current);
    const result = await mutator(cloned);
    await writeStateToDisk(cloned);
    return result;
  });

  writeQueue = run.catch(() => undefined);
  return run;
}

export async function resetWorkbenchState(locale: Locale = 'es'): Promise<WorkbenchState> {
  return mutateWorkbenchState((state) => {
    const fresh = createInitialWorkbenchState(locale);
    Object.assign(state, fresh);
    return state;
  });
}
