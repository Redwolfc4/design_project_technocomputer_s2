import { DocumentRecord, AuditLogEntry, UserPersona, WorkspaceSettings, DocumentStatus } from '@/types';
import { DocumentService } from '../modules/documents/document.service';
import { AuditService, INITIAL_AUDIT_LOGS } from '../modules/audit/audit.service';
import { SettingService, INITIAL_SETTINGS_BY_COMPANY } from '../modules/settings/setting.service';
import { CompanyService, INITIAL_COMPANIES, INITIAL_DEPARTMENTS } from '../modules/companies/company.service';
import { DEMO_PERSONAS } from '../constants/personas';
import {
  STORAGE_KEYS,
  safeLocalStorageGet,
  safeLocalStorageSet,
  isClientEnvironment,
  safeLocalStorageRemove,
} from '../modules/storage.base';
import { INITIAL_MOCK_DOCUMENTS } from './documents';
import { INITIAL_RBAC_USERS } from './rbacUsers';
import { INITIAL_BATCH_ITEMS } from '../modules/batches/batch.service';
import { INITIAL_INTEGRATION_ENDPOINTS } from '../modules/integrations/integration.service';

export class MockDocumentService {
  static getDocuments(companyId?: string): DocumentRecord[] {
    return DocumentService.getDocuments(companyId);
  }

  static getDocumentById(id: string, companyId?: string): DocumentRecord | undefined {
    return DocumentService.getDocumentById(id, companyId);
  }

  static saveDocument(doc: DocumentRecord, companyId?: string): void {
    const existing = DocumentService.getDocumentById(doc.id, companyId);
    if (existing) {
      const storedRaw = safeLocalStorageGet<DocumentRecord[]>(
        STORAGE_KEYS.DOCUMENTS,
        INITIAL_MOCK_DOCUMENTS
      );
      const index = storedRaw.findIndex(
        (d) => d.id === doc.id && (!companyId || d.companyId === companyId)
      );
      if (index >= 0) {
        if (storedRaw[index].status === 'approved' || storedRaw[index].status === 'rejected') {
          return;
        }
        storedRaw[index] = { ...doc, companyId: existing.companyId };
        safeLocalStorageSet(STORAGE_KEYS.DOCUMENTS, storedRaw);
      }
    } else {
      DocumentService.createDocument(doc);
    }
  }

  static updateDocumentStatus(
    id: string,
    status: DocumentStatus,
    actorName: string,
    note?: string,
    companyId?: string
  ): DocumentRecord | undefined {
    const res = DocumentService.updateStatus(id, status, actorName, note, companyId);
    return res.document;
  }

  static getCurrentUser(): UserPersona {
    if (!isClientEnvironment()) return DEMO_PERSONAS.finance_supervisor;
    const stored = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (stored === null) {
      safeLocalStorageSet(STORAGE_KEYS.CURRENT_USER, DEMO_PERSONAS.finance_supervisor);
      return DEMO_PERSONAS.finance_supervisor;
    }
    const parsed = safeLocalStorageGet<UserPersona>(
      STORAGE_KEYS.CURRENT_USER,
      DEMO_PERSONAS.finance_supervisor
    );
    return parsed.companyId ? parsed : { ...parsed, companyId: 'comp-01' };
  }

  static setCurrentUser(persona: UserPersona): void {
    const scoped = persona.companyId ? persona : { ...persona, companyId: 'comp-01' };
    safeLocalStorageSet(STORAGE_KEYS.CURRENT_USER, scoped);
  }

  static getAuditLogs(companyId?: string): AuditLogEntry[] {
    return AuditService.getLogs(companyId);
  }

  static addAuditLog(entry: Omit<AuditLogEntry, 'id'>): void {
    AuditService.recordEvent(entry);
  }

  static getSettings(companyId?: string): WorkspaceSettings {
    return SettingService.getSettings(companyId);
  }

  static updateSettings(
    settings: Partial<WorkspaceSettings>,
    actorName?: string,
    companyId?: string
  ): WorkspaceSettings {
    return SettingService.updateSettings(settings, actorName, companyId);
  }

  static resetDemoData(): void {
    if (!isClientEnvironment()) return;
    safeLocalStorageRemove(STORAGE_KEYS.COMPANIES);
    safeLocalStorageRemove(STORAGE_KEYS.DEPARTMENTS);
    safeLocalStorageRemove(STORAGE_KEYS.DOCUMENTS);
    safeLocalStorageRemove(STORAGE_KEYS.AUDIT);
    safeLocalStorageRemove(STORAGE_KEYS.CURRENT_USER);
    safeLocalStorageRemove(STORAGE_KEYS.SETTINGS);
    safeLocalStorageRemove(STORAGE_KEYS.MEMBERS);
    safeLocalStorageRemove(STORAGE_KEYS.BATCHES);
    safeLocalStorageRemove(STORAGE_KEYS.INTEGRATIONS);

    safeLocalStorageSet(STORAGE_KEYS.COMPANIES, INITIAL_COMPANIES);
    safeLocalStorageSet(STORAGE_KEYS.DEPARTMENTS, INITIAL_DEPARTMENTS);
    safeLocalStorageSet(STORAGE_KEYS.DOCUMENTS, INITIAL_MOCK_DOCUMENTS);
    safeLocalStorageSet(STORAGE_KEYS.AUDIT, INITIAL_AUDIT_LOGS);
    safeLocalStorageSet(STORAGE_KEYS.CURRENT_USER, DEMO_PERSONAS.finance_supervisor);
    safeLocalStorageSet(STORAGE_KEYS.SETTINGS, INITIAL_SETTINGS_BY_COMPANY);
    safeLocalStorageSet(STORAGE_KEYS.MEMBERS, INITIAL_RBAC_USERS);
    safeLocalStorageSet(STORAGE_KEYS.BATCHES, INITIAL_BATCH_ITEMS);
    safeLocalStorageSet(STORAGE_KEYS.INTEGRATIONS, INITIAL_INTEGRATION_ENDPOINTS);
    CompanyService.resetCompanies();
  }
}
