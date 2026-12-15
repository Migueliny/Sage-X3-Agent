import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { normalizeLocale } from '@/lib/i18n';
import { callMcpTool } from '@/lib/mcp/server';
import { runWithWorkbenchSeed } from '@/lib/persistence/store';

const DecisionSchema = z.object({
  decision: z.enum(['APPROVE', 'REJECT']),
  decidedBy: z.string().min(2).default('controller.finanzas@empresa.es'),
  comment: z.string().optional().default(''),
  idempotencyKey: z.string().optional(),
  locale: z.enum(['es', 'en']).optional(),
  stateSnapshot: z.unknown().optional(),
  stateSignature: z.string().optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const headerLocale = normalizeLocale(req.headers.get('x-locale'));
  try {
    const { id } = await context.params;
    const json = await req.json();
    const parsed = DecisionSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error:
            headerLocale === 'en'
              ? 'Invalid HITL decision payload.'
              : 'Datos de decisión HITL inválidos.',
        },
        { status: 400 }
      );
    }

    const locale = parsed.data.locale ?? headerLocale;
    const idemKey =
      parsed.data.idempotencyKey || `hitl-dec-${id}-${parsed.data.decision}`;

    const { result: res, state, stateSignature, persistenceMode } =
      await runWithWorkbenchSeed(
        {
          stateSnapshot: parsed.data.stateSnapshot,
          stateSignature: parsed.data.stateSignature,
        },
        () =>
          callMcpTool(
            'approve_or_reject_item',
            {
              idempotencyKey: idemKey,
              hitlId: id,
              decision: parsed.data.decision,
              decidedBy: parsed.data.decidedBy,
              comment: parsed.data.comment,
            },
            parsed.data.decidedBy,
            locale
          )
      );

    return NextResponse.json(
      { ...res, state, stateSignature, persistenceMode },
      { status: res.ok ? 200 : 422 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : headerLocale === 'en'
              ? 'Error processing HITL decision.'
              : 'Error procesando decisión HITL.',
      },
      { status: 500 }
    );
  }
}
