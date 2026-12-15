import LedgerWorkbench from '@/components/LedgerWorkbench';
import { getMockCatalogs, getMockFiscalPeriods } from '@/lib/mock-dataset';
import { getWorkbenchState } from '@/lib/persistence/store';
import { getSanitizedSageX3Status } from '@/lib/sage-x3/config';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [state, sageX3Status] = await Promise.all([
    getWorkbenchState(),
    Promise.resolve(getSanitizedSageX3Status()),
  ]);

  return (
    <LedgerWorkbench
      initialData={{
        state,
        catalogs: getMockCatalogs(),
        fiscalPeriods: getMockFiscalPeriods(),
        sageX3Status,
      }}
    />
  );
}
