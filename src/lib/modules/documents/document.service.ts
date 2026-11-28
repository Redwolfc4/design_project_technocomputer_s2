import { DocumentRecord, DocumentStatus } from '@/types';
import { INITIAL_MOCK_DOCUMENTS } from '@/lib/mocks/documents';
import {
  STORAGE_KEYS,
  isClientEnvironment,
  isDeveloperSession,
  resolveSessionCompanyId,
  safeLocalStorageGet,
  safeLocalStorageSet,
} from '../storage.base';
import { AuditService } from '../audit/audit.service';

export class DocumentService {
  private static getAllRawDocuments(): DocumentRecord[] {
    if (!isClientEnvironment()) return INITIAL_MOCK_DOCUMENTS;
    const stored = localStorage.getItem(STORAGE_KEYS.DOCUMENTS);
    if (stored === null) {
      safeLocalStorageSet(STORAGE_KEYS.DOCUMENTS, INITIAL_MOCK_DOCUMENTS);
      return INITIAL_MOCK_DOCUMENTS;
    }
    const parsed = safeLocalStorageGet<DocumentRecord[]>(STORAGE_KEYS.DOCUMENTS, INITIAL_MOCK_DOCUMENTS);
    // Normalize legacy untagged documents strictly to comp-01 so they cannot leak into other tenants
    return parsed.map((d) => (d.companyId ? d : { ...d, companyId: 'comp-01' }));
  }

  static getDocuments(companyId?: string): DocumentRecord[] {
    const allDocs = this.getAllRawDocuments();
    if (!isClientEnvironment()) {
      if (!companyId || companyId === 'all') return allDocs;
      return allDocs.filter((d) => d.companyId === companyId);
    }
    const allowAll = isDeveloperSession();
    if (companyId === 'all' && allowAll) {
      return allDocs;
    }
    const targetCompanyId =
      allowAll && companyId && companyId !== 'all'
        ? companyId
        : resolveSessionCompanyId();

    return allDocs.filter((d) => d.companyId === targetCompanyId);
  }

  static getDocumentById(id: string, companyId?: string): DocumentRecord | undefined {
    return this.getDocuments(companyId).find((d) => d.id === id);
  }

  static createDocument(
    doc: DocumentRecord,
    actorName = 'Petugas Unggah Dokumen'
  ): { success: boolean; document: DocumentRecord } {
    const resolvedCompanyId =
      doc.companyId && doc.companyId !== 'all' ? doc.companyId : resolveSessionCompanyId();

    const scopedDoc: DocumentRecord = {
      ...doc,
      companyId: resolvedCompanyId,
    };

    const docs = this.getAllRawDocuments();
    docs.unshift(scopedDoc);
    safeLocalStorageSet(STORAGE_KEYS.DOCUMENTS, docs);

    AuditService.recordEvent({
      actor: actorName,
      actorRole: 'document_reviewer',
      action: 'UPLOAD_DOCUMENT',
      resourceType: 'document',
      resourceId: scopedDoc.id,
      resourceName: scopedDoc.fileName || scopedDoc.title,
      details: `Mengunggah dokumen ${scopedDoc.fileNumber} (${scopedDoc.vendorName})`,
      status: 'success',
      ipAddress: '127.0.0.1 (Web Demo)',
      companyId: scopedDoc.companyId,
      department: scopedDoc.department,
    });

    return { success: true, document: scopedDoc };
  }

  static updateMetadata(
    id: string,
    metadata: {
      fileNumber?: string;
      vendorName?: string;
      vendorTaxId?: string;
      totalAmount?: number;
      subtotal?: number;
      taxAmount?: number;
      currency?: string;
      notes?: string;
    },
    actorName = 'Staff Administrasi',
    companyId?: string
  ): { success: boolean; document?: DocumentRecord; error?: string } {
    const scopedCompanyId =
      companyId && companyId !== 'all' ? companyId : resolveSessionCompanyId();
    const docs = this.getAllRawDocuments();
    const index = docs.findIndex((d) => d.id === id);
    if (index === -1) {
      return { success: false, error: 'Dokumen tidak ditemukan.' };
    }

    const current = docs[index];
    if (!isDeveloperSession() && current.companyId !== scopedCompanyId) {
      return {
        success: false,
        error: 'Akses ditolak: Dokumen berada di luar scope perusahaan Anda.',
      };
    }

    if (current.status === 'approved' || current.status === 'rejected') {
      return {
        success: false,
        error: `Dokumen dengan status '${current.status}' terkunci dari modifikasi metadata.`,
      };
    }

    const prevVendor = current.vendorName;
    const prevCurrency = current.currency;
    const { notes: noteText, ...scalarMetadata } = metadata;

    // Keep extracted fields in sync with updated document-level metadata
    const syncedFields = current.fields.map((field) => {
      if (
        scalarMetadata.fileNumber !== undefined &&
        ['nsfp', 'invoice_number', 'document_number', 'po_number', 'contract_number', 'bupot_number', 'receipt_number'].includes(field.key)
      ) {
        return { ...field, value: scalarMetadata.fileNumber, isEdited: field.value !== scalarMetadata.fileNumber || field.isEdited };
      }
      if (
        scalarMetadata.vendorName !== undefined &&
        ['vendor_name', 'supplier_name', 'party_name'].includes(field.key)
      ) {
        return { ...field, value: scalarMetadata.vendorName, isEdited: field.value !== scalarMetadata.vendorName || field.isEdited };
      }
      if (
        scalarMetadata.vendorTaxId !== undefined &&
        ['vendor_npwp', 'vendor_tax_id', 'npwp'].includes(field.key)
      ) {
        return { ...field, value: scalarMetadata.vendorTaxId, isEdited: field.value !== scalarMetadata.vendorTaxId || field.isEdited };
      }
      if (
        scalarMetadata.totalAmount !== undefined &&
        ['total_amount', 'grand_total', 'contract_value'].includes(field.key)
      ) {
        return { ...field, value: scalarMetadata.totalAmount, isEdited: field.value !== scalarMetadata.totalAmount || field.isEdited };
      }
      return field;
    });

    const updated: DocumentRecord = {
      ...current,
      ...scalarMetadata,
      companyId: current.companyId,
      fields: syncedFields,
      notes: noteText
        ? [
            ...current.notes,
            {
              id: `note-${Date.now()}`,
              author: actorName,
              authorRole: 'Editor',
              timestamp: new Date().toISOString(),
              message: noteText,
              type: 'note',
            },
          ]
        : current.notes,
    };

    docs[index] = updated;
    safeLocalStorageSet(STORAGE_KEYS.DOCUMENTS, docs);

    AuditService.recordEvent({
      actor: actorName,
      actorRole: 'document_reviewer',
      action: 'UPDATE_DOCUMENT',
      resourceType: 'document',
      resourceId: updated.id,
      resourceName: updated.fileName,
      details: `Memperbarui metadata dokumen ${updated.fileNumber}`,
      previousValue: `Vendor: ${prevVendor}, Total: ${prevCurrency} ${current.totalAmount}`,
      newValue: `Vendor: ${updated.vendorName}, Total: ${updated.currency} ${updated.totalAmount}`,
      status: 'success',
      ipAddress: '127.0.0.1 (Web Demo)',
      companyId: updated.companyId,
      department: updated.department,
    });

    return { success: true, document: updated };
  }

