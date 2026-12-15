import LedgerWorkbench from '@/components/LedgerWorkbench';
import { getMockCatalogs, getMockFiscalPeriods } from '@/lib/mock-dataset';
import {
  getPersistenceMode,
  getWorkbenchState,
  signWorkbenchState,
} from '@/lib/persistence/store';
import { getSanitizedSageX3Status } from '@/lib/sage-x3/config';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [state, persistenceMode, sageX3Status] = await Promise.all([
    getWorkbenchState(),
    getPersistenceMode(),
    Promise.resolve(getSanitizedSageX3Status()),
  ]);

  return (
    <LedgerWorkbench
      initialData={{
        state,
        stateSignature: signWorkbenchState(state),
        persistenceMode,
        catalogs: getMockCatalogs(),
        fiscalPeriods: getMockFiscalPeriods(),
        sageX3Status,
      }}
    />
  );
}
