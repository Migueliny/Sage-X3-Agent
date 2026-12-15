import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { runClosingAccrualsWorkflow } from '@/lib/agents/accounting-orchestrator';

const BodySchema = z.object({
  accrualId: z.string().min(1),
  targetPeriod: z.string().optional(),
  idempotencyKey: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const json = await req.json();
    const parsed = BodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: 'Solicitud de devengo inválida: se requiere accrualId.' },
        { status: 400 }
      );
    }

    const result = await runClosingAccrualsWorkflow(parsed.data);
    return NextResponse.json(result, { status: result.ok ? 200 : 422 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Error interno en cierre/devengos.' },
      { status: 500 }
    );
  }
}
