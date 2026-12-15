import { NextRequest, NextResponse } from 'next/server';
import { normalizeLocale } from '@/lib/i18n';
import {
  getPersistenceMode,
  resetWorkbenchState,
  signWorkbenchState,
} from '@/lib/persistence/store';

export async function POST(req: NextRequest) {
  let bodyLocale: string | undefined;
  try {
    const json = (await req.json()) as { locale?: string };
    bodyLocale = json?.locale;
  } catch {
    bodyLocale = undefined;
  }
  const locale = normalizeLocale(bodyLocale ?? req.headers.get('x-locale'));
  const [state, persistenceMode] = await Promise.all([
    resetWorkbenchState(locale),
    getPersistenceMode(),
  ]);
  return NextResponse.json({
    ok: true,
    state,
    stateSignature: signWorkbenchState(state),
    persistenceMode,
  });
}