  static deleteDocument(
    id: string,
    actorName = 'Admin Sistem',
    companyId?: string
  ): { success: boolean; error?: string } {
    const scopedCompanyId =
      companyId && companyId !== 'all' ? companyId : resolveSessionCompanyId();
    const docs = this.getAllRawDocuments();
    const target = docs.find((d) => d.id === id);
    if (!target) {
      return { success: false, error: 'Dokumen tidak ditemukan.' };
    }
    if (!isDeveloperSession() && target.companyId !== scopedCompanyId) {
      return {
        success: false,
        error: 'Akses ditolak: Anda tidak berwenang menghapus dokumen perusahaan lain.',
      };
    }

    if (target.status === 'approved') {
      return {
        success: false,
        error: 'Dokumen yang telah Disetujui (Approved) tidak dapat dihapus untuk menjaga keabsahan pembukuan!',
      };
    }

    const filtered = docs.filter((d) => d.id !== id);
    safeLocalStorageSet(STORAGE_KEYS.DOCUMENTS, filtered);

    AuditService.recordEvent({
      actor: actorName,
      actorRole: 'super_admin',
      action: 'DELETE_DOCUMENT',
      resourceType: 'document',
      resourceId: target.id,
      resourceName: target.fileName,
      details: `Menghapus dokumen antrean/draf: ${target.fileNumber} (${target.fileName})`,
      status: 'warning',
      ipAddress: '127.0.0.1 (Web Demo)',
      companyId: target.companyId,
      department: target.department,
    });

    return { success: true };
  }

  static updateStatus(
    id: string,
    status: DocumentStatus,
    actorName: string,
    note?: string,
    companyId?: string
  ): { success: boolean; document?: DocumentRecord; error?: string } {
    const scopedCompanyId =
      companyId && companyId !== 'all' ? companyId : resolveSessionCompanyId();
    const docs = this.getAllRawDocuments();
    const index = docs.findIndex((d) => d.id === id);
    if (index === -1) {
      return { success: false, error: 'Dokumen tidak ditemukan.' };
    }

    const doc = docs[index];
    if (!isDeveloperSession() && doc.companyId !== scopedCompanyId) {
      return {
        success: false,
        error: 'Akses ditolak: Dokumen berada di luar scope perusahaan aktif.',
      };
    }

    if (doc.status === 'approved' || doc.status === 'rejected') {
      return {
        success: false,
        error: `Dokumen ${id} berstatus final '${doc.status}'. Status terkunci.`,
      };
    }

    const prevStatus = doc.status;
    doc.status = status;
    if (status === 'approved' || status === 'rejected') {
      doc.verifiedAt = new Date().toISOString();
    }

    doc.auditHistory.unshift({
      timestamp: new Date().toISOString(),
      actor: actorName,
      action: `STATUS_CHANGE_TO_${status.toUpperCase()}`,
      details: note || `Status diubah dari ${prevStatus} menjadi ${status}`,
    });

    if (note) {
      doc.notes.push({
        id: `note-${Date.now()}`,
        author: actorName,
        authorRole: 'Reviewer',
        timestamp: new Date().toISOString(),
        message: note,
        type: status === 'rejected' ? 'correction_request' : 'note',
      });
    }

    docs[index] = doc;
    safeLocalStorageSet(STORAGE_KEYS.DOCUMENTS, docs);

    AuditService.recordEvent({
      actor: actorName,
      actorRole: 'finance_supervisor',
      action: `DOCUMENT_${status.toUpperCase()}`,
      resourceType: 'document',
      resourceId: doc.id,
      resourceName: doc.fileName,
      details: note || `Verifikasi dokumen selesai dengan status ${status}`,
      previousValue: `Status: ${prevStatus}`,
      newValue: `Status: ${status}`,
      status: status === 'rejected' ? 'warning' : 'success',
      ipAddress: '127.0.0.1 (Web Demo)',
      companyId: doc.companyId,
      department: doc.department,
    });

    return { success: true, document: doc };
  }
}
