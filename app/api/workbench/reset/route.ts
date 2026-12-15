import { NextResponse } from 'next/server';
import { resetWorkbenchState } from '@/lib/persistence/store';

export async function POST() {
  const state = await resetWorkbenchState();
  return NextResponse.json({ ok: true, state });
}
