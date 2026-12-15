import type {
  JournalProposal,
  SageX3Protocol,
} from '../types';
import { loadSageX3Config, getSanitizedSageX3Status, type SageX3RuntimeConfig } from './config';

export class SageX3ConnectorError extends Error {
  public readonly code: string;
  public readonly protocol: SageX3Protocol | 'oauth2';
  public readonly retryable: boolean;

  constructor(
    message: string,
    code: string,
    protocol: SageX3Protocol | 'oauth2',
    retryable = false
  ) {
    super(message);
    this.name = 'SageX3ConnectorError';
    this.code = code;
    this.protocol = protocol;
    this.retryable = retryable;
  }
}

interface TokenCacheEntry {
  accessToken: string;
  expiresAtMs: number;
}

let oauthTokenCache: TokenCacheEntry | null = null;

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function withSafeRetries<T>(
  maxRetries: number,
  protocol: SageX3Protocol | 'oauth2',
  operation: () => Promise<T>
): Promise<T> {
  let attempt = 0;
  let lastError: unknown;
  while (attempt <= maxRetries) {
    try {
      return await operation();
    } catch (err) {
      lastError = err;
      const isRetryable =
        err instanceof SageX3ConnectorError ? err.retryable : err instanceof Error && err.name === 'AbortError';
      if (!isRetryable || attempt >= maxRetries) {
        throw err;
      }
      await sleep(250 * Math.pow(2, attempt));
      attempt += 1;
    }
  }
  throw lastError;
}

export async function getSageX3AuthHeaders(
  cfg: SageX3RuntimeConfig = loadSageX3Config()
): Promise<Record<string, string>> {
  if (cfg.authMode === 'basic') {
    const encoded = Buffer.from(`${cfg.basicUsername}:${cfg.basicPassword}`, 'utf8').toString(
      'base64'
    );
    return {
      Authorization: `Basic ${encoded}`,
      'X-SageX3-Company': cfg.company,
      'X-SageX3-Site': cfg.site,
      'X-SageX3-User': cfg.techUser,
    };
  }

  const now = Date.now();
  if (oauthTokenCache && oauthTokenCache.expiresAtMs - 30_000 > now) {
    return {
      Authorization: `Bearer ${oauthTokenCache.accessToken}`,
      'X-SageX3-Company': cfg.company,
      'X-SageX3-Site': cfg.site,
      'X-SageX3-User': cfg.techUser,
    };
  }

  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: cfg.oauthClientId,
    client_secret: cfg.oauthClientSecret,
    scope: cfg.oauthScope,
  });

  const response = await withSafeRetries(cfg.maxRetries, 'oauth2', async () => {
    const res = await fetchWithTimeout(
      cfg.oauthTokenUrl,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      },
      cfg.timeoutMs
    );
    if (!res.ok) {
      throw new SageX3ConnectorError(
        `Error de autenticación OAuth 2.0 contra Sage X3 (HTTP ${res.status}).`,
        'OAUTH_TOKEN_ERROR',
        'oauth2',
        res.status >= 500
      );
    }
    return res;
  });

  const payload = (await response.json()) as {
    access_token?: string;
    expires_in?: number;
  };
  if (!payload.access_token) {
    throw new SageX3ConnectorError(
      'Respuesta OAuth 2.0 de Sage X3 sin access_token.',
      'OAUTH_INVALID_PAYLOAD',
      'oauth2',
      false
    );
  }

  oauthTokenCache = {
    accessToken: payload.access_token,
    expiresAtMs: now + (payload.expires_in ?? 3600) * 1000,
  };

  return {
    Authorization: `Bearer ${oauthTokenCache.accessToken}`,
    'X-SageX3-Company': cfg.company,
    'X-SageX3-Site': cfg.site,
    'X-SageX3-User': cfg.techUser,
  };
}

export function assertSageX3Configured(cfg: SageX3RuntimeConfig): void {
  const status = getSanitizedSageX3Status(cfg);
  if (!status.hasRealEndpointsConfigured) {
    throw new SageX3ConnectorError(
      `Modo sage_x3 activo pero faltan variables reales de Sage X3: ${status.missingFields.join(', ')}. Configura .env.local o vuelve a DATA_SOURCE_MODE=mock.`,
      'SAGE_X3_CONFIG_INCOMPLETE',
      cfg.primaryProtocol,
      false
    );
  }
}

export async function executeGraphQLQuery<TData>(
  query: string,
  variables: Record<string, unknown>,
  cfg: SageX3RuntimeConfig = loadSageX3Config()
): Promise<TData> {
  assertSageX3Configured(cfg);
  const headers = await getSageX3AuthHeaders(cfg);

  return withSafeRetries(cfg.maxRetries, 'graphql', async () => {
    const res = await fetchWithTimeout(
      cfg.graphqlEndpoint,
      {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ query, variables }),
      },
      cfg.timeoutMs
    );

    if (!res.ok) {
      throw new SageX3ConnectorError(
        `Fallo HTTP ${res.status} en conector GraphQL Sage X3.`,
        `HTTP_${res.status}`,
        'graphql',
        res.status >= 500 || res.status === 429
      );
    }

    const json = (await res.json()) as {
      data?: TData;
      errors?: Array<{ message: string }>;
    };

    if (json.errors && json.errors.length > 0) {
      throw new SageX3ConnectorError(
        `Error de negocio GraphQL Sage X3: ${json.errors.map((e) => e.message).join('; ')}`,
        'GRAPHQL_BUSINESS_ERROR',
        'graphql',
        false
      );
    }

    if (!json.data) {
      throw new SageX3ConnectorError(
        'Respuesta GraphQL vacía desde Sage X3.',
        'GRAPHQL_EMPTY_RESPONSE',
        'graphql',
        false
      );
    }

    return json.data;
  });
}

