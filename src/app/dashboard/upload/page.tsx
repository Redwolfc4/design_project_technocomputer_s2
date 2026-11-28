'use client';

import React, { useState, useRef, useEffect, useMemo, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Topbar } from '@/components/layout/Topbar';
import { DocumentService } from '@/lib/modules/documents/document.service';
import { BatchService, BatchItemDraft } from '@/lib/modules/batches/batch.service';
import { DocumentRecord } from '@/types';
import { formatIDR, getDocumentTypeLabel, getStatusBadgeInfo } from '@/lib/utils/formatters';
import {
  generateDocumentStructureFromFile,
  generateRandomSpecimenStructure,
  buildDocumentRecordFromStructure,
  GeneratedDocumentStructure,
} from '@/lib/utils/documentStructureGenerator';
import {
  UploadCloudIcon,
  CheckCircleIcon,
  ArrowRightIcon,
  FileTextIcon,
  XIcon,
  TrashIcon,
  PlusIcon,
  PencilIcon,
  MoreHorizontalIcon,
  SparklesIcon,
  ChevronDownIcon,
  RefreshCwIcon,
  BuildingIcon,
} from '@/components/ui/icons';
import { PageHeader } from '@/components/shared/PageHeader';
import { SectionHeader } from '@/components/shared/SectionHeader';
import {
  DataTableExport,
  DataTableActionMenu,
  DataTableRow,
  DataTablePagination,
  DataTableEmptyState,
  useDataTableInteractions,
  RowAction,
  DataTableToolbar,
  FilterConfig,
} from '@/components/shared/data-table';
import { useAppRoutes } from '@/context/RouteContext';
import { useAppScope } from '@/context/ScopeContext';
import { useToast } from '@/context/ToastContext';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import { SearchableSelect } from '@/components/ui/Select';

function createDocumentFromBatchDraft(
  item: BatchItemDraft,
  companyId: string,
  defaultDepartment?: string
): DocumentRecord {
  const structure = generateDocumentStructureFromFile({
    fileName: item.fileName,
    fileSize: item.fileSize,
    forcedType: item.documentType,
    overrideNumber: item.fileNumber,
    overrideVendor: item.vendorName,
    overrideSubtotal: item.nominal,
  });

  return buildDocumentRecordFromStructure(structure, {
    companyId: item.companyId || companyId,
    department: item.department || defaultDepartment || 'Finance, AP & Tax',
    title: item.fileName,
    actor: 'Batch OCR Engine',
    tags: ['Batch Processed', 'Needs Review'],
  });
}

function DocumentUploadContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const shouldAutoOpenUpload =
    searchParams.get('action') === 'upload' || searchParams.get('openModal') === 'true';
  const { getRoute, isDemo } = useAppRoutes();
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
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isUploadModalOpen, setIsUploadModalOpen] = useState(shouldAutoOpenUpload);
  const [generatedStructure, setGeneratedStructure] = useState<GeneratedDocumentStructure | null>(null);
  const [regenerateVariant, setRegenerateVariant] = useState(0);
  const [uploadCompanyId, setUploadCompanyId] = useState<string>('');
  const [isSavePopoverOpen, setIsSavePopoverOpen] = useState(false);
  const savePopoverRef = useRef<HTMLDivElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressStage, setProgressStage] = useState('');

  // Native File Upload & Drag and Drop state
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Batch Drafts State (strictly scoped per company)
  const [batchDrafts, setBatchDrafts] = useState<BatchItemDraft[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'non_draft' | 'draft'>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [editingDraft, setEditingDraft] = useState<BatchItemDraft | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BatchItemDraft | null>(null);

  // Floating Action Menu & Context Menu Interactions
  const {
    activeMenu,
    openDropdownMenu,
    openContextMenu,
    closeMenu,
    scheduleCloseMenu,
    cancelScheduledClose,
  } = useDataTableInteractions<BatchItemDraft>();

  const draftCount = useMemo(
    () => batchDrafts.filter((b) => b.status === 'draft').length,
    [batchDrafts]
  );

  const nonDraftCount = useMemo(
    () => batchDrafts.filter((b) => b.status !== 'draft').length,
    [batchDrafts]
  );

  const filteredDrafts = useMemo(() => {
    return batchDrafts.filter((b) => {
      // 0. Strict Company Scope Filter ('all' permitted only for developer)
      if (activeCompanyId !== 'all' && b.companyId !== activeCompanyId) return false;
      if (activeDepartment && activeDepartment.id !== 'all') {
        const batchDept = b.department;
        if (batchDept && batchDept.toLowerCase() !== activeDepartment.name.toLowerCase()) {
          return false;
        }
      }

      if (statusFilter === 'draft' && b.status !== 'draft') return false;
      if (statusFilter === 'non_draft' && b.status === 'draft') return false;
      if (typeFilter !== 'all' && b.documentType !== typeFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = b.fileName.toLowerCase().includes(q);
        const matchVendor = b.vendorName.toLowerCase().includes(q);
        const matchNumber = b.fileNumber.toLowerCase().includes(q);
        if (!matchName && !matchVendor && !matchNumber) return false;
      }
      return true;
    });
  }, [batchDrafts, statusFilter, typeFilter, searchQuery, activeCompanyId, activeDepartment]);

  const totalItems = filteredDrafts.length;
  const paginatedDrafts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredDrafts.slice(start, start + pageSize);
  }, [filteredDrafts, currentPage, pageSize]);

  useEffect(() => {
    const timer = setTimeout(() => setCurrentPage(1), 0);
    return () => clearTimeout(timer);
  }, [searchQuery, statusFilter, typeFilter, activeCompanyId, activeDepartment, pageSize]);

  const isFilterActive = searchQuery.trim() !== '' || statusFilter !== 'all' || typeFilter !== 'all';

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setTypeFilter('all');
    toast.info('Filter antrean batch berhasil direset.', { title: 'Filter Direset' });
  };

  const batchFilterConfigs: FilterConfig[] = [
    ...(canChangeCompany
      ? [
          {
            id: 'companyScope',
            label: 'Perusahaan (Scope)',
            type: 'select' as const,
            placeholder: 'Semua Perusahaan',
            options: [
              { label: 'Semua Perusahaan', value: 'all' },
              ...allowedCompanies.map((c) => ({ label: `${c.code} · ${c.name}`, value: c.id })),
            ],
            selectedValue: activeCompanyId,
            onChange: (val: string | string[]) => setActiveCompanyId(val as string),
            searchable: true,
          },
        ]
      : []),
    ...(canChangeDepartment
      ? [
          {
            id: 'departmentScope',
            label: 'Departemen (Scope)',
            type: 'select' as const,
            placeholder: 'Semua Departemen',
            options: [
              { label: 'Semua Departemen', value: 'all' },
              ...allowedDepartments.map((d) => ({ label: `${d.code} - ${d.name}`, value: d.id })),
            ],
            selectedValue: activeDepartmentId,
            onChange: (val: string | string[]) => setActiveDepartmentId(val as string),
            searchable: true,
          },
        ]
      : []),
    {
      id: 'status',
      label: 'Status Kesiapan',
      type: 'select',
      placeholder: 'Semua Status',
      searchable: true,
      options: [
        { label: 'Semua Status', value: 'all' },
        { label: 'Siap Proses', value: 'non_draft' },
        { label: 'Draft Disimpan', value: 'draft' },
      ],
      selectedValue: statusFilter,
      onChange: (val) => setStatusFilter((val || 'all') as 'all' | 'non_draft' | 'draft'),
    },
    {
      id: 'documentType',
      label: 'Jenis Dokumen',
      type: 'select',
      placeholder: 'Semua Jenis',
      options: [
        { label: 'Semua Jenis', value: 'all' },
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
  ];

  useEffect(() => {
    const timer = setTimeout(() => {
      setBatchDrafts(BatchService.getBatches(activeCompanyId));
    }, 0);
    return () => clearTimeout(timer);
  }, [activeCompanyId]);

  useEffect(() => {
    const action = searchParams.get('action');
    const openModal = searchParams.get('openModal');
    if (action === 'upload' || openModal === 'true') {
      const timer = setTimeout(() => {
        setIsUploadModalOpen(true);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!isUploadModalOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isSavePopoverOpen) {
          setIsSavePopoverOpen(false);
          return;
        }
        if (!isProcessing) {
          setIsUploadModalOpen(false);
          if (searchParams.get('action') || searchParams.get('openModal')) {
            router.replace(getRoute('/upload'), { scroll: false });
          }
        }
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isUploadModalOpen, isSavePopoverOpen, isProcessing, searchParams, router, getRoute]);

  useEffect(() => {
    if (!isSavePopoverOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (savePopoverRef.current && !savePopoverRef.current.contains(event.target as Node)) {
        setIsSavePopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isSavePopoverOpen]);

  const resolveUploadCompanyId = () => {
    if (editingDraft?.companyId) return editingDraft.companyId;
    if (activeCompanyId !== 'all') return activeCompanyId;
    return uploadCompanyId || allowedCompanies[0]?.id || 'comp-01';
  };

  const resolveOrAutoGenerateStructure = (): GeneratedDocumentStructure => {
    if (generatedStructure) return generatedStructure;
    const nextSeed = regenerateVariant + 1;
    setRegenerateVariant(nextSeed);
    const autoGenerated = uploadedFile
      ? generateDocumentStructureFromFile({
          fileName: uploadedFile.name,
          fileSize: uploadedFile.size,
          fileType: uploadedFile.type,
        })
      : generateRandomSpecimenStructure(nextSeed);
    setGeneratedStructure(autoGenerated);
    return autoGenerated;
  };

  const handleOpenUploadModal = () => {
    setEditingDraft(null);
    setGeneratedStructure(null);
    setRegenerateVariant(0);
    setUploadCompanyId(activeCompanyId === 'all' ? allowedCompanies[0]?.id || 'comp-01' : activeCompanyId);
    setIsSavePopoverOpen(false);
    setUploadedFile(null);
    setIsDragging(false);
    setProgressStage('');
    setIsUploadModalOpen(true);
  };

  const handleOpenEditDraft = (item: BatchItemDraft) => {
    setEditingDraft(item);
    setUploadCompanyId(item.companyId || allowedCompanies[0]?.id || 'comp-01');
    setGeneratedStructure(
      generateDocumentStructureFromFile({
        fileName: item.fileName,
        fileSize: item.fileSize,
        forcedType: item.documentType,
        overrideNumber: item.fileNumber,
        overrideVendor: item.vendorName,
        overrideSubtotal: item.nominal,
      })
    );
    setRegenerateVariant(0);
    setIsSavePopoverOpen(false);
    setUploadedFile(null);
    setIsDragging(false);
    setProgressStage('');
    setIsUploadModalOpen(true);
  };

  const handleCloseUploadModal = () => {
    if (isProcessing) return;
    setIsSavePopoverOpen(false);
    setIsUploadModalOpen(false);
    if (searchParams.get('action') || searchParams.get('openModal')) {
      router.replace(getRoute('/upload'), { scroll: false });
    }
  };

  const handleFileSelect = (file: File) => {
    // Validasi ekstensi & tipe file: Hanya PDF dan PNG
    const allowedExtensions = ['.pdf', '.png'];
    const allowedMimeTypes = ['application/pdf', 'image/png'];
    const lowerName = file.name.toLowerCase();
    const hasValidExtension = allowedExtensions.some((ext) => lowerName.endsWith(ext));
    const hasValidMime = allowedMimeTypes.includes(file.type);

    if (!hasValidExtension || (file.type && !hasValidMime)) {
      toast.error(
        `Format berkas "${file.name}" tidak didukung. Harap unggah berkas berekstensi PDF (.pdf) atau PNG (.png).`,
        {
          title: 'Format Berkas Tidak Sesuai',
          badge: isDemo ? 'Demo Sandbox' : 'Unggah Dokumen',
        }
      );
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    const maxBytes = 25 * 1024 * 1024;
    if (file.size > maxBytes) {
      toast.error(`Ukuran berkas "${file.name}" melebihi batas maksimal 25MB.`, {
        title: 'Berkas Terlalu Besar',
        badge: isDemo ? 'Demo Sandbox' : 'Unggah Dokumen',
      });
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    setUploadedFile(file);
    const autoGenerated = generateDocumentStructureFromFile({
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
    });
    setGeneratedStructure(autoGenerated);

    toast.success(
      `Berkas "${file.name}" diterima & struktur ${getDocumentTypeLabel(autoGenerated.documentType)} (${autoGenerated.fileNumber}) langsung digenerate!`,
      {
        title: 'Struktur Otomatis Siap',
        badge: isDemo ? 'Demo Sandbox' : 'Auto-Generate',
      }
    );
  };

  const handleGenerateSpecimenStructure = () => {
    const nextVariant = regenerateVariant + 1;
    setRegenerateVariant(nextVariant);
    const nextStructure = uploadedFile
      ? generateDocumentStructureFromFile({
          fileName: uploadedFile.name,
          fileSize: uploadedFile.size,
          fileType: uploadedFile.type,
          variantSeed: Date.now() + nextVariant * 131,
        })
      : generateRandomSpecimenStructure(nextVariant);
    setGeneratedStructure(nextStructure);
    toast.info(
      `Struktur ${getDocumentTypeLabel(nextStructure.documentType)} (${nextStructure.fileNumber}) digenerate otomatis.`,
      {
        title: 'Struktur Digenerate',
        badge: isDemo ? 'Demo Sandbox' : 'AI Generator',
      }
    );
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      handleFileSelect(file);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFileSelect(e.target.files[0]);
    }
  };

  // Add or update auto-generated structure in Batch Queue with chosen status ('ready' | 'draft')
  const handleSaveToBatchDraft = (targetStatus: 'ready' | 'draft') => {
    setIsSavePopoverOpen(false);
    const structure = resolveOrAutoGenerateStructure();
    const badge = isDemo ? 'Demo Sandbox' : 'Antrean Batch';
    const trimmedNumber = structure.fileNumber;

    if (editingDraft) {
      const res = BatchService.updateBatchDraft(
        editingDraft.id,
        {
          fileName: uploadedFile ? uploadedFile.name : structure.fileName || editingDraft.fileName,
          fileSize: uploadedFile ? uploadedFile.size : structure.fileSize || editingDraft.fileSize,
          documentType: structure.documentType,
          vendorName: structure.vendorName,
          fileNumber: trimmedNumber,
          nominal: structure.subtotal,
          status: targetStatus,
        },
        undefined,
        activeCompanyId
      );

      if (res.success) {
        setBatchDrafts(BatchService.getBatches(activeCompanyId));
        setUploadedFile(null);
        setGeneratedStructure(null);
        setIsUploadModalOpen(false);
        setEditingDraft(null);
        toast.success(
          targetStatus === 'draft'
            ? `Berkas "${trimmedNumber}" disimpan sebagai Draft!`
            : `Berkas "${trimmedNumber}" diperbarui dengan status Siap Proses!`,
          { title: 'Draf Diperbarui', badge }
        );
      } else {
        toast.error(res.error || 'Gagal memperbarui berkas antrean.', {
          title: 'Gagal Memperbarui Draf',
          badge,
        });
      }
      return;
    }

    const resolvedTargetCompanyId = resolveUploadCompanyId();
    const res = BatchService.addBatchDraft({
      fileName: structure.fileName,
      fileSize: structure.fileSize,
      documentType: structure.documentType,
      vendorName: structure.vendorName,
      fileNumber: trimmedNumber,
      nominal: structure.subtotal,
      status: targetStatus,
      companyId: resolvedTargetCompanyId,
      department: activeDepartment?.name || allowedDepartments[0]?.name || 'Finance, AP & Tax',
    });

    if (res.success) {
      setBatchDrafts(BatchService.getBatches(activeCompanyId));
      setUploadedFile(null);
      setGeneratedStructure(null);
      setIsUploadModalOpen(false);
      toast.success(
        targetStatus === 'draft'
          ? `Struktur "${trimmedNumber}" disimpan sebagai Draft di Antrean Batch!`
          : `Struktur "${trimmedNumber}" (Siap Proses) dimasukkan ke Antrean Batch!`,
        { title: 'Ditambahkan ke Antrean', badge }
      );
    } else {
      toast.error('Gagal menyimpan berkas ke antrean batch.', {
        title: 'Gagal Menyimpan Draf',
        badge,
      });
    }
  };

  const handleDeleteBatchDraft = (id: string) => {
    const res = BatchService.deleteBatchDraft(id, undefined, activeCompanyId);
    if (!res.success) {
      toast.error(res.error || 'Gagal menghapus draf batch.', { title: 'Penghapusan Ditolak' });
      return;
    }
    setBatchDrafts(BatchService.getBatches(activeCompanyId));
    toast.success('Berkas berhasil dihapus dari antrean batch.', { title: 'Draf Dihapus' });
  };

  const handleExportBatchCSV = () => {
    if (filteredDrafts.length === 0) {
      toast.error('Antrean batch kosong untuk diekspor.', { title: 'Ekspor Gagal' });
      return;
    }

    const headers = ['Nama Berkas', 'Nomor Seri', 'Jenis Dokumen', 'Vendor', 'Nominal DPP', 'Mata Uang', 'Status'];
    const rows = filteredDrafts.map((b) => [
      `"${b.fileName}"`,
      `"${b.fileNumber}"`,
      `"${getDocumentTypeLabel(b.documentType)}"`,
      `"${b.vendorName}"`,
      b.nominal,
      `"${b.currency || 'IDR'}"`,
      `"${getStatusBadgeInfo(b.status).label}"`,
    ]);
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `dokumenai_antrean_batch_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Berhasil mengekspor ${filteredDrafts.length} berkas antrean ke CSV!`, {
      title: 'Ekspor CSV Selesai',
    });
  };

  const handleExportBatchExcel = () => {
    if (filteredDrafts.length === 0) {
      toast.error('Antrean batch kosong untuk diekspor.', { title: 'Ekspor Gagal' });
      return;
    }

    const tableHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="utf-8"/></head>
      <body>
        <table border="1">
          <thead>
            <tr style="background-color: #4F46E5; color: #FFFFFF; font-weight: bold;">
              <th>Nama Berkas</th>
              <th>Nomor Seri</th>
              <th>Jenis Dokumen</th>
              <th>Vendor</th>
              <th>Nominal DPP (IDR)</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${filteredDrafts
        .map(
          (b) => `
              <tr>
                <td>${b.fileName}</td>
                <td>${b.fileNumber}</td>
                <td>${getDocumentTypeLabel(b.documentType)}</td>
                <td>${b.vendorName}</td>
                <td style="text-align: right;">${b.nominal}</td>
                <td>${getStatusBadgeInfo(b.status).label}</td>
              </tr>
            `
        )
        .join('')}
          </tbody>
        </table>
      </body>
      </html>
    `;
    const blob = new Blob([tableHtml], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `dokumenai_antrean_batch_${new Date().toISOString().slice(0, 10)}.xls`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Berhasil mengekspor ${filteredDrafts.length} berkas antrean ke Excel (.xls)!`, {
      title: 'Ekspor Excel Selesai',
    });
  };

  const handleProcessBatchItem = (item: BatchItemDraft) => {
    const defaultDept = activeDepartment?.name || allowedDepartments[0]?.name || 'Finance, AP & Tax';
    const fallbackCompId = activeCompanyId === 'all' ? allowedCompanies[0]?.id || 'comp-01' : activeCompanyId;
    const newDoc = createDocumentFromBatchDraft(item, fallbackCompId, defaultDept);

    DocumentService.createDocument(newDoc);
    BatchService.deleteBatchDraft(item.id, undefined, activeCompanyId);
    setBatchDrafts(BatchService.getBatches(activeCompanyId));
    toast.success(`Dokumen ${item.fileNumber} berhasil diproses dan masuk Antrean Verifikasi!`, {
      title: 'Ekstraksi AI Berhasil',
      badge: isDemo ? 'Demo Sandbox' : 'Ekstraksi AI',
    });
    setTimeout(() => {
      router.push(getRoute(`/verification?docId=${newDoc.id}`));
    }, 800);
  };

  const batchActions: RowAction<BatchItemDraft>[] = useMemo(
    () => [
      {
        id: 'extract-ai',
        label: 'Ekstrak AI Sekarang',
        icon: <SparklesIcon className="w-4 h-4 text-[#4F46E5]" />,
        onSelect: (item) => handleProcessBatchItem(item),
      },
      {
        id: 'edit-draft',
        label: 'Edit Draf Berkas',
        icon: <PencilIcon className="w-4 h-4 text-slate-600" />,
        onSelect: (item) => handleOpenEditDraft(item),
      },
      {
        id: 'delete-draft',
        label: 'Hapus dari Antrean',
        icon: <TrashIcon className="w-4 h-4 text-[#E11D48]" />,
        destructive: true,
        dividerAfter: false,
        onSelect: (item) => setDeleteTarget(item),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [router]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const structure = resolveOrAutoGenerateStructure();

    setIsProcessing(true);

    const stages = [
      'Pre-processing & pembacaan struktur berkas...',
      'Auto-detect jenis dokumen & pengenalan entitas (OCR)...',
      'Membangun struktur line item & field verifikasi...',
      'Validasi aritmatika DPP + kalkulasi pajak otomatis...',
    ];

    stages.forEach((stage, idx) => {
      setTimeout(() => {
        setProgressStage(stage);
      }, (idx + 1) * 320);
    });

    const draftBeingProcessed = editingDraft;
    const targetCompanyId = resolveUploadCompanyId();
    const targetDepartment =
      draftBeingProcessed?.department ||
      activeDepartment?.name ||
      allowedDepartments[0]?.name ||
      'Finance, AP & Tax';

    setTimeout(() => {
      const newDoc = buildDocumentRecordFromStructure(structure, {
        companyId: targetCompanyId,
        department: targetDepartment,
        title: structure.fileName,
        actor: 'AI Auto-Structure Engine',
      });

      DocumentService.createDocument(newDoc);
      if (draftBeingProcessed) {
        BatchService.deleteBatchDraft(draftBeingProcessed.id, undefined, activeCompanyId);
        setBatchDrafts(BatchService.getBatches(activeCompanyId));
      }
      setIsProcessing(false);
      setIsUploadModalOpen(false);
      setEditingDraft(null);
      setUploadedFile(null);
      setGeneratedStructure(null);
      toast.success(
        isDemo
          ? `Struktur AI dokumen ${structure.fileNumber} berhasil digenerate dan dibuka di Workspace Verifikasi!`
          : `Dokumen ${structure.fileNumber} otomatis digenerate strukturnya dan masuk Antrean Verifikasi.`,
        {
          title: 'Generate Struktur AI Berhasil',
          badge: isDemo ? 'Demo Sandbox' : 'Ekstraksi AI',
        }
      );
      router.push(getRoute(`/verification?docId=${newDoc.id}`));
    }, 1450);
  };

  return (
    <div className="flex-1 flex flex-col relative w-full min-w-0">
      <Topbar
        title="Unggah Dokumen & Batch Processing"
        subtitle="Ekstraksi data faktur pajak, PO, dan invoice secara otomatis dengan AI model e-Faktur Indonesia"
      />

      <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8 space-y-6 min-w-0">
        <PageHeader
          title="Unggah Dokumen & Batch Processing"
          subtitle="Ekstraksi data faktur pajak, PO, dan invoice secara otomatis dengan AI model e-Faktur Indonesia."
          badge={{
            label: batchDrafts.length > 0 ? `${nonDraftCount} Siap · ${draftCount} Draft` : '0 Antrean',
            variant: 'info',
          }}
          actions={
            <div className="flex items-center gap-3">
              <DataTableExport
                options={{
                  onExportCSV: handleExportBatchCSV,
                  onExportExcel: handleExportBatchExcel,
                  disabled: filteredDrafts.length === 0,
                }}
              />
              <button
                type="button"
                onClick={handleOpenUploadModal}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold rounded-lg shadow-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <PlusIcon className="w-4 h-4" />
                <span>Unggah Dokumen</span>
              </button>
            </div>
          }
        />

        {/* Section Riwayat Antrean Draf Batch (CRUD Modul Upload) */}
        <div className="p-6 sm:p-8 rounded-xl border border-[#E2E8F0] bg-white shadow-sm space-y-5">
          <SectionHeader
            title="Antrean Draf Batch Siap Proses"
            description="Daftar berkas berstatus Draft maupun Siap Proses sebelum dieksekusi ke mesin AI."
          />

          {/* Standardized DataTableToolbar for Batch Drafts */}
          <DataTableToolbar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Cari nama berkas, nomor draf, atau vendor..."
            filters={batchFilterConfigs}
            totalFiltered={filteredDrafts.length}
            totalUnfiltered={batchDrafts.length}
            entityName="draf berkas"
            isFilterActive={isFilterActive}
            onResetFilters={handleResetFilters}
          />

          <div className="overflow-x-auto">
            {totalItems === 0 ? (
              <DataTableEmptyState
                isFilterActive={isFilterActive}
                onResetFilters={handleResetFilters}
                title={isFilterActive ? undefined : 'Antrean draf batch masih kosong'}
                description={
                  isFilterActive
                    ? undefined
                    : 'Klik tombol "+ Unggah Dokumen" untuk menambahkan berkas baru ke antrean pemrosesan AI.'
                }
                action={
                  !isFilterActive
                    ? {
                        label: 'Unggah Dokumen',
                        onClick: handleOpenUploadModal,
                      }
                    : undefined
                }
              />
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-[11px] font-bold text-[#64748B] uppercase tracking-wider bg-[#F8FAFC]">
                    <th className="py-3 px-4">Nama Berkas</th>
                    <th className="py-3 px-4">Jenis</th>
                    <th className="py-3 px-4">Vendor</th>
                    <th className="py-3 px-4">Nominal</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-xs font-medium text-[#0F172A]">
                  {paginatedDrafts.map((b) => {
                    const badge = getStatusBadgeInfo(b.status);
                    return (
                      <DataTableRow
                        key={b.id}
                        row={b}
                        onRowDoubleClick={handleOpenEditDraft}
                        onRowContextMenu={(r, e) => openContextMenu(r, e, 'Aksi Draf Berkas')}
                      >
                        <td className="py-3.5 px-4 font-bold">
                          <div className="flex items-center gap-2">
                            <FileTextIcon className="w-4 h-4 text-indigo-600 shrink-0" />
                            <span className="truncate max-w-[220px]">{b.fileName}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-[#475569]">{getDocumentTypeLabel(b.documentType)}</td>
                        <td className="py-3.5 px-4 text-[#0F172A]">{b.vendorName}</td>
                        <td className="py-3.5 px-4 font-semibold text-emerald-600">{formatIDR(b.nominal)}</td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap ${badge.bg}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                            <span>{badge.label}</span>
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={(e) => openDropdownMenu(b, e, 'Aksi Draf Berkas')}
                            className="p-1.5 text-slate-500 hover:text-[#4F46E5] bg-transparent border-0 transition-colors cursor-pointer focus:outline-none"
                            title="Menu Aksi Draf"
                          >
                            <MoreHorizontalIcon className="w-4 h-4" />
                          </button>
                        </td>
                      </DataTableRow>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          <DataTablePagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={totalItems}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      </main>

      {/* Modal Unggah Dokumen & Ekstraksi AI */}
      {isUploadModalOpen && (
        <Modal
          isOpen={isUploadModalOpen}
          onClose={handleCloseUploadModal}
          title={editingDraft ? 'Edit / Regenerate Berkas Batch' : 'Unggah & Generate Struktur Dokumen'}
          subtitle="Unggah berkas PDF/PNG (maks. 25MB) atau generate otomatis — struktur entitas, pajak, dan item langsung terbentuk."
          maxWidth="2xl"
          showCloseButton={!isProcessing}
          closeOnOverlayClick={!isProcessing}
          closeOnEsc={!isProcessing}
        >
          {/* Modal Form */}
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {canChangeCompany && activeCompanyId === 'all' && !editingDraft ? (
                <div className="p-3 rounded-xl border border-indigo-200 bg-indigo-50/40">
                  <SearchableSelect<string>
                    label="Perusahaan Tujuan Dokumen"
                    size="sm"
                    value={uploadCompanyId || allowedCompanies[0]?.id || 'comp-01'}
                    onChange={(val) => setUploadCompanyId(val)}
                    searchPlaceholder="Cari company..."
                    options={allowedCompanies.map((c) => ({
                      value: c.id,
                      label: c.name,
                      description: `NPWP: ${c.taxId}`,
                      badge: c.code,
                    }))}
                  />
                </div>
              ) : (
                <div className="px-3 py-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[#64748B] font-medium">
                    <BuildingIcon className="w-3.5 h-3.5 text-[#4F46E5]" />
                    <span>Perusahaan Tujuan</span>
                  </span>
                  <span className="font-bold text-[#0F172A]">
                    {(() => {
                      const targetId = resolveUploadCompanyId();
                      const c = allowedCompanies.find((comp) => comp.id === targetId);
                      return c ? `${c.code} • ${c.name}` : targetId;
                    })()}
                  </span>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.png,application/pdf,image/png"
                onChange={handleInputChange}
                className="hidden"
              />

              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-6 sm:p-7 text-center cursor-pointer transition-all space-y-2.5 ${isDragging
                  ? 'border-[#4F46E5] bg-[#EEF2FF]'
                  : uploadedFile
                    ? 'border-[#059669] bg-[#ECFDF5]'
                    : 'border-[#CBD5E1] bg-[#FAFAFF] hover:border-[#4F46E5] hover:bg-[#EEF2FF]/40'
                  }`}
              >
                {uploadedFile ? (
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-11 h-11 rounded-full bg-[#D1FAE5] text-[#059669] flex items-center justify-center">
                      <CheckCircleIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#0F172A]">{uploadedFile.name}</p>
                      <p className="text-[11px] text-[#64748B]">{(uploadedFile.size / 1024).toFixed(1)} KB — Struktur siap diekstrak</p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setUploadedFile(null);
                      }}
                      className="mt-0.5 text-[11px] font-semibold text-[#E11D48] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <XIcon className="w-3.5 h-3.5" /> Ganti Berkas
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="w-11 h-11 rounded-full bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center mx-auto">
                      <UploadCloudIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#0F172A]">
                        Tarik berkas PDF/PNG ke sini, atau klik untuk memilih
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        {editingDraft
                          ? `Berkas saat ini: ${editingDraft.fileName} (klik untuk mengganti)`
                          : 'Format e-Faktur PDF DJP, Invoice Komersial, PO, Bupot PPh23, Kontrak, atau Kuitansi (maks. 25MB)'}
                      </p>
                    </div>
                  </>
                )}
              </div>

              {/* Auto-Generated Structure Section (Zero manual input fields required) */}
              {generatedStructure ? (
                <div className="rounded-xl border border-indigo-200 bg-gradient-to-br from-[#F8FAFF] to-white p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-indigo-100">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-100 text-[#4F46E5] text-[10px] font-extrabold uppercase tracking-wider">
                        <SparklesIcon className="w-3 h-3" />
                        Auto-Generated
                      </span>
                      <span className="text-xs font-bold text-[#0F172A]">
                        {getDocumentTypeLabel(generatedStructure.documentType)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleGenerateSpecimenStructure}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-indigo-200 bg-white hover:bg-indigo-50 text-[11px] font-bold text-[#4F46E5] transition-colors cursor-pointer"
                    >
                      <RefreshCwIcon className="w-3 h-3" />
                      <span>Generate Ulang Struktur</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                        Nomor Dokumen
                      </div>
                      <div className="font-mono font-bold text-[#0F172A] mt-0.5 truncate">
                        {generatedStructure.fileNumber}
                      </div>
                      <div className="text-[10px] text-[#64748B] truncate mt-0.5">
                        {generatedStructure.fileName}
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                        Vendor / Entitas Rekanan
                      </div>
                      <div className="font-bold text-[#0F172A] mt-0.5 truncate">
                        {generatedStructure.vendorName}
                      </div>
                      <div className="text-[10px] font-mono text-[#64748B] mt-0.5">
                        NPWP: {generatedStructure.vendorTaxId}
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                        DPP & Estimasi Pajak ({generatedStructure.taxRatePercent}%)
                      </div>
                      <div className="font-bold text-[#0F172A] mt-0.5 tabular-nums">
                        {formatIDR(generatedStructure.subtotal)}
                      </div>
                      <div className="text-[10px] text-[#64748B] tabular-nums mt-0.5">
                        Pajak: {formatIDR(generatedStructure.taxAmount)} · Total: {formatIDR(generatedStructure.totalAmount)}
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                        Struktur Terbentuk
                      </div>
                      <div className="font-bold text-[#059669] mt-0.5">
                        {generatedStructure.fields.length} Field · {generatedStructure.lineItems.length} Line Item
                      </div>
                      <div className="text-[10px] text-[#64748B] mt-0.5">
                        Profil: {generatedStructure.extractionProfile}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
                      <SparklesIcon className="w-4 h-4 text-[#4F46E5]" />
                      <span>Generate Struktur Dokumen Otomatis</span>
                    </div>
                    <p className="text-[11px] text-[#64748B]">
                      Unggah file PDF/PNG di atas atau klik tombol di samping — jenis dokumen, vendor, nomor, item, dan pajak langsung digenerate tanpa input manual.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleGenerateSpecimenStructure}
                    className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EEF2FF] hover:bg-indigo-100 border border-indigo-200 text-xs font-bold text-[#4F46E5] transition-colors cursor-pointer"
                  >
                    <SparklesIcon className="w-3.5 h-3.5" />
                    <span>Generate Struktur</span>
                  </button>
                </div>
              )}

              {isProcessing && (
                <div className="p-3.5 rounded-lg bg-[#EEF2FF] border border-[#CBD5E1] space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-[#4F46E5]">
                    <span>Memproses Dokumen...</span>
                    <span className="animate-spin">⏳</span>
                  </div>
                  <p className="text-xs text-[#475569]">{progressStage}</p>
                </div>
              )}

              <div className="pt-3 flex flex-col-reverse sm:flex-row items-center justify-between gap-3 border-t border-slate-100">
                <div className="relative w-full sm:w-auto" ref={savePopoverRef}>
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    disabled={isProcessing}
                    onClick={() => setIsSavePopoverOpen((prev) => !prev)}
                    aria-expanded={isSavePopoverOpen}
                    aria-haspopup="menu"
                    leftIcon={!editingDraft ? <PlusIcon className="w-4 h-4 text-indigo-600" /> : undefined}
                    rightIcon={
                      <ChevronDownIcon
                        className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-150 ${
                          isSavePopoverOpen ? 'rotate-180' : ''
                        }`}
                      />
                    }
                  >
                    {editingDraft ? 'Simpan Perubahan' : 'Simpan ke Antrean'}
                  </Button>

                  {isSavePopoverOpen && (
                    <div
                      role="menu"
                      aria-label="Pilih status penyimpanan berkas"
                      className="absolute bottom-full left-0 mb-2 w-full sm:w-72 bg-white border border-[#CBD5E1] rounded-xl shadow-xl z-30 p-2 space-y-1 animate-in"
                    >
                      <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B] border-b border-slate-100 mb-1">
                        Pilih Status Berkas
                      </div>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleSaveToBatchDraft('ready')}
                        className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-emerald-50/70 border border-transparent hover:border-emerald-200 transition-colors flex items-start gap-2.5 cursor-pointer group"
                      >
                        <span className="w-2 h-2 rounded-full bg-emerald-500 mt-1 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#0F172A] group-hover:text-emerald-800">
                              Siap Proses (Bukan Draft)
                            </span>
                            {editingDraft && editingDraft.status !== 'draft' && (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">
                                Saat ini
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#64748B] mt-0.5 leading-snug">
                            Masuk antrean siap ekstraksi AI
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleSaveToBatchDraft('draft')}
                        className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-100 border border-transparent hover:border-slate-300 transition-colors flex items-start gap-2.5 cursor-pointer group"
                      >
                        <span className="w-2 h-2 rounded-full bg-slate-500 mt-1 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#0F172A]">
                              Draft (Masih Disusun)
                            </span>
                            {editingDraft && editingDraft.status === 'draft' && (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">
                                Saat ini
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#64748B] mt-0.5 leading-snug">
                            Simpan sebagai draf untuk dilengkapi nanti
                          </p>
                        </div>
                      </button>
                    </div>
                  )}
                </div>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={isProcessing}
                  isLoading={isProcessing}
                  rightIcon={<ArrowRightIcon className="w-4 h-4" />}
                >
                  {isProcessing ? 'Sedang Memproses...' : 'Mulai Ekstraksi AI & Buka Verifikasi'}
                </Button>
              </div>
            </form>
        </Modal>
      )}

      {/* Confirm Delete Draft Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            handleDeleteBatchDraft(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
        title="Hapus Berkas dari Antrean Batch?"
        description={
          deleteTarget ? (
            <>
              Draf berkas <strong>&ldquo;{deleteTarget.fileName}&rdquo;</strong> ({deleteTarget.fileNumber}) akan dihapus dari antrean pemrosesan batch.
            </>
          ) : null
        }
        confirmLabel="Ya, Hapus Draf"
        cancelLabel="Batal"
        variant="danger"
      />

      {/* Floating Action Menu (3-dot popover & context menu) */}
      {activeMenu && (
        <DataTableActionMenu
          isOpen={Boolean(activeMenu)}
          position={activeMenu.position}
          row={activeMenu.row}
          title={activeMenu.title || 'Aksi Draf Berkas'}
          subtitle={(b) => b.fileNumber}
          actions={batchActions}
          onClose={closeMenu}
          onMouseEnter={cancelScheduledClose}
          onMouseLeave={() => scheduleCloseMenu(250)}
        />
      )}
    </div>
  );
}

export default function DocumentUploadPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-[#64748B]">Memuat Halaman Unggah Dokumen...</div>}>
      <DocumentUploadContent />
    </Suspense>
  );
}
