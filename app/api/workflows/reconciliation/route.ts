import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { runBankReconciliationWorkflow } from '@/lib/agents/accounting-orchestrator';

const BodySchema = z.object({
  bankTxId: z.string().min(1),
  idempotencyKey: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const json = await req.json();
    const parsed = BodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: 'Solicitud bancaria inválida: se requiere bankTxId.' },
        { status: 400 }
      );
    }

    const result = await runBankReconciliationWorkflow(parsed.data);
    return NextResponse.json(result, { status: result.ok ? 200 : 422 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Error interno en conciliación.' },
      { status: 500 }
    );
  }
}
