import { AuditLogEntry } from '@/types';
import {
  STORAGE_KEYS,
  isClientEnvironment,
  isDeveloperSession,
  resolveSessionCompanyId,
  safeLocalStorageGet,
  safeLocalStorageSet,
} from '../storage.base';

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'log-101',
    timestamp: '2026-03-04T11:00:00Z',
    actor: 'Budi Santoso, S.Kom., M.T.',
    actorRole: 'super_admin',
    action: 'UPLOAD_DOCUMENT',
    resourceType: 'document',
    resourceId: 'doc-004',
    resourceName: 'Kontrak_SaaS_Mitra_Solusi_Digital.pdf',
    details: 'Berhasil mengunggah dokumen kontrak multi-tahun untuk AI parsing',
    status: 'success',
    ipAddress: '182.253.112.44',
    companyId: 'comp-01',
    department: 'Legal & Corporate Governance',
  },
  {
    id: 'log-102',
    timestamp: '2026-03-04T10:05:00Z',
    actor: 'Rizky Pratama',
    actorRole: 'document_reviewer',
    action: 'UPLOAD_DOCUMENT',
    resourceType: 'document',
    resourceId: 'doc-003',
    resourceName: 'Purchase_Order_Kharisma_Hardware.pdf',
    details: 'Batch upload purchase order server rack IT',
    status: 'success',
    ipAddress: '182.253.112.89',
    companyId: 'comp-01',
    department: 'Enterprise IT & Security',
  },
  {
    id: 'log-103',
    timestamp: '2026-03-03T15:10:00Z',
    actor: 'Dewi Lestari, S.E., Ak., CA',
    actorRole: 'finance_supervisor',
    action: 'APPROVE_DOCUMENT',
    resourceType: 'document',
    resourceId: 'doc-002',
    resourceName: 'Invoice_Graha_Logistik_9014.pdf',
    details: 'Verifikasi human-in-the-loop selesai. Nilai invoice Rp 20.535.000 disetujui.',
    previousValue: 'Status: needs_review',
    newValue: 'Status: approved',
    status: 'success',
    ipAddress: '182.253.112.55',
    companyId: 'comp-01',
    department: 'Procurement & Vendor Management',
  },
  {
    id: 'log-104',
    timestamp: '2026-03-01T13:40:00Z',
    actor: 'Rizky Pratama',
    actorRole: 'document_reviewer',
    action: 'REJECT_DOCUMENT',
    resourceType: 'document',
    resourceId: 'doc-006',
    resourceName: 'Kuitansi_Sinar_Mandiri_ATK.pdf',
    details: 'Dokumen ditolak karena resolusi fisik buram dan cap tidak terbaca',
    previousValue: 'Status: needs_review',
    newValue: 'Status: rejected',
    status: 'warning',
    ipAddress: '182.253.112.89',
    companyId: 'comp-01',
    department: 'Accounts Payable Operation',
  },
  // ======================== COMPANY 2 (comp-02) ========================
  {
    id: 'log-201',
    timestamp: '2026-03-04T09:20:00Z',
    actor: 'Putri Anggraini, S.E.',
    actorRole: 'finance_supervisor',
    action: 'APPROVE_DOCUMENT',
    resourceType: 'document',
    resourceId: 'doc-008',
    resourceName: 'PO_Forklift_ColdStorage_Surabaya.pdf',
    details: 'PO pergudangan Tanjung Perak senilai Rp 112.000.000 disetujui.',
    previousValue: 'Status: needs_review',
    newValue: 'Status: approved',
    status: 'success',
    ipAddress: '103.144.88.21',
    companyId: 'comp-02',
    department: 'Warehouse & Inventory Control',
  },
  {
    id: 'log-202',
    timestamp: '2026-03-04T08:45:00Z',
    actor: 'Bagus Setiawan',
    actorRole: 'document_reviewer',
    action: 'UPLOAD_DOCUMENT',
    resourceType: 'document',
    resourceId: 'doc-007',
    resourceName: 'Invoice_Kontainer_TanjungPerak_411.pdf',
    details: 'Unggah tagihan kepelabuhanan kontainer cabang Surabaya ke antrean AI.',
    status: 'success',
    ipAddress: '103.144.88.25',
    companyId: 'comp-02',
    department: 'Finance & Invoicing',
  },
];

function resolveFallbackScopeCompanyId(): string {
  if (typeof window === 'undefined') return 'comp-01';
  try {
    const authRaw = sessionStorage.getItem('dokumenai_auth_session');
    if (authRaw) {
      const parsed = JSON.parse(authRaw) as { companyId?: string };
      if (parsed.companyId && parsed.companyId !== 'all') return parsed.companyId;
    }
    const scopeComp = sessionStorage.getItem('dokumenai_scope_company');
    if (scopeComp && scopeComp !== 'all') return scopeComp;
  } catch {
    // ignore storage errors
  }
  return 'comp-01';
}

export class AuditService {
  private static getAllRawLogs(): AuditLogEntry[] {
    if (!isClientEnvironment()) return INITIAL_AUDIT_LOGS;
    const stored = localStorage.getItem(STORAGE_KEYS.AUDIT);
    if (stored === null) {
      safeLocalStorageSet(STORAGE_KEYS.AUDIT, INITIAL_AUDIT_LOGS);
      return INITIAL_AUDIT_LOGS;
    }
    const parsed = safeLocalStorageGet<AuditLogEntry[]>(STORAGE_KEYS.AUDIT, INITIAL_AUDIT_LOGS);
    // Normalize any legacy untagged logs strictly to comp-01 so they never leak to other companies
    return parsed.map((log) => (log.companyId ? log : { ...log, companyId: 'comp-01' }));
  }

  static getLogs(companyId?: string): AuditLogEntry[] {
    const all = this.getAllRawLogs();
    if (!isClientEnvironment()) {
      if (!companyId || companyId === 'all') return all;
      return all.filter((log) => log.companyId === companyId);
    }
    const allowAll = isDeveloperSession();
    if (companyId === 'all' && allowAll) {
      return all;
    }
    const targetCompanyId =
      allowAll && companyId && companyId !== 'all'
        ? companyId
        : resolveSessionCompanyId();

    return all.filter((log) => log.companyId === targetCompanyId);
  }

  static getLogById(id: string, companyId?: string): AuditLogEntry | undefined {
    const logs = this.getLogs(companyId);
    return logs.find((l) => l.id === id);
  }

  /**
   * Append-only event logging. Modifikasi atau penghapusan log audit dilarang secara desain.
   */
  static recordEvent(
    entry: Omit<AuditLogEntry, 'id' | 'timestamp'> & { timestamp?: string }
  ): AuditLogEntry {
    const resolvedCompanyId =
      entry.companyId && entry.companyId !== 'all'
        ? entry.companyId
        : resolveFallbackScopeCompanyId();

    const newEntry: AuditLogEntry = {
      ...entry,
      companyId: resolvedCompanyId,
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: entry.timestamp || new Date().toISOString(),
    };

    if (isClientEnvironment()) {
      const logs = this.getAllRawLogs();
      logs.unshift(newEntry);
      safeLocalStorageSet(STORAGE_KEYS.AUDIT, logs);
    }

    return newEntry;
  }
}
