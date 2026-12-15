import type { Locale } from '../i18n';
import type {
  DataSourceMode,
  GovernancePolicy,
  SageX3ConfigStatus,
  SageX3Protocol,
} from '../types';

export interface SageX3RuntimeConfig {
  dataSourceMode: DataSourceMode;
  primaryProtocol: SageX3Protocol;
  company: string;
  site: string;
  currency: string;
  techUser: string;
  locale: string;
  baseUrl: string;
  graphqlEndpoint: string;
  restBaseUrl: string;
  soapWsdlUrl: string;
  soapPoolAlias: string;
  importExportUrl: string;
  authMode: 'oauth2' | 'basic';
  oauthTokenUrl: string;
  oauthClientId: string;
  oauthClientSecret: string;
  oauthScope: string;
  basicUsername: string;
  basicPassword: string;
  policy: GovernancePolicy;
  timeoutMs: number;
  maxRetries: number;
  enableFallbackOnMissingConfig: boolean;
}

function isPlaceholder(val: string | undefined): boolean {
  if (!val || !val.trim()) return true;
  const upper = val.trim().toUpperCase();
  return (
    upper.includes('TODO_SAGE_X3') ||
    upper.includes('MOCK_') ||
    upper.includes('EXAMPLE.COM') ||
    upper === 'MY_APP_URL'
  );
}