export async function executeRestRequest<TData>(
  resourcePath: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT';
    body?: unknown;
    idempotencyKey?: string;
  } = {},
  cfg: SageX3RuntimeConfig = loadSageX3Config()
): Promise<TData> {
  assertSageX3Configured(cfg);
  const headers = await getSageX3AuthHeaders(cfg);
  const method = options.method ?? 'GET';
  const cleanPath = resourcePath.startsWith('/') ? resourcePath : `/${resourcePath}`;
  const url = `${cfg.restBaseUrl.replace(/\/$/, '')}${cleanPath}`;

  const canRetry = method === 'GET' || Boolean(options.idempotencyKey);

  return withSafeRetries(canRetry ? cfg.maxRetries : 0, 'rest', async () => {
    const res = await fetchWithTimeout(
      url,
      {
        method,
        headers: {
          ...headers,
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(options.idempotencyKey ? { 'Idempotency-Key': options.idempotencyKey } : {}),
        },
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      },
      cfg.timeoutMs
    );

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new SageX3ConnectorError(
        `Fallo HTTP ${res.status} en conector REST Syracuse (${cleanPath}): ${errText.slice(0, 200)}`,
        `HTTP_${res.status}`,
        'rest',
        res.status >= 500 || res.status === 429
      );
    }

    return (await res.json()) as TData;
  });
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function buildSoapSaveEnvelope(params: {
  poolAlias: string;
  userId: string;
  lang: string;
  publicName: string;
  inputXml: string;
}): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:wss="http://www.adonix.com/WSS">
  <soapenv:Header/>
  <soapenv:Body>
    <wss:save>
      <callContext>
        <codeLang>${escapeXml(params.lang)}</codeLang>
        <poolAlias>${escapeXml(params.poolAlias)}</poolAlias>
        <poolId/>
        <requestConfig>adxwss.optreturn=JSON</requestConfig>
      </callContext>
      <publicName>${escapeXml(params.publicName)}</publicName>
      <objectXml>${escapeXml(params.inputXml)}</objectXml>
    </wss:save>
  </soapenv:Body>
</soapenv:Envelope>`;
}

export async function executeSoapCall(
  publicName: string,
  inputXml: string,
  idempotencyKey?: string,
  cfg: SageX3RuntimeConfig = loadSageX3Config()
): Promise<{ rawResponse: string }> {
  assertSageX3Configured(cfg);
  const headers = await getSageX3AuthHeaders(cfg);
  const endpoint = cfg.soapWsdlUrl.replace(/\?wsdl$/i, '');
  const envelope = buildSoapSaveEnvelope({
    poolAlias: cfg.soapPoolAlias,
    userId: cfg.techUser,
    lang: 'SPA',
    publicName,
    inputXml,
  });

  const canRetry = Boolean(idempotencyKey);

  return withSafeRetries(canRetry ? cfg.maxRetries : 0, 'soap', async () => {
    const res = await fetchWithTimeout(
      endpoint,
      {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'text/xml; charset=utf-8',
          SOAPAction: '""',
          ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
        },
        body: envelope,
      },
      cfg.timeoutMs
    );

    const text = await res.text();
    if (!res.ok || text.includes('<faultstring>')) {
      throw new SageX3ConnectorError(
        `Error SOAP Sage X3 (${publicName}, HTTP ${res.status}): ${text.slice(0, 240)}`,
        'SOAP_FAULT',
        'soap',
        res.status >= 500
      );
    }

    return { rawResponse: text };
  });
}

export function buildGasBatchImportPayload(proposal: JournalProposal): string {
  const header = [
    'G',
    proposal.journalCode,
    proposal.company,
    proposal.site,
    proposal.accountingDate.replaceAll('-', ''),
    proposal.sourceDocumentRef,
    proposal.currency,
    proposal.idempotencyKey,
  ].join(';');

  const lines = proposal.lines.map((line) => {
    const sign = line.debit > 0 ? '1' : '-1';
    const amount = (line.debit > 0 ? line.debit : line.credit).toFixed(2);
    return [
      'D',
      line.lineNumber,
      line.accountCode,
      line.dimensionCode || '',
      line.taxCode || '',
      sign,
      amount,
      line.description.replaceAll(';', ','),
    ].join(';');
  });

  return [header, ...lines].join('\n');
}

export async function executeBatchImportExport(
  proposal: JournalProposal,
  cfg: SageX3RuntimeConfig = loadSageX3Config()
): Promise<{ batchPayload: string; erpDocumentNumber: string }> {
  const batchPayload = buildGasBatchImportPayload(proposal);

  if (cfg.dataSourceMode === 'mock') {
    const docSeq = proposal.proposalId.replace(/\D/g, '').slice(-5) || '00001';
    return {
      batchPayload,
      erpDocumentNumber: `X3-${proposal.journalCode}-2026-${docSeq}`,
    };
  }

  assertSageX3Configured(cfg);
  const res = await executeRestRequest<{ NUM?: string; documentNumber?: string }>(
    '/GAS/$import',
    {
      method: 'POST',
      idempotencyKey: proposal.idempotencyKey,
      body: {
        template: 'GAS',
        company: proposal.company,
        site: proposal.site,
        idempotencyKey: proposal.idempotencyKey,
        payload: batchPayload,
      },
    },
    cfg
  );

  return {
    batchPayload,
    erpDocumentNumber:
      res.documentNumber || res.NUM || `X3-${proposal.journalCode}-${Date.now()}`,
  };
}
