import { NextRequest, NextResponse } from 'next/server';
import { normalizeLocale } from '@/lib/i18n';
import { getMockCatalogs, getMockFiscalPeriods } from '@/lib/mock-dataset';
import {
  getPersistenceMode,
  getWorkbenchState,
  signWorkbenchState,
} from '@/lib/persistence/store';
import { getSanitizedSageX3Status } from '@/lib/sage-x3/config';

export async function GET(req: NextRequest) {
  const locale = normalizeLocale(
    req.nextUrl.searchParams.get('locale') ?? req.headers.get('x-locale')
  );
  const [state, persistenceMode, sageX3Status] = await Promise.all([
    getWorkbenchState(),
    getPersistenceMode(),
    Promise.resolve(getSanitizedSageX3Status(undefined, locale)),
  ]);

  return NextResponse.json({
    state,
    stateSignature: signWorkbenchState(state),
    persistenceMode,
    catalogs: getMockCatalogs(locale),
    fiscalPeriods: getMockFiscalPeriods(locale),
    sageX3Status,
  });
}
