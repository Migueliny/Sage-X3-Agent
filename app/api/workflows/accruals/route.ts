import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { runClosingAccrualsWorkflow } from '@/lib/agents/accounting-orchestrator';
import { normalizeLocale } from '@/lib/i18n';
import { runWithWorkbenchSeed } from '@/lib/persistence/store';

const BodySchema = z.object({
  accrualId: z.string().min(1),
  targetPeriod: z.string().optional(),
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
              ? 'Invalid accrual request: accrualId is required.'
              : 'Solicitud de devengo inválida: se requiere accrualId.',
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
          runClosingAccrualsWorkflow({
            accrualId: parsed.data.accrualId,
            targetPeriod: parsed.data.targetPeriod,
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
              ? 'Internal error in period close/accruals.'
              : 'Error interno en cierre/devengos.',
      },
      { status: 500 }
    );
  }
}
