import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { callMcpTool } from '@/lib/mcp/server';

const DecisionSchema = z.object({
  decision: z.enum(['APPROVE', 'REJECT']),
  decidedBy: z.string().min(2).default('controller.finanzas@empresa.es'),
  comment: z.string().optional().default(''),
  idempotencyKey: z.string().optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const json = await req.json();
    const parsed = DecisionSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: 'Datos de decisión HITL inválidos.' },
        { status: 400 }
      );
    }

    const idemKey =
      parsed.data.idempotencyKey || `hitl-dec-${id}-${parsed.data.decision}`;

    const res = await callMcpTool(
      'approve_or_reject_item',
      {
        idempotencyKey: idemKey,
        hitlId: id,
        decision: parsed.data.decision,
        decidedBy: parsed.data.decidedBy,
        comment: parsed.data.comment,
      },
      parsed.data.decidedBy
    );

    return NextResponse.json(res, { status: res.ok ? 200 : 422 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Error procesando decisión HITL.' },
      { status: 500 }
    );
  }
}
