import { NextResponse } from 'next/server';
import { getMockCatalogs, getMockFiscalPeriods } from '@/lib/mock-dataset';
import { getWorkbenchState } from '@/lib/persistence/store';
import { getSanitizedSageX3Status } from '@/lib/sage-x3/config';

export async function GET() {
  const [state, sageX3Status] = await Promise.all([
    getWorkbenchState(),
    Promise.resolve(getSanitizedSageX3Status()),
  ]);

  return NextResponse.json({
    state,
    catalogs: getMockCatalogs(),
    fiscalPeriods: getMockFiscalPeriods(),
    sageX3Status,
  });
}
