import {
  STORAGE_KEYS,
  isClientEnvironment,
  isDeveloperSession,
  resolveSessionCompanyId,
  safeLocalStorageGet,
  safeLocalStorageSet,
} from '../storage.base';
import { DocumentType } from '@/types';
import { AuditService } from '../audit/audit.service';

export interface BatchItemDraft {
  id: string;
  fileName: string;
  fileSize: number;
  documentType: DocumentType;
  vendorName: string;
  fileNumber: string;
  nominal: number;
  currency?: string;
  status: 'draft' | 'ready' | 'processing' | 'completed' | 'failed';
  createdAt: string;
  companyId?: string;
  department?: string;
}

export const INITIAL_BATCH_ITEMS: BatchItemDraft[] = [
  {
    id: 'batch-draft-01',
    fileName: 'Faktur_Maret_PT_Telkom.pdf',
    fileSize: 2450000,
    documentType: 'tax_invoice',
    vendorName: 'PT Telkom Prima Nusantara',
    fileNumber: '010.002-26.99410123',
    nominal: 35000000,
    currency: 'IDR',
    status: 'ready',
    createdAt: new Date().toISOString(),
    companyId: 'comp-01',
    department: 'Finance, AP & Tax',
  },
  {
    id: 'batch-draft-02',
    fileName: 'PO_Vendor_Logistik_Jawa.pdf',
    fileSize: 1820000,
    documentType: 'purchase_order',
    vendorName: 'PT Jawa Angkutan Express',
    fileNumber: 'PO-2026-03-8821',
    nominal: 14250000,
    currency: 'IDR',
    status: 'draft',
    createdAt: new Date().toISOString(),
    companyId: 'comp-01',
    department: 'Procurement & Vendor Management',
  },
  {
    id: 'batch-draft-nls-01',
    fileName: 'Waybill_Armada_Surabaya_03.pdf',
    fileSize: 1960000,
    documentType: 'commercial_invoice',
    vendorName: 'PT Armada Trans Nusantara',
    fileNumber: 'INV/NLS/BATCH-204',
    nominal: 28400000,
    currency: 'IDR',
    status: 'ready',
    createdAt: new Date().toISOString(),
    companyId: 'comp-02',
    department: 'Operations & Fleet Logistics',
  },
];

export class BatchService {
  private static getAllRawBatches(): BatchItemDraft[] {
    if (!isClientEnvironment()) return INITIAL_BATCH_ITEMS;
    const stored = localStorage.getItem(STORAGE_KEYS.BATCHES);
    if (stored === null) {
      safeLocalStorageSet(STORAGE_KEYS.BATCHES, INITIAL_BATCH_ITEMS);
      return INITIAL_BATCH_ITEMS;
    }
    const parsed = safeLocalStorageGet<BatchItemDraft[]>(STORAGE_KEYS.BATCHES, INITIAL_BATCH_ITEMS);
    return parsed.map((b) => (b.companyId ? b : { ...b, companyId: 'comp-01' }));
  }

  static getBatches(companyId?: string): BatchItemDraft[] {
    const all = this.getAllRawBatches();
    if (!isClientEnvironment()) {
      if (!companyId || companyId === 'all') return all;
      return all.filter((b) => b.companyId === companyId);
    }
    const allowAll = isDeveloperSession();
    if (companyId === 'all' && allowAll) {
      return all;
    }
    const targetCompanyId =
      allowAll && companyId && companyId !== 'all'
        ? companyId
        : resolveSessionCompanyId();

    return all.filter((b) => b.companyId === targetCompanyId);
  }

  static addBatchDraft(
    item: Omit<BatchItemDraft, 'id' | 'createdAt'>,
    actorName = 'Operator Batch'
  ): { success: boolean; item: BatchItemDraft } {
    const resolvedCompanyId =
      item.companyId && item.companyId !== 'all' ? item.companyId : resolveSessionCompanyId();

    const batches = this.getAllRawBatches();
    const newItem: BatchItemDraft = {
      ...item,
      companyId: resolvedCompanyId,
      id: `batch-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 4)}`,
      createdAt: new Date().toISOString(),
    };
    batches.unshift(newItem);
    safeLocalStorageSet(STORAGE_KEYS.BATCHES, batches);

    AuditService.recordEvent({
      actor: actorName,
      actorRole: 'document_reviewer',
      action: 'BATCH_DRAFT_CREATED',
      resourceType: 'batch',
      resourceId: newItem.id,
      resourceName: newItem.fileName,
      details: `Menambahkan draf batch berkas: ${newItem.fileName} (${newItem.vendorName})`,
      status: 'success',
      ipAddress: '127.0.0.1 (Web Demo)',
      companyId: newItem.companyId,
      department: newItem.department,
    });

    return { success: true, item: newItem };
  }

  static updateBatchDraft(
    id: string,
    updates: Partial<Omit<BatchItemDraft, 'id' | 'createdAt'>>,
    actorName = 'Operator Batch',
    companyId?: string
  ): { success: boolean; item?: BatchItemDraft; error?: string } {
    const scopedCompanyId =
      companyId && companyId !== 'all' ? companyId : resolveSessionCompanyId();
    const batches = this.getAllRawBatches();
    const index = batches.findIndex((b) => b.id === id);
    if (index === -1) {
      return { success: false, error: 'Draf batch tidak ditemukan.' };
    }
    if (!isDeveloperSession() && batches[index].companyId !== scopedCompanyId) {
      return {
        success: false,
        error: 'Akses ditolak: Draf batch milik perusahaan lain.',
      };
    }

    const updated: BatchItemDraft = {
      ...batches[index],
      ...updates,
      companyId: batches[index].companyId,
    };
    batches[index] = updated;
    safeLocalStorageSet(STORAGE_KEYS.BATCHES, batches);

    AuditService.recordEvent({
      actor: actorName,
      actorRole: 'document_reviewer',
      action: 'BATCH_DRAFT_UPDATED',
      resourceType: 'batch',
      resourceId: updated.id,
      resourceName: updated.fileName,
      details: `Memperbarui parameter draf batch: ${updated.fileName}`,
      status: 'success',
      ipAddress: '127.0.0.1 (Web Demo)',
      companyId: updated.companyId,
      department: updated.department,
    });

    return { success: true, item: updated };
  }

  static deleteBatchDraft(
    id: string,
    actorName = 'Operator Batch',
    companyId?: string
  ): { success: boolean; error?: string } {
    const scopedCompanyId =
      companyId && companyId !== 'all' ? companyId : resolveSessionCompanyId();
    const batches = this.getAllRawBatches();
    const target = batches.find((b) => b.id === id);
    if (!target) return { success: false, error: 'Draf batch tidak ditemukan.' };
    if (!isDeveloperSession() && target.companyId !== scopedCompanyId) {
      return { success: false, error: 'Akses ditolak: Draf batch milik perusahaan lain.' };
    }

    const filtered = batches.filter((b) => b.id !== id);
    safeLocalStorageSet(STORAGE_KEYS.BATCHES, filtered);

    AuditService.recordEvent({
      actor: actorName,
      actorRole: 'document_reviewer',
      action: 'BATCH_DRAFT_DELETED',
      resourceType: 'batch',
      resourceId: target.id,
      resourceName: target.fileName,
      details: `Menghapus draf batch berkas: ${target.fileName}`,
      status: 'warning',
      ipAddress: '127.0.0.1 (Web Demo)',
      companyId: target.companyId,
      department: target.department,
    });

    return { success: true };
  }
}
