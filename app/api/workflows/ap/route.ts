import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { runAccountsPayableWorkflow } from '@/lib/agents/accounting-orchestrator';

const BodySchema = z.object({
  invoiceId: z.string().min(1),
  idempotencyKey: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const json = await req.json();
    const parsed = BodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: 'Solicitud AP inválida: se requiere invoiceId.' },
        { status: 400 }
      );
    }

    const result = await runAccountsPayableWorkflow(parsed.data);
    return NextResponse.json(result, { status: result.ok ? 200 : 422 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Error interno en flujo AP.' },
      { status: 500 }
    );
  }
}
