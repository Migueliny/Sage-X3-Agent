import { AsyncLocalStorage } from 'node:async_hooks';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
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

export type PersistenceMode = 'disk' | 'ephemeral';

const PRIMARY_DATA_DIR = path.join(process.cwd(), '.data');
const TMP_DATA_DIR = path.join(os.tmpdir(), 'sage-x3-ledgerpilot-data');
const STATE_FILENAME = 'erp-workbench-state.json';

const HMAC_SECRET =
  process.env.STATE_SIGNING_SECRET ||
  process.env.VERCEL_PROJECT_ID ||
  'sage-x3-ledgerpilot-state-hmac-v1';

const requestStateStorage = new AsyncLocalStorage<WorkbenchState>();

let memoryFallbackState: WorkbenchState | null = null;
let writeQueue: Promise<unknown> = Promise.resolve();
let detectedMode: PersistenceMode | null = null;

function isServerlessEnv(): boolean {
  return Boolean(
    process.env.VERCEL === '1' ||
      process.env.VERCEL_ENV ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.NETLIFY === 'true'
  );
}

export async function getPersistenceMode(): Promise<PersistenceMode> {
  if (isServerlessEnv()) {
    return 'ephemeral';
  }
  if (detectedMode) {
    return detectedMode;
  }
  try {
    await fs.mkdir(PRIMARY_DATA_DIR, { recursive: true });
    const probe = path.join(PRIMARY_DATA_DIR, `.write-probe-${process.pid}`);
    await fs.writeFile(probe, 'ok', 'utf8');
    await fs.unlink(probe);
    detectedMode = 'disk';
  } catch {
    detectedMode = 'ephemeral';
  }
  return detectedMode;
}

export function isValidWorkbenchStateShape(raw: unknown): raw is WorkbenchState {
  if (!raw || typeof raw !== 'object') return false;
  const s = raw as Record<string, unknown>;
  return (
    typeof s.initializedAt === 'string' &&
    Array.isArray(s.invoices) &&
    Array.isArray(s.purchaseOrders) &&
    Array.isArray(s.goodsReceipts) &&
    Array.isArray(s.openItems) &&
    Array.isArray(s.bankTransactions) &&
    Array.isArray(s.accruals) &&
    Array.isArray(s.proposals) &&
    Array.isArray(s.hitlQueue) &&
    Array.isArray(s.auditLog) &&
    s.idempotencyRegistry !== null &&
    typeof s.idempotencyRegistry === 'object'
  );
}

export function signWorkbenchState(state: WorkbenchState): string {
  const payload = JSON.stringify(state);
  return crypto.createHmac('sha256', HMAC_SECRET).update(payload).digest('hex');
}

export function verifyWorkbenchStateSignature(
  state: WorkbenchState,
  signature?: string
): boolean {
  if (!signature || typeof signature !== 'string') return false;
  const expected = signWorkbenchState(state);
  if (signature.length !== expected.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  } catch {
    return false;
  }
}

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

async function resolveStorageDir(): Promise<string> {
  const mode = await getPersistenceMode();
  return mode === 'disk' ? PRIMARY_DATA_DIR : TMP_DATA_DIR;
}

async function readStateFromDisk(): Promise<WorkbenchState> {
  const scoped = requestStateStorage.getStore();
  if (scoped) {
    return scoped;
  }

  const dir = await resolveStorageDir();
  const stateFile = path.join(dir, STATE_FILENAME);
  try {
    const raw = await fs.readFile(stateFile, 'utf8');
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
  const dir = await resolveStorageDir();
  const stateFile = path.join(dir, STATE_FILENAME);
  try {
    await fs.mkdir(dir, { recursive: true });
    const tmpFile = `${stateFile}.${process.pid}.tmp`;
    await fs.writeFile(tmpFile, JSON.stringify(state, null, 2), 'utf8');
    await fs.rename(tmpFile, stateFile);
  } catch {
    // Keep memoryFallbackState / request-scoped state if disk is read-only
  }
}

export async function getWorkbenchState(): Promise<WorkbenchState> {
  return readStateFromDisk();
}

export async function mutateWorkbenchState<T>(
  mutator: (state: WorkbenchState) => Promise<T> | T
): Promise<T> {
  const scoped = requestStateStorage.getStore();
  if (scoped) {
    return mutator(scoped);
  }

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

export async function runWithWorkbenchSeed<T>(
  params: {
    stateSnapshot?: unknown;
    stateSignature?: string;
    forceEphemeralSeed?: boolean;
  },
  fn: () => Promise<T>
): Promise<{
  result: T;
  state: WorkbenchState;
  stateSignature: string;
  persistenceMode: PersistenceMode;
}> {
  const persistenceMode = await getPersistenceMode();
  if (
    (persistenceMode === 'ephemeral' || params.forceEphemeralSeed === true) &&
    isValidWorkbenchStateShape(params.stateSnapshot) &&
    verifyWorkbenchStateSignature(params.stateSnapshot, params.stateSignature)
  ) {
    const seeded = structuredClone(params.stateSnapshot);
    const result = await requestStateStorage.run(seeded, fn);
    return {
      result,
      state: seeded,
      stateSignature: signWorkbenchState(seeded),
      persistenceMode,
    };
  }

  const result = await fn();
  const state = await getWorkbenchState();
  return {
    result,
    state,
    stateSignature: signWorkbenchState(state),
    persistenceMode,
  };
}
