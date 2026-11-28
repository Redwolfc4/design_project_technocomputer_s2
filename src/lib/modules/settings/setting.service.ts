import { WorkspaceSettings } from '@/types';
import {
  STORAGE_KEYS,
  isClientEnvironment,
  resolveSessionCompanyId,
  safeLocalStorageGet,
  safeLocalStorageSet,
} from '../storage.base';
import { AuditService } from '../audit/audit.service';
import { CompanyService } from '../companies/company.service';

export const INITIAL_SETTINGS: WorkspaceSettings = {
  companyId: 'comp-01',
  workspaceName: 'Nusantara Enterprise Cloud Workspace',
  companyName: 'PT Nusantara Teknologi Cipta Tbk',
  taxId: '01.345.678.9-012.000',
  defaultCurrency: 'IDR',
  locale: 'id-ID',
  timezone: 'Asia/Jakarta',
  autoApproveConfidenceThreshold: 95,
  enableDuplicateDetection: true,
  defaultTaxRatePercent: 11,
  notificationEmail: 'finance-ops@nusantara-tech.co.id',
  webhookUrl: 'https://api.nusantara-tech.co.id/webhooks/dokumenai',
};

export const INITIAL_SETTINGS_BY_COMPANY: Record<string, WorkspaceSettings> = {
  'comp-01': INITIAL_SETTINGS,
  'comp-02': {
    companyId: 'comp-02',
    workspaceName: 'Nusantara Logistik Surabaya Workspace',
    companyName: 'PT Nusantara Logistik Semesta',
    taxId: '02.987.654.3-054.000',
    defaultCurrency: 'IDR',
    locale: 'id-ID',
    timezone: 'Asia/Jakarta',
    autoApproveConfidenceThreshold: 92,
    enableDuplicateDetection: true,
    defaultTaxRatePercent: 11,
    notificationEmail: 'invoicing-sby@nusantara-logistik.co.id',
    webhookUrl: 'https://hooks.nusantara-logistik.co.id/dokumenai/events',
  },
};

function buildDefaultSettingsForCompany(companyId: string): WorkspaceSettings {
  const preseeded = INITIAL_SETTINGS_BY_COMPANY[companyId];
  if (preseeded) return preseeded;

  const company = CompanyService.getCompanyById(companyId);
  const slug = (company?.code || companyId).toLowerCase().replace(/[^a-z0-9]/g, '');
  return {
    companyId,
    workspaceName: company ? `${company.name} Workspace` : 'Isolated Enterprise Workspace',
    companyName: company?.name || 'Enterprise Tenant',
    taxId: company?.taxId || '00.000.000.0-000.000',
    defaultCurrency: 'IDR',
    locale: 'id-ID',
    timezone: 'Asia/Jakarta',
    autoApproveConfidenceThreshold: 95,
    enableDuplicateDetection: true,
    defaultTaxRatePercent: 11,
    notificationEmail: `finance@${slug || 'company'}.co.id`,
    webhookUrl: '',
  };
}

export class SettingService {
  private static getSettingsMap(): Record<string, WorkspaceSettings> {
    if (!isClientEnvironment()) return INITIAL_SETTINGS_BY_COMPANY;
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (raw === null) {
      safeLocalStorageSet(STORAGE_KEYS.SETTINGS, INITIAL_SETTINGS_BY_COMPANY);
      return INITIAL_SETTINGS_BY_COMPANY;
    }

    const parsed = safeLocalStorageGet<Record<string, unknown>>(STORAGE_KEYS.SETTINGS, {});
    // Migrate legacy single-object settings automatically into comp-01 namespace
    if (parsed && typeof parsed.workspaceName === 'string') {
      const migrated: Record<string, WorkspaceSettings> = {
        ...INITIAL_SETTINGS_BY_COMPANY,
        'comp-01': { ...(parsed as unknown as WorkspaceSettings), companyId: 'comp-01' },
      };
      safeLocalStorageSet(STORAGE_KEYS.SETTINGS, migrated);
      return migrated;
    }

    return parsed as Record<string, WorkspaceSettings>;
  }

  static getSettings(companyId?: string): WorkspaceSettings {
    const rawTarget =
      companyId && companyId !== 'all' ? companyId : resolveSessionCompanyId();
    const targetCompanyId =
      rawTarget === 'all' ? CompanyService.getCompanies()[0]?.id || 'comp-01' : rawTarget;
    const map = this.getSettingsMap();
    if (map[targetCompanyId]) {
      return map[targetCompanyId];
    }

    const createdDefault = buildDefaultSettingsForCompany(targetCompanyId);
    if (isClientEnvironment()) {
      safeLocalStorageSet(STORAGE_KEYS.SETTINGS, {
        ...map,
        [targetCompanyId]: createdDefault,
      });
    }
    return createdDefault;
  }

  static updateSettings(
    updates: Partial<WorkspaceSettings>,
    actorName = 'Administrator Sistem',
    companyId?: string
  ): WorkspaceSettings {
    const targetCompanyId =
      companyId && companyId !== 'all'
        ? companyId
        : updates.companyId && updates.companyId !== 'all'
        ? updates.companyId
        : resolveSessionCompanyId();

    const map = this.getSettingsMap();
    const current = this.getSettings(targetCompanyId);
    const updated: WorkspaceSettings = {
      ...current,
      ...updates,
      companyId: targetCompanyId,
    };

    if (isClientEnvironment()) {
      safeLocalStorageSet(STORAGE_KEYS.SETTINGS, {
        ...map,
        [targetCompanyId]: updated,
      });

      CompanyService.updateCompany(targetCompanyId, {
        name: updated.companyName,
        taxId: updated.taxId,
      });

      AuditService.recordEvent({
        actor: actorName,
        actorRole: 'super_admin',
        action: 'SETTINGS_UPDATED',
        resourceType: 'workspace_settings',
        resourceId: `workspace-cfg-${targetCompanyId}`,
        resourceName: updated.workspaceName,
        details: `Memperbarui konfigurasi workspace & ambang batas AI untuk ${updated.companyName}`,
        status: 'success',
        ipAddress: '127.0.0.1 (Web Demo)',
        companyId: targetCompanyId,
      });

      window.dispatchEvent(new Event('dokumenai:companies-updated'));
    }

    return updated;
  }
}
