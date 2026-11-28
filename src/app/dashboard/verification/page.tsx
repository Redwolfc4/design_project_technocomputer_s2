'use client';

import React, { Suspense, useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Topbar } from '@/components/layout/Topbar';
import { PageHeader } from '@/components/shared/PageHeader';
import {
  DataTableToolbar,
  DataTableEmptyState,
  FilterConfig,
  DateRangeValue,
} from '@/components/shared/data-table';
import { VerificationProvider, useVerification } from '@/context/VerificationContext';
import { useAppScope } from '@/context/ScopeContext';
import { useToast } from '@/context/ToastContext';
import { formatIDR, getDocumentTypeLabel, getStatusBadgeInfo } from '@/lib/utils/formatters';
import {
  CheckIcon,
  XIcon,
  AlertTriangleIcon,
  Edit3Icon,
  SaveIcon,
} from '@/components/ui/icons';

function VerificationWorkspaceInner() {
  const {
    documents,
    activeDocId,
    activeDoc,
    activeDraft,
    selectedFieldId,
    isEditMode,
    selectDocument,
    setSelectedFieldId,
    toggleEditMode,
    cancelEdit,
    saveEdit,
    updateFieldDraft,
    updateNoteDraft,
    approveDocument,
    rejectDocument,
  } = useVerification();

  const {
    activeCompanyId,
    setActiveCompanyId,
    allowedCompanies,
    canChangeCompany,
    activeDepartmentId,
    setActiveDepartmentId,
    allowedDepartments,
    canChangeDepartment,
    activeDepartment,
  } = useAppScope();
  const toast = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [confidenceFilter, setConfidenceFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState<DateRangeValue>({ preset: 'all' });

  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      // 0. Strict Scope Isolation (per-company & department; 'all' allowed exclusively for developer)
      if (activeCompanyId !== 'all' && doc.companyId !== activeCompanyId) return false;
      if (activeDepartment && activeDepartment.id !== 'all') {
        const docDept = (doc as unknown as { department?: string }).department;
        if (docDept && docDept.toLowerCase() !== activeDepartment.name.toLowerCase()) {
          return false;
        }
      }

      if (statusFilter !== 'all' && doc.status !== statusFilter) return false;
      if (typeFilter !== 'all' && doc.documentType !== typeFilter) return false;

      if (confidenceFilter === 'high' && doc.confidence < 90) return false;
      if (confidenceFilter === 'medium' && (doc.confidence < 80 || doc.confidence >= 90)) return false;
      if (confidenceFilter === 'low' && doc.confidence >= 80) return false;

      if (dateRange && dateRange.preset !== 'all' && doc.uploadedAt) {
        const docDate = new Date(doc.uploadedAt);
        if (dateRange.from) {
          const fromDate = new Date(dateRange.from);
          fromDate.setHours(0, 0, 0, 0);
          if (docDate < fromDate) return false;
        }
        if (dateRange.to) {
          const toDate = new Date(dateRange.to);
          toDate.setHours(23, 59, 59, 999);
          if (docDate > toDate) return false;
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchNumber = doc.fileNumber.toLowerCase().includes(q);
        const matchVendor = doc.vendorName.toLowerCase().includes(q);
        const matchTitle = doc.title.toLowerCase().includes(q);
        const matchTaxId = (doc.vendorTaxId || '').toLowerCase().includes(q);
        if (!matchNumber && !matchVendor && !matchTitle && !matchTaxId) return false;
      }

      return true;
    });
  }, [
    documents,
    activeCompanyId,
    activeDepartment,
    statusFilter,
    typeFilter,
    confidenceFilter,
    dateRange,
    searchQuery,
  ]);

  // Sinkronkan activeDoc agar tetap berada dalam hasil filter jika tersedia
  useEffect(() => {
    if (filteredDocuments.length === 0) return;
    if (!activeDocId || !filteredDocuments.some((d) => d.id === activeDocId)) {
      const timer = setTimeout(() => {
        selectDocument(filteredDocuments[0].id);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [filteredDocuments, activeDocId, selectDocument]);

  const isFilterActive =
    searchQuery.trim() !== '' ||
    statusFilter !== 'all' ||
    typeFilter !== 'all' ||
    confidenceFilter !== 'all' ||
    Boolean(dateRange && dateRange.preset !== 'all') ||
    (canChangeCompany && activeCompanyId !== 'all') ||
    (canChangeDepartment && activeDepartmentId !== 'all');

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setTypeFilter('all');
    setConfidenceFilter('all');
    setDateRange({ preset: 'all' });
    if (canChangeCompany) setActiveCompanyId('all');
    if (canChangeDepartment) setActiveDepartmentId('all');
    toast.info('Filter antrean verifikasi berhasil direset.', { title: 'Filter Direset' });
  };

  const companyCodeMap = useMemo(() => {
    const map = new Map<string, string>();
    allowedCompanies.forEach((c) => map.set(c.id, c.code));
    return map;
  }, [allowedCompanies]);

  const filterConfigs: FilterConfig[] = useMemo(
    () => [
      ...(canChangeCompany
        ? [
            {
              id: 'companyScope',
              label: 'Perusahaan (Scope)',
              type: 'select' as const,
              placeholder: 'Semua Perusahaan',
              searchable: true,
              options: [
                { label: 'Semua Perusahaan', value: 'all' },
                ...allowedCompanies.map((c) => ({ label: `${c.code} · ${c.name}`, value: c.id })),
              ],
              selectedValue: activeCompanyId,
              onChange: (val: string | string[]) => setActiveCompanyId(val as string),
            },
          ]
        : []),
      ...(canChangeDepartment
        ? [
            {
              id: 'departmentScope',
              label: 'Departemen',
              type: 'select' as const,
              placeholder: 'Semua Departemen',
              searchable: true,
              options: [
                { label: 'Semua Departemen', value: 'all' },
                ...allowedDepartments.map((d) => ({ label: `${d.code} - ${d.name}`, value: d.id })),
              ],
              selectedValue: activeDepartmentId,
              onChange: (val: string | string[]) => setActiveDepartmentId(val as string),
            },
          ]
        : []),
      {
        id: 'status',
        label: 'Status Verifikasi',
        type: 'select',
        placeholder: 'Semua Status',
        options: [
          { label: 'Semua Status', value: 'all' },
          { label: 'Perlu Verifikasi', value: 'needs_review' },
          { label: 'Telah Disetujui', value: 'approved' },
          { label: 'Ditolak', value: 'rejected' },
        ],
        selectedValue: statusFilter,
        onChange: (val) => setStatusFilter(val),
      },
      {
        id: 'documentType',
        label: 'Jenis Dokumen',
        type: 'select',
        placeholder: 'Semua Tipe',
        options: [
          { label: 'Semua Tipe', value: 'all' },
          { label: 'Faktur Pajak (e-Faktur)', value: 'tax_invoice' },
          { label: 'Invoice Komersial', value: 'commercial_invoice' },
          { label: 'Purchase Order (PO)', value: 'purchase_order' },
          { label: 'Kontrak Perjanjian', value: 'contract' },
          { label: 'Bukti Potong PPh 23', value: 'withholding_tax' },
          { label: 'Kuitansi / Nota', value: 'receipt' },
        ],
        selectedValue: typeFilter,
        onChange: (val) => setTypeFilter(val),
        searchable: true,
      },
      {
        id: 'confidence',
        label: 'Tingkat Akurasi AI',
        type: 'select',
        placeholder: 'Semua Skor',
        options: [
          { label: 'Semua Skor Akurasi', value: 'all' },
          { label: 'Tinggi (≥ 90%)', value: 'high' },
          { label: 'Perlu Tinjauan (80% - 89%)', value: 'medium' },
          { label: 'Kritis / Rendah (< 80%)', value: 'low' },
        ],
        selectedValue: confidenceFilter,
        onChange: (val) => setConfidenceFilter(val),
      },
      {
        id: 'dateRange',
        label: 'Rentang Tanggal Masuk',
        type: 'date-range',
        placeholder: 'Semua Waktu',
        selectedValue: dateRange,
        onChange: (val) => setDateRange(val as DateRangeValue),
      },
    ],
    [
      canChangeCompany,
      allowedCompanies,
      activeCompanyId,
      setActiveCompanyId,
      canChangeDepartment,
      allowedDepartments,
      activeDepartmentId,
      setActiveDepartmentId,
      statusFilter,
      typeFilter,
      confidenceFilter,
      dateRange,
    ]
  );

  const pendingList = documents.filter((d) => d.status === 'needs_review');
  const pendingFilteredCount = filteredDocuments.filter((d) => d.status === 'needs_review').length;
  const displayedDoc =
    activeDoc && filteredDocuments.some((d) => d.id === activeDoc.id) ? activeDoc : null;
  const displayedDraft = displayedDoc ? activeDraft : null;
  const isFinalStatus =
    displayedDoc?.status === 'approved' || displayedDoc?.status === 'rejected';

  return (
    <div className="flex-1 flex flex-col min-h-screen xl:h-screen xl:overflow-hidden min-w-0">
      <Topbar
        title="Human-in-the-Loop Verification Workspace"
        subtitle="Verifikasi berdampingan: Pratinjau berkas asli dengan anotasi visual & formulir koreksi nilai AI"
        onSearch={(q) => setSearchQuery(q)}
      />

        <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-6 2xl:px-10 py-5 sm:py-6 flex flex-col gap-4 sm:gap-5 min-w-0 min-h-0">
          <PageHeader
            title="Antrean Verifikasi & Rekonsiliasi HITL"
            subtitle="Verifikasi berdampingan: pratinjau berkas asli dengan anotasi visual & formulir koreksi nilai AI."
            badge={{
              label: pendingList.length > 0 ? `${pendingList.length} Antrean Verifikasi` : 'Workspace Verifikasi',
              variant: 'info',
            }}
            className="shrink-0"
          />

          <DataTableToolbar
            compact
            className="shrink-0 relative z-20"
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Cari nomor faktur, nama vendor, NPWP, atau judul berkas..."
            filters={filterConfigs}
            totalFiltered={filteredDocuments.length}
            totalUnfiltered={documents.length}
            entityName="dokumen"
            isFilterActive={isFilterActive}
            onResetFilters={handleResetFilters}
            extraActions={
              isFilterActive ? (
                <span className="text-[11px] font-semibold text-[#64748B]">
                  Menampilkan <strong className="text-[#0F172A]">{filteredDocuments.length}</strong> dari{' '}
                  {documents.length} dokumen
                </span>
              ) : undefined
            }
          />

          <div className="flex-1 flex flex-col xl:flex-row rounded-xl border border-[#CBD5E1] bg-white shadow-sm overflow-hidden min-w-0 min-h-0">
            {/* ======================================================== */}
            {/* Left Column 1: Verification Queue List                    */}
            {/* ======================================================== */}
              <div className="w-full xl:w-64 2xl:w-72 border-b xl:border-b-0 xl:border-r border-[#E2E8F0] bg-white flex flex-col shrink-0 max-h-64 xl:max-h-full xl:min-h-0">
                <div className="p-3.5 sm:p-4 border-b border-[#E2E8F0] bg-[#FAFAFF] flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#475569] truncate">
                    Antrean Verifikasi ({filteredDocuments.length})
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${pendingFilteredCount > 0
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-600'
                      }`}
                  >
                    {pendingFilteredCount > 0 ? `${pendingFilteredCount} Pending AP` : 'Tidak Ada Pending'}
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto divide-y divide-[#E2E8F0]">
                  {filteredDocuments.length === 0 ? (
                    <DataTableEmptyState
                      className="!p-6"
                      title={isFilterActive ? 'Tidak ada dokumen cocok' : 'Antrean verifikasi kosong'}
                      description={
                        isFilterActive
                          ? 'Ubah kata kunci atau reset filter untuk melihat dokumen lain.'
                          : 'Belum ada dokumen yang masuk ke antrean verifikasi.'
                      }
                      isFilterActive={isFilterActive}
                      onResetFilters={handleResetFilters}
                    />
                  ) : (
                    filteredDocuments.map((doc) => {
                      const isSelected = activeDocId === doc.id;
                      const badge = getStatusBadgeInfo(doc.status);
                      return (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => selectDocument(doc.id)}
                          className={`w-full text-left p-4 transition-colors flex flex-col gap-1.5 ${isSelected ? 'bg-[#EEF2FF] border-l-4 border-[#4F46E5]' : 'hover:bg-[#F8FAFC]'
                            }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#0F172A] truncate">{doc.fileNumber}</span>
                            <span
                              className={`text-[9px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${badge.bg}`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-[11px] text-[#475569] font-medium truncate">{doc.vendorName}</div>
                            {canChangeCompany && doc.companyId && companyCodeMap.has(doc.companyId) && (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 shrink-0">
                                {companyCodeMap.get(doc.companyId)}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center justify-between text-[11px] pt-1">
                            <span className="font-semibold text-[#0F172A]">{formatIDR(doc.totalAmount)}</span>
                            <span
                              className={`font-bold ${doc.confidence >= 90
                                  ? 'text-[#059669]'
                                  : doc.confidence >= 75
                                    ? 'text-[#F59E0B]'
                                    : 'text-[#E11D48]'
                                }`}
                            >
                              {doc.confidence}% Match
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* ======================================================== */}
              {/* Center Column: Visual Document Preview & Extraction Box  */}
              {/* ======================================================== */}
                  <div className="flex-1 bg-[#F1F5F9] p-3 sm:p-5 2xl:p-6 flex flex-col overflow-y-auto items-center justify-start min-w-0 xl:min-h-0">
                    <div className="w-full max-w-2xl bg-white rounded-xl shadow-lg border border-[#CBD5E1] p-4 sm:p-6 2xl:p-8 relative min-h-[500px] flex flex-col justify-between select-none min-w-0">
                      {displayedDoc ? (
                              <div className="w-full min-w-0 space-y-6">
                                <div className="border-b-2 border-[#0F172A] pb-4 space-y-1.5">
                                  <div className="flex flex-wrap items-start justify-between gap-2">
                                    <span className="text-[10px] uppercase font-extrabold tracking-widest text-[#4F46E5]">
                                      {getDocumentTypeLabel(displayedDoc.documentType)}
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#EEF2FF] border border-[#CBD5E1] text-[#4F46E5] text-[10px] font-bold uppercase tracking-wider shrink-0">
                                      Preview Simulasi IDP
                                    </span>
                                  </div>
                                    <div className="text-lg sm:text-xl font-black text-[#0F172A] tracking-tight break-words [overflow-wrap:anywhere]">
                                      {displayedDoc.fileNumber}
                                    </div>
                                      <div className="text-xs text-[#64748B] break-words">
                                        Entitas: <strong className="text-[#0F172A]">{displayedDoc.vendorName}</strong>
                                        {displayedDoc.vendorTaxId && ` | NPWP: ${displayedDoc.vendorTaxId}`}
                                      </div>
                                    </div>

                                      <div className="w-full min-w-0 space-y-4">
                                        <div className="text-xs font-bold text-[#64748B] uppercase tracking-wider">
                                          {isFinalStatus
                                            ? 'Area Ekstraksi Bidang Data (Read-Only Permanen):'
                                            : 'Area Ekstraksi Bidang Data (Klik bidang untuk sorot):'}
                                        </div>

                                          <div className="grid grid-cols-1 gap-3 w-full min-w-0">
                                            {(displayedDraft?.fields || displayedDoc.fields).map((field) => {
                                              const isHighlighted = !isFinalStatus && selectedFieldId === field.id;
                                              return (
                                                <div
                                                  key={field.id}
                                                  onClick={!isFinalStatus ? () => setSelectedFieldId(field.id) : undefined}
                                                  className={`w-full min-w-0 overflow-hidden p-3 sm:p-3.5 rounded-lg transition-all flex items-start justify-between gap-3 ${
                                                    isFinalStatus
                                                      ? 'border border-[#E2E8F0] bg-[#FAFAFF] cursor-default select-none pointer-events-none'
                                                      : isHighlighted
                                                        ? 'border-2 border-[#4F46E5] bg-[#EEF2FF]/60 shadow-md ring-2 ring-[#4F46E5]/20 cursor-pointer'
                                                        : 'border-2 border-[#E2E8F0] bg-[#FAFAFF] hover:border-[#CBD5E1] cursor-pointer'
                                                  }`}
                                                >
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] block leading-tight">
                                {field.label}
                              </span>
                              <span className="text-xs font-bold text-[#0F172A] block break-words [overflow-wrap:anywhere] leading-snug">
                                {typeof field.value === 'number' ? formatIDR(field.value) : field.value}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                              {field.validationStatus === 'warning' && (
                                <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.5 rounded whitespace-nowrap">
                                  Perlu Cek
                                </span>
                              )}
                              <span
                                className={`text-[10px] font-extrabold px-2 py-0.5 rounded whitespace-nowrap shrink-0 ${field.confidence >= 0.9
                                              ? 'bg-emerald-50 text-emerald-700'
                                              : field.confidence >= 0.75
                                                ? 'bg-amber-50 text-amber-700'
                                                : 'bg-rose-50 text-rose-700'
                                              }`}
                              >
                                            {Math.round(field.confidence * 100)}%
                                          </span>
                                        </div>
                                      </div>
                                      );
                      })}
                                    </div>
                                  </div>

                                  {displayedDoc.lineItems && displayedDoc.lineItems.length > 0 && (
                                      <div className="w-full min-w-0 pt-4 border-t border-[#E2E8F0] space-y-2">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                                          Item Baris Transaksi ({displayedDoc.lineItems.length})
                                        </span>
                                          <div className="w-full border border-[#E2E8F0] rounded-lg overflow-x-auto text-xs bg-white">
                                            <table className="w-full min-w-[500px] text-left">
                                              <thead className="bg-[#F8FAFC] text-[10px] font-bold text-[#64748B] border-b border-[#E2E8F0]">
                                                <tr>
                                                  <th className="p-2.5 min-w-[200px]">Deskripsi</th>
                                                  <th className="p-2.5 text-center whitespace-nowrap">Qty</th>
                                                  <th className="p-2.5 text-right whitespace-nowrap">Harga Satuan</th>
                                                  <th className="p-2.5 text-right whitespace-nowrap">Total</th>
                                                </tr>
                                              </thead>
                                              <tbody className="divide-y divide-[#E2E8F0]">
                                                {displayedDoc.lineItems.map((item) => (
                                                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                                                    <td className="p-2.5 font-medium text-[#0F172A]">{item.description}</td>
                                                    <td className="p-2.5 text-center text-[#64748B] whitespace-nowrap">{item.quantity} {item.unit}</td>
                                                    <td className="p-2.5 text-right text-[#64748B] whitespace-nowrap">{formatIDR(item.unitPrice)}</td>
                                                    <td className="p-2.5 text-right font-semibold text-[#0F172A] whitespace-nowrap">{formatIDR(item.totalPrice)}</td>
                                                  </tr>
                                                ))}
                                              </tbody>
                                            </table>
                                          </div>
                                        </div>
                  )}
                                      </div>
                                      ) : (
                                      <div className="my-auto py-12">
                                        <DataTableEmptyState
                                          title={
                                            isFilterActive
                                              ? 'Tidak ada dokumen yang sesuai filter'
                                              : 'Pilih dokumen dari antrean'
                                          }
                                          description={
                                            isFilterActive
                                              ? 'Sesuaikan kata kunci pencarian atau reset filter untuk menampilkan pratinjau dokumen.'
                                              : 'Klik salah satu berkas di panel kiri untuk melihat pratinjau ekstraksi data AI.'
                                          }
                                          isFilterActive={isFilterActive}
                                          onResetFilters={handleResetFilters}
                                        />
                                      </div>
              )}
                                    </div>
          </div>

                                {/* ======================================================== */}
                                {/* Right Column: Debounced Auto-Sync Editor & Direct Actions */}
                                {/* ======================================================== */}
                                  <div className="w-full xl:w-[340px] 2xl:w-96 border-t xl:border-t-0 xl:border-l border-[#E2E8F0] bg-white flex flex-col shrink-0 min-w-0 xl:min-h-0">
                                    <div className="p-3.5 border-b border-[#E2E8F0] bg-[#FAFAFF] flex items-center justify-between">
                                      <div className="flex flex-col">
                                        <span className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                                          Detail & Editor Dokumen
                                        </span>
                                        <span className="text-[10px] text-[#64748B]">
                                          {!displayedDoc
                                            ? 'Tidak ada dokumen dipilih'
                                            : isFinalStatus
                                              ? 'Status Final • Read-Only Permanen'
                                              : isEditMode
                                                ? 'Mode Edit Aktif'
                                                : 'Mode Read-Only (Default)'}
                                        </span>
                                      </div>

                                      <div className="flex items-center gap-2">
                                        {/* Tombol Edit / Batal & Simpan di Pojok Kanan Atas */}
                                        {displayedDoc && !isFinalStatus && (
                                          <>
                                            {!isEditMode ? (
                                              <button
                                                type="button"
                                                onClick={toggleEditMode}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold bg-white border border-[#CBD5E1] text-[#4F46E5] hover:bg-[#EEF2FF] shadow-sm transition-all cursor-pointer"
                                                title="Klik untuk mengubah nilai field dokumen"
                                              >
                                                <Edit3Icon className="w-3.5 h-3.5" />
                                                <span>Edit</span>
                                              </button>
                                            ) : (
                                              <div className="flex items-center gap-1.5">
                                                <button
                                                  type="button"
                                                  onClick={cancelEdit}
                                                  className="px-2.5 py-1.5 rounded-md text-xs font-semibold bg-white border border-[#CBD5E1] text-[#64748B] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
                                                >
                                                  Batal
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={saveEdit}
                                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-bold bg-[#4F46E5] hover:bg-[#4338CA] text-white shadow-sm transition-colors cursor-pointer"
                                                >
                                                  <SaveIcon className="w-3.5 h-3.5" />
                                                  <span>Simpan</span>
                                                </button>
                                              </div>
                                            )}
                                          </>
                                        )}

                                        {/* Status Sync / Saving feedback indicator */}
                                        {displayedDoc && !isFinalStatus && isEditMode && displayedDraft?.isSaving && (
                                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-[#4F46E5] border border-indigo-200 animate-pulse flex items-center gap-1">
                                            <span className="w-1.5 h-1.5 rounded-full bg-[#4F46E5] animate-ping" />
                                            <span>Menyimpan...</span>
                                          </span>
                                        )}
                                      </div>
                                    </div>

                                    <div className="flex-1 overflow-y-auto p-5 space-y-5">
                                      {displayedDoc && displayedDraft ? (
                <>
                                          <div
                                            className={`p-3.5 rounded-lg border space-y-1 ${displayedDoc.status === 'approved'
                                              ? 'border-emerald-200 bg-emerald-50/50'
                                              : displayedDoc.status === 'rejected'
                                                ? 'border-rose-200 bg-rose-50/50'
                                                : 'border-[#CBD5E1] bg-[#FAFAFF]'
                                              }`}
                                          >
                                            <div className="flex items-center justify-between">
                                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                                                Status Verifikasi Dokumen
                                              </span>
                                              <span
                                                className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full ${displayedDoc.status === 'approved'
                                                  ? 'bg-emerald-100 text-emerald-800'
                                                  : displayedDoc.status === 'rejected'
                                                    ? 'bg-rose-100 text-rose-800'
                                                    : 'bg-amber-100 text-amber-800'
                                                  }`}
                                              >
                                                {displayedDoc.status === 'approved'
                                                  ? 'Terverifikasi'
                                                  : displayedDoc.status === 'rejected'
                                                    ? 'Ditolak'
                                                    : 'Perlu Verifikasi'}
                                              </span>
                                            </div>
                                            <div className="text-sm font-extrabold text-[#0F172A] pt-0.5">
                                              {displayedDoc.status === 'approved'
                                                ? '✓ Dokumen Telah Terverifikasi (Final)'
                                                : displayedDoc.status === 'rejected'
                                                  ? '✕ Dokumen Telah Ditolak (Final)'
                                                  : isEditMode
                                                    ? '✏️ Sedang Mengedit Field Dokumen'
                                                    : '🔒 Pratinjau Read-Only'}
                                            </div>
                                          </div>

                                          {/* Form Fields: Read-Only Permanen pada status final; Editable hanya di Edit Mode */}
                                          <div className="space-y-4">
                                            {displayedDraft.fields.map((field) => {
                                              const isFieldReadOnly = !isEditMode || isFinalStatus;
                                              const isHighlighted = !isFinalStatus && selectedFieldId === field.id;

                                              return (
                                                <div
                                                  key={field.id}
                                                  className={`space-y-1.5 p-3 rounded-lg border transition-all ${isFinalStatus
                                                      ? 'border-[#E2E8F0] bg-[#F8FAFC]/60 cursor-default select-none pointer-events-none'
                                                      : isHighlighted
                                                        ? 'border-[#4F46E5] bg-[#EEF2FF]/30 ring-1 ring-[#4F46E5]/20'
                                                        : 'border-[#E2E8F0] bg-white'
                                                    }`}
                                                >
                                                      <div className="flex items-start justify-between gap-2">
                                                        <label className="text-[11px] font-bold text-[#475569] min-w-0 break-words">
                                                          {field.label}
                                                        </label>
                                                          <div className="flex items-center gap-1.5 shrink-0">
                                                            {isFieldReadOnly && (
                                                                <span className="text-[9px] font-semibold text-[#94A3B8] whitespace-nowrap">
                                                                  Read-Only
                                                                </span>
                              )}
                                                              <span
                                                                className={`text-[9px] font-bold px-1.5 py-0.5 rounded whitespace-nowrap ${
                                                                  field.confidence >= 0.9 ? 'text-[#059669]' : 'text-[#F59E0B]'
                                                                }`}
                                                              >
                                                                {Math.round(field.confidence * 100)}% Match
                                                              </span>
                            </div>
                          </div>

                          {isFinalStatus ? (
                            <div
                              aria-readonly="true"
                              className="w-full text-xs font-semibold px-3 py-2 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] cursor-default select-none pointer-events-none break-words [overflow-wrap:anywhere]"
                            >
                              {field.value === '' || field.value === null || field.value === undefined
                                ? '-'
                                : String(field.value)}
                            </div>
                          ) : !isEditMode ? (
                            <div
                              onClick={() => setSelectedFieldId(field.id)}
                              aria-readonly="true"
                              className="w-full text-xs font-semibold px-3 py-2 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-[#1E293B] cursor-pointer select-none break-words [overflow-wrap:anywhere]"
                            >
                              {field.value === '' || field.value === null || field.value === undefined
                                ? '-'
                                : String(field.value)}
                            </div>
                          ) : (
                            <input
                              type="text"
                              value={field.value}
                              onChange={(e) => updateFieldDraft(displayedDoc.id, field.id, e.target.value)}
                              onFocus={() => setSelectedFieldId(field.id)}
                              className="w-full text-xs font-semibold px-3 py-2 rounded-md border border-[#4F46E5] bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                            />
                          )}

                          {field.validationMessage && (
                            <p className="text-[10px] text-[#F59E0B] font-medium flex items-center gap-1">
                              <AlertTriangleIcon className="w-3 h-3 shrink-0" />
                              <span>{field.validationMessage}</span>
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Catatan Verifikator — Editable saat pending, strictly read-only & non-clickable saat final */}
                  <div
                    className={`space-y-1.5 pt-2 ${
                                                                  isFinalStatus ? 'cursor-default select-none pointer-events-none' : ''
                                                                }`}
                  >
                                                                <div className="flex items-center justify-between">
                                                                  <label className="text-xs font-bold text-[#475569]">
                                                                    Catatan Verifikator
                                                                  </label>
                                                                  {isFinalStatus ? (
                                                                    <span className="text-[9px] font-bold text-[#94A3B8]">Read-Only (Final)</span>
                                                                  ) : (
                                                                    <span className="text-[9px] font-semibold text-[#059669]">
                                                                      Editable (Autosave)
                                                                    </span>
                                                                  )}
                                                                </div>

                                                                {isFinalStatus ? (
                                                                  <div
                                                                    aria-readonly="true"
                                                                    className="w-full min-h-[72px] text-xs px-3 py-2 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] whitespace-pre-wrap cursor-default select-none pointer-events-none"
                                                                  >
                                                                    {displayedDraft.reviewerNote?.trim()
                                                                      ? displayedDraft.reviewerNote
                                                                      : 'Tidak ada catatan verifikator.'}
                                                                  </div>
                                                                ) : (
                                                                  <textarea
                                                                    rows={3}
                                                                    placeholder="Tuliskan catatan rekonsiliasi atau alasan penolakan/revisi..."
                                                                    value={displayedDraft.reviewerNote}
                                                                    onChange={(e) => updateNoteDraft(displayedDoc.id, e.target.value)}
                                                                    className="w-full text-xs px-3 py-2 rounded-md border border-[#CBD5E1] bg-white text-[#0F172A] focus:outline-none focus:ring-1 focus:ring-[#4F46E5] transition-colors"
                                                                  />
                                                                )}
                                                              </div>
                </>
                                                          ) : (
                                                          <div className="py-12 text-center text-xs text-[#64748B]">
                                                            {isFilterActive
                                                              ? 'Tidak ada detail editor yang ditampilkan karena antrean terfilter kosong.'
                                                              : 'Pilih dokumen dari antrean untuk melihat detail & editor.'}
                                                          </div>
              )}
                                                        </div>

                                                        {/* Action Buttons: Tidak muncul sama sekali pada status final ('approved' / 'rejected') */}
                                                        {displayedDoc && !isFinalStatus && (
                                                          <div className="p-4 border-t border-[#E2E8F0] bg-[#FAFAFF]">
                                                            <div className="flex items-center gap-3">
                                                              <button
                                                                type="button"
                                                                onClick={() => rejectDocument(displayedDoc.id)}
                                                                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg border border-[#E11D48] text-[#E11D48] hover:bg-rose-50 text-xs font-bold transition-colors cursor-pointer"
                                                              >
                                                                <XIcon className="w-4 h-4" />
                                                                <span>Tolak Faktur</span>
                                                              </button>

                                                              <button
                                                                type="button"
                                                                onClick={() => approveDocument(displayedDoc.id)}
                                                                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                                                              >
                                                                <CheckIcon className="w-4 h-4" />
                                                                <span>Setujui (Approve)</span>
                                                              </button>
                                                            </div>
                                                          </div>
                                                        )}
                                                      </div>
                                                  </div>
                                                </main>
    </div>
                                          );
}

                                          function VerificationContentWrapper() {
  const searchParams = useSearchParams();
                                          const docIdParam = searchParams.get('docId');

                                          return (
                                          <VerificationProvider initialDocId={docIdParam}>
                                            <VerificationWorkspaceInner />
                                          </VerificationProvider>
                                          );
}

                                          export default function VerificationPage() {
  return (
                                          <Suspense fallback={<div className="p-8 text-center text-xs text-[#64748B]">Memuat Workspace Verifikasi...</div>}>
                                            <VerificationContentWrapper />
                                          </Suspense>
                                          );
}
