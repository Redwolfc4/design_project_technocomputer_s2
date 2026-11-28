import {
  STORAGE_KEYS,
  isClientEnvironment,
  isDeveloperSession,
  resolveSessionCompanyId,
  safeLocalStorageGet,
  safeLocalStorageSet,
} from '../storage.base';
import { AuditService } from '../audit/audit.service';

export interface IntegrationAuthConfig {
  bearerToken?: string;
  apiKeyHeaderName?: string;
  apiKeyValue?: string;
  basicUsername?: string;
  basicPassword?: string;
}

export interface IntegrationEndpoint {
  id: string;
  companyId: string;
  name: string;
  systemType: 'sap' | 'oracle' | 'djp_tax' | 'accurate' | 'generic';
  endpointUrl: string;
  authMethod: 'bearer' | 'basic' | 'apiKey';
  authConfig?: IntegrationAuthConfig;
  format: 'json' | 'csv' | 'xml';
  status: 'active' | 'inactive';
  lastSyncAt?: string;
  createdAt: string;
}

export const INITIAL_INTEGRATION_ENDPOINTS: IntegrationEndpoint[] = [
  {
    id: 'int-001',
    companyId: 'comp-01',
    name: 'SAP S/4HANA Finance Connector',
    systemType: 'sap',
    endpointUrl: 'https://sap-gateway.nusantara-tech.co.id/api/v2/invoices',
    authMethod: 'bearer',
    authConfig: {
      bearerToken: 'sap_demo_tok_9f4b8c2a1d7e6034',
    },
    format: 'json',
    status: 'active',
    lastSyncAt: '2026-03-04T08:30:00Z',
    createdAt: '2026-01-15T00:00:00Z',
  },
  {
    id: 'int-002',
    companyId: 'comp-01',
    name: 'DJP e-Faktur Pajak Gateway',
    systemType: 'djp_tax',
    endpointUrl: 'https://efaktur.pajak.go.id/api/v1/sync',
    authMethod: 'apiKey',
    authConfig: {
      apiKeyHeaderName: 'X-DJP-API-Key',
      apiKeyValue: 'djp_demo_key_7729104a',
    },
    format: 'csv',
    status: 'active',
    lastSyncAt: '2026-03-03T16:00:00Z',
    createdAt: '2026-01-20T00:00:00Z',
  },
  {
    id: 'int-003',
    companyId: 'comp-02',
    name: 'Oracle NetSuite Logistics Surabaya ERP',
    systemType: 'oracle',
    endpointUrl: 'https://oracle-erp.nusantara-logistik.co.id/api/v1/freight-bills',
    authMethod: 'bearer',
    authConfig: {
      bearerToken: 'ora_nls_live_7710a29bc8e4',
    },
    format: 'json',
    status: 'active',
    lastSyncAt: '2026-03-04T07:45:00Z',
    createdAt: '2026-02-05T00:00:00Z',
  },
];

export class IntegrationService {
  private static getAllRawIntegrations(): IntegrationEndpoint[] {
    if (!isClientEnvironment()) return INITIAL_INTEGRATION_ENDPOINTS;
    const stored = localStorage.getItem(STORAGE_KEYS.INTEGRATIONS);
    if (stored === null) {
      safeLocalStorageSet(STORAGE_KEYS.INTEGRATIONS, INITIAL_INTEGRATION_ENDPOINTS);
      return INITIAL_INTEGRATION_ENDPOINTS;
    }
    const parsed = safeLocalStorageGet<IntegrationEndpoint[]>(
      STORAGE_KEYS.INTEGRATIONS,
      INITIAL_INTEGRATION_ENDPOINTS
    );
    return parsed.map((item) => (item.companyId ? item : { ...item, companyId: 'comp-01' }));
  }

  static getIntegrations(companyId?: string): IntegrationEndpoint[] {
    const all = this.getAllRawIntegrations();
    if (!isClientEnvironment()) {
      if (!companyId || companyId === 'all') return all;
      return all.filter((i) => i.companyId === companyId);
    }
    const allowAll = isDeveloperSession();
    if (companyId === 'all' && allowAll) {
      return all;
    }
    const targetCompanyId =
      allowAll && companyId && companyId !== 'all'
        ? companyId
        : resolveSessionCompanyId();

    return all.filter((i) => i.companyId === targetCompanyId);
  }