function parseNum(val: string | undefined, fallback: number): number {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function loadSageX3Config(): SageX3RuntimeConfig {
  const rawMode = (process.env.DATA_SOURCE_MODE ?? 'mock').toLowerCase();
  const dataSourceMode: DataSourceMode = rawMode === 'sage_x3' ? 'sage_x3' : 'mock';

  const rawProto = (process.env.SAGE_X3_PRIMARY_PROTOCOL ?? 'graphql').toLowerCase();
  const primaryProtocol: SageX3Protocol =
    rawProto === 'rest' || rawProto === 'soap' || rawProto === 'batch' ? rawProto : 'graphql';

  const rawAuth = (process.env.SAGE_X3_AUTH_MODE ?? 'oauth2').toLowerCase();
  const authMode: 'oauth2' | 'basic' = rawAuth === 'basic' ? 'basic' : 'oauth2';

  return {
    dataSourceMode,
    primaryProtocol,
    company: process.env.SAGE_X3_DEFAULT_COMPANY?.trim() || 'SOC01',
    site: process.env.SAGE_X3_DEFAULT_SITE?.trim() || 'MAD01',
    currency: process.env.SAGE_X3_DEFAULT_CURRENCY?.trim() || 'EUR',
    techUser: process.env.SAGE_X3_TECH_USER?.trim() || 'MOCK_X3_API_USER',
    locale: process.env.SAGE_X3_LOCALE?.trim() || 'es-ES',
    baseUrl: process.env.SAGE_X3_BASE_URL?.trim() || 'https://TODO_SAGE_X3_HOST.example.com',
    graphqlEndpoint:
      process.env.SAGE_X3_GRAPHQL_ENDPOINT?.trim() ||
      'https://TODO_SAGE_X3_HOST.example.com/xtrem/graphql',
    restBaseUrl:
      process.env.SAGE_X3_REST_BASE_URL?.trim() ||
      'https://TODO_SAGE_X3_HOST.example.com/api1/x3/erp/SEED',
    soapWsdlUrl:
      process.env.SAGE_X3_SOAP_WSDL_URL?.trim() ||
      'https://TODO_SAGE_X3_HOST.example.com/soap-wsdl/syracuse/collaboration/syracuse/CAdxWebServiceXmlCC?wsdl',
    soapPoolAlias: process.env.SAGE_X3_SOAP_POOL_ALIAS?.trim() || 'SEED',
    importExportUrl:
      process.env.SAGE_X3_IMPORT_EXPORT_URL?.trim() ||
      'https://TODO_SAGE_X3_HOST.example.com/api1/x3/erp/SEED/GAS',
    authMode,
    oauthTokenUrl:
      process.env.SAGE_X3_OAUTH_TOKEN_URL?.trim() ||
      'https://TODO_SAGE_X3_AUTH.example.com/oauth/token',
    oauthClientId: process.env.SAGE_X3_OAUTH_CLIENT_ID?.trim() || 'TODO_SAGE_X3_CLIENT_ID',
    oauthClientSecret:
      process.env.SAGE_X3_OAUTH_CLIENT_SECRET?.trim() || 'TODO_SAGE_X3_CLIENT_SECRET',
    oauthScope: process.env.SAGE_X3_OAUTH_SCOPE?.trim() || 'api.read api.write',
    basicUsername: process.env.SAGE_X3_BASIC_USERNAME?.trim() || 'TODO_SAGE_X3_BASIC_USER',
    basicPassword: process.env.SAGE_X3_BASIC_PASSWORD?.trim() || 'TODO_SAGE_X3_BASIC_PASSWORD',
    policy: {
      autoApproveLimit: parseNum(process.env.SAGE_X3_AUTO_APPROVE_LIMIT, 5000),
      priceTolerancePct: parseNum(process.env.SAGE_X3_PRICE_TOLERANCE_PCT, 1.5),
      qtyTolerancePct: parseNum(process.env.SAGE_X3_QTY_TOLERANCE_PCT, 2.0),
      bankFeeTolerance: parseNum(process.env.SAGE_X3_BANK_FEE_TOLERANCE, 15.0),
      decimalPrecision: 2,
    },
    timeoutMs: Math.max(2000, parseNum(process.env.SAGE_X3_TIMEOUT_MS, 12000)),
    maxRetries: Math.min(5, parseNum(process.env.SAGE_X3_MAX_RETRIES, 2)),
    enableFallbackOnMissingConfig:
      (process.env.SAGE_X3_ENABLE_FALLBACK_ON_MISSING_CONFIG ?? 'false').toLowerCase() === 'true',
  };
}

export function getSanitizedSageX3Status(
  cfg = loadSageX3Config(),
  locale: Locale = 'es'
): SageX3ConfigStatus {
  const isEn = locale === 'en';
  const missingFields: string[] = [];

  if (isPlaceholder(cfg.baseUrl)) missingFields.push('SAGE_X3_BASE_URL');
  if (cfg.primaryProtocol === 'graphql' && isPlaceholder(cfg.graphqlEndpoint)) {
    missingFields.push('SAGE_X3_GRAPHQL_ENDPOINT');
  }
  if (cfg.primaryProtocol === 'rest' && isPlaceholder(cfg.restBaseUrl)) {
    missingFields.push('SAGE_X3_REST_BASE_URL');
  }
  if (cfg.primaryProtocol === 'soap' && isPlaceholder(cfg.soapWsdlUrl)) {
    missingFields.push('SAGE_X3_SOAP_WSDL_URL');
  }
  if (cfg.authMode === 'oauth2') {
    if (isPlaceholder(cfg.oauthTokenUrl)) missingFields.push('SAGE_X3_OAUTH_TOKEN_URL');
    if (isPlaceholder(cfg.oauthClientId)) missingFields.push('SAGE_X3_OAUTH_CLIENT_ID');
    if (isPlaceholder(cfg.oauthClientSecret)) missingFields.push('SAGE_X3_OAUTH_CLIENT_SECRET');
  } else {
    if (isPlaceholder(cfg.basicUsername)) missingFields.push('SAGE_X3_BASIC_USERNAME');
    if (isPlaceholder(cfg.basicPassword)) missingFields.push('SAGE_X3_BASIC_PASSWORD');
  }
  if (isPlaceholder(cfg.techUser)) missingFields.push('SAGE_X3_TECH_USER');

  const sanitizeHost = (url: string) => {
    try {
      const parsed = new URL(url);
      return `${parsed.protocol}//${parsed.host}${parsed.pathname}`;
    } catch {
      return url;
    }
  };

  return {
    dataSourceMode: cfg.dataSourceMode,
    primaryProtocol: cfg.primaryProtocol,
    authMode: cfg.authMode,
    company: cfg.company,
    site: cfg.site,
    currency: cfg.currency,
    techUser: isPlaceholder(cfg.techUser)
      ? isEn
        ? 'Mock technical API user (mock)'
        : 'Usuario técnico de prueba (mock)'
      : cfg.techUser,
    autoApproveLimit: cfg.policy.autoApproveLimit,
    priceTolerancePct: cfg.policy.priceTolerancePct,
    qtyTolerancePct: cfg.policy.qtyTolerancePct,
    bankFeeTolerance: cfg.policy.bankFeeTolerance,
    timeoutMs: cfg.timeoutMs,
    maxRetries: cfg.maxRetries,
    hasRealEndpointsConfigured: missingFields.length === 0,
    missingFields,
    protocols: [
      {
        protocol: 'graphql',
        label: 'Sage X3 GraphQL API (Xtrem)',
        endpointPreview: sanitizeHost(cfg.graphqlEndpoint),
        configured: !isPlaceholder(cfg.graphqlEndpoint),
        usage: isEn
          ? 'Master catalog, purchase order, receipt queries, and typed mutations.'
          : 'Consultas de catálogos, pedidos, recepciones y mutaciones tipadas.',
      },
      {
        protocol: 'rest',
        label: isEn ? 'REST Web API (Syracuse Classes)' : 'REST Web API (Syracuse Clases)',
        endpointPreview: sanitizeHost(cfg.restBaseUrl),
        configured: !isPlaceholder(cfg.restBaseUrl),
        usage: isEn
          ? 'Read/write REST representations (PINVOICE, GACCOUNT, GACCDUDATE).'
          : 'Lectura/escritura de representaciones REST (PINVOICE, GACCOUNT, GACCDUDATE).',
      },
      {
        protocol: 'soap',
        label: 'SOAP Web Services (CAdxWebServiceXmlCC)',
        endpointPreview: sanitizeHost(cfg.soapWsdlUrl),
        configured: !isPlaceholder(cfg.soapWsdlUrl),
        usage: isEn
          ? 'Published subprograms and classic objects (GAS / BPC / BPS / PIH).'
          : 'Subprogramas publicados y objetos clásicos (GAS / BPC / BPS / PIH).',
      },
      {
        protocol: 'batch',
        label: isEn ? 'Import/Export & Batch (GAS Template)' : 'Import/Export & Batch (Modelo GAS)',
        endpointPreview: sanitizeHost(cfg.importExportUrl),
        configured: !isPlaceholder(cfg.importExportUrl),
        usage: isEn
          ? 'Batch generation and posting of journal entries using the GAS import template.'
          : 'Generación y envío por lotes de asientos contables en formato plantilla GAS.',
      },
    ],
  };
}
