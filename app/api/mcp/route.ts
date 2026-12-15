import { NextRequest, NextResponse } from 'next/server';
import { normalizeLocale } from '@/lib/i18n';
import { getMcpToolsCatalog, handleMcpJsonRpc } from '@/lib/mcp/server';
import { getSanitizedSageX3Status } from '@/lib/sage-x3/config';

export async function GET(req: NextRequest) {
  const locale = normalizeLocale(
    req.nextUrl.searchParams.get('locale') ?? req.headers.get('x-locale')
  );
  const tools = getMcpToolsCatalog(locale);
  return NextResponse.json({
    protocol: 'MCP JSON-RPC 2.0',
    server: 'sage-x3-accounting-mcp',
    version: '1.0.0',
    toolsCount: tools.length,
    tools,
    gateway: getSanitizedSageX3Status(undefined, locale),
  });
}

export async function POST(req: NextRequest) {
  const headerLocale = normalizeLocale(
    req.nextUrl.searchParams.get('locale') ?? req.headers.get('x-locale')
  );
  try {
    const body = (await req.json()) as {
      jsonrpc?: string;
      id?: string | number | null;
      method?: string;
      params?: Record<string, unknown> & { locale?: string };
    };
    const locale = body.params?.locale
      ? normalizeLocale(body.params.locale)
      : headerLocale;
    const response = await handleMcpJsonRpc(body, locale);
    return NextResponse.json(response);
  } catch {
    return NextResponse.json(
      {
        jsonrpc: '2.0',
        id: null,
        error: {
          code: -32700,
          message:
            headerLocale === 'en'
              ? 'JSON parse error in MCP request.'
              : 'Error de parseo JSON en solicitud MCP.',
        },
      },
      { status: 400 }
    );
  }
}
