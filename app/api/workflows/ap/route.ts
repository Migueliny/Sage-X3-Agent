import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { runAccountsPayableWorkflow } from '@/lib/agents/accounting-orchestrator';
import { normalizeLocale } from '@/lib/i18n';
import { runWithWorkbenchSeed } from '@/lib/persistence/store';

const BodySchema = z.object({
  invoiceId: z.string().min(1),
  idempotencyKey: z.string().optional(),
  locale: z.enum(['es', 'en']).optional(),
  stateSnapshot: z.unknown().optional(),
  stateSignature: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const headerLocale = normalizeLocale(req.headers.get('x-locale'));
  try {
    const json = await req.json();
    const parsed = BodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error:
            headerLocale === 'en'
              ? 'Invalid AP request: invoiceId is required.'
              : 'Solicitud AP inválida: se requiere invoiceId.',
        },
        { status: 400 }
      );
    }

    const locale = parsed.data.locale ?? headerLocale;
    const { result, state, stateSignature, persistenceMode } =
      await runWithWorkbenchSeed(
        {
          stateSnapshot: parsed.data.stateSnapshot,
          stateSignature: parsed.data.stateSignature,
        },
        () =>
          runAccountsPayableWorkflow({
            invoiceId: parsed.data.invoiceId,
            idempotencyKey: parsed.data.idempotencyKey,
            locale,
          })
      );
    return NextResponse.json(
      { ...result, state, stateSignature, persistenceMode },
      { status: result.ok ? 200 : 422 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : headerLocale === 'en'
              ? 'Internal error in AP workflow.'
              : 'Error interno en flujo AP.',
      },
      { status: 500 }
    );
  }
}
