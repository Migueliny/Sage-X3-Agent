import { NextRequest, NextResponse } from 'next/server';
import { handleMcpJsonRpc, MCP_TOOLS_CATALOG } from '@/lib/mcp/server';
import { getSanitizedSageX3Status } from '@/lib/sage-x3/config';

export async function GET() {
  return NextResponse.json({
    protocol: 'MCP JSON-RPC 2.0',
    server: 'sage-x3-accounting-mcp',
    version: '1.0.0',
    toolsCount: MCP_TOOLS_CATALOG.length,
    tools: MCP_TOOLS_CATALOG,
    gateway: getSanitizedSageX3Status(),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const response = await handleMcpJsonRpc(body);
    return NextResponse.json(response);
  } catch {
    return NextResponse.json(
      {
        jsonrpc: '2.0',
        id: null,
        error: { code: -32700, message: 'Error de parseo JSON en solicitud MCP.' },
      },
      { status: 400 }
    );
  }
}
