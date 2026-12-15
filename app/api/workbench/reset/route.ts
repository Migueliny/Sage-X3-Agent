import { NextRequest, NextResponse } from 'next/server';
import { normalizeLocale } from '@/lib/i18n';
import { resetWorkbenchState } from '@/lib/persistence/store';

export async function POST(req: NextRequest) {
  let bodyLocale: string | undefined;
  try {
    const json = (await req.json()) as { locale?: string };
    bodyLocale = json?.locale;
  } catch {
    bodyLocale = undefined;
  }
  const locale = normalizeLocale(bodyLocale ?? req.headers.get('x-locale'));
  const state = await resetWorkbenchState(locale);
  return NextResponse.json({ ok: true, state });
}