  static addIntegration(
    data: Omit<IntegrationEndpoint, 'id' | 'createdAt' | 'companyId'> & { companyId?: string },
    actorName = 'Enterprise Architect'
  ): { success: boolean; integration: IntegrationEndpoint } {
    const resolvedCompanyId =
      data.companyId && data.companyId !== 'all' ? data.companyId : resolveSessionCompanyId();
    const list = this.getAllRawIntegrations();
    const item: IntegrationEndpoint = {
      ...data,
      companyId: resolvedCompanyId,
      id: `int-${Date.now().toString().slice(-4)}-${Math.random().toString(36).slice(2, 4)}`,
      createdAt: new Date().toISOString(),
    };
    list.unshift(item);
    safeLocalStorageSet(STORAGE_KEYS.INTEGRATIONS, list);

    AuditService.recordEvent({
      actor: actorName,
      actorRole: 'super_admin',
      action: 'INTEGRATION_CREATED',
      resourceType: 'system',
      resourceId: item.id,
      resourceName: item.name,
      details: `Menambahkan konfigurasi konektor integrasi: ${item.name} (${item.systemType})`,
      status: 'success',
      ipAddress: '127.0.0.1 (Web Demo)',
      companyId: item.companyId,
    });

    return { success: true, integration: item };
  }

  static updateIntegration(
    id: string,
    updates: Partial<Omit<IntegrationEndpoint, 'id' | 'createdAt'>>,
    actorName = 'Enterprise Architect',
    companyId?: string
  ): { success: boolean; integration?: IntegrationEndpoint; error?: string } {
    const scopedCompanyId =
      companyId && companyId !== 'all' ? companyId : resolveSessionCompanyId();
    const list = this.getAllRawIntegrations();
    const index = list.findIndex((i) => i.id === id);
    if (index === -1) {
      return { success: false, error: 'Konfigurasi integrasi tidak ditemukan.' };
    }
    if (!isDeveloperSession() && list[index].companyId !== scopedCompanyId) {
      return {
        success: false,
        error: 'Akses ditolak: Konektor integrasi milik perusahaan lain.',
      };
    }

    const updated: IntegrationEndpoint = {
      ...list[index],
      ...updates,
      companyId:
        isDeveloperSession() && updates.companyId && updates.companyId !== 'all'
          ? updates.companyId
          : list[index].companyId,
    };
    list[index] = updated;
    safeLocalStorageSet(STORAGE_KEYS.INTEGRATIONS, list);

    AuditService.recordEvent({
      actor: actorName,
      actorRole: 'super_admin',
      action: 'INTEGRATION_UPDATED',
      resourceType: 'system',
      resourceId: updated.id,
      resourceName: updated.name,
      details: `Memperbarui endpoint integrasi: ${updated.name}`,
      status: 'success',
      ipAddress: '127.0.0.1 (Web Demo)',
      companyId: updated.companyId,
    });

    return { success: true, integration: updated };
  }

  static deleteIntegration(
    id: string,
    actorName = 'Enterprise Architect',
    companyId?: string
  ): { success: boolean; error?: string } {
    const scopedCompanyId =
      companyId && companyId !== 'all' ? companyId : resolveSessionCompanyId();
    const list = this.getAllRawIntegrations();
    const target = list.find((i) => i.id === id);
    if (!target) return { success: false, error: 'Integrasi tidak ditemukan.' };
    if (!isDeveloperSession() && target.companyId !== scopedCompanyId) {
      return {
        success: false,
        error: 'Akses ditolak: Tidak dapat menghapus integrasi perusahaan lain.',
      };
    }

    const filtered = list.filter((i) => i.id !== id);
    safeLocalStorageSet(STORAGE_KEYS.INTEGRATIONS, filtered);

    AuditService.recordEvent({
      actor: actorName,
      actorRole: 'super_admin',
      action: 'INTEGRATION_DELETED',
      resourceType: 'system',
      resourceId: target.id,
      resourceName: target.name,
      details: `Menghapus konfigurasi integrasi: ${target.name}`,
      status: 'warning',
      ipAddress: '127.0.0.1 (Web Demo)',
      companyId: target.companyId,
    });

    return { success: true };
  }
}
