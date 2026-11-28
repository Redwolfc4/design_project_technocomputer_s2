'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Topbar } from '@/components/layout/Topbar';
import { AuditService } from '@/lib/modules/audit/audit.service';
import { AuditLogEntry } from '@/types';
import { formatDateTime, formatActionLabel, formatRoleLabel } from '@/lib/utils/formatters';
import {
  EyeIcon,
  CopyIcon,
  CodeIcon,
  MoreHorizontalIcon,
} from '@/components/ui/icons';
import {
  DataTableRow,
  DataTableActionMenu,
  useDataTableInteractions,
  RowAction,
  DataTableToolbar,
  DataTablePagination,
  DataTableEmptyState,
  DataTableExport,
  FilterConfig,
  DateRangeValue,
} from '@/components/shared/data-table';
import { AuditLogDetailModal } from '@/components/dashboard/audit/AuditLogDetailModal';
import { PageHeader } from '@/components/shared/PageHeader';
import { useAppScope } from '@/context/ScopeContext';
import { useToast } from '@/context/ToastContext';
import { isTimestampInDateRange } from '@/components/shared/data-table/date-picker/dateUtils';

export default function AuditTrailPage() {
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
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterAction, setFilterAction] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterRole, setFilterRole] = useState<string>('all');
  const [dateRange, setDateRange] = useState<DateRangeValue>({ preset: 'all' });
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const {
    activeMenu,
    closeMenu,
    openDropdownMenu,
    handleButtonMouseEnter,
    handleButtonMouseLeave,
    cancelScheduledClose,
    scheduleCloseMenu,
    openContextMenu,
  } = useDataTableInteractions<AuditLogEntry>();

  useEffect(() => {
    const timer = setTimeout(() => {
      setLogs(AuditService.getLogs(activeCompanyId));
    }, 0);
    return () => clearTimeout(timer);
  }, [activeCompanyId]);

  const handleCopyText = useCallback((text: string, label: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      toast.success(`${label} berhasil disalin ke clipboard!`, { title: 'Disalin' });
    }
  }, [toast]);

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      // 0. Strict Company & Department Isolation ('all' permitted only for developer)
      if (activeCompanyId !== 'all' && log.companyId !== activeCompanyId) return false;
      if (activeDepartment && activeDepartment.id !== 'all') {
        const logDept = log.department;
        if (logDept && logDept.toLowerCase() !== activeDepartment.name.toLowerCase()) {
          return false;
        }
      }

      if (filterAction !== 'all' && !log.action.toLowerCase().includes(filterAction.toLowerCase())) return false;
      if (filterStatus !== 'all' && log.status !== filterStatus) return false;
      if (filterRole !== 'all' && log.actorRole !== filterRole) return false;

      // Filter Rentang Waktu Kejadian
      if (!isTimestampInDateRange(log.timestamp, dateRange)) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchActor = log.actor.toLowerCase().includes(q);
        const matchAction = log.action.toLowerCase().includes(q);
        const matchResource = log.resourceName.toLowerCase().includes(q);
        const matchDetails = log.details.toLowerCase().includes(q);
        if (!matchActor && !matchAction && !matchResource && !matchDetails) return false;
      }
      return true;
    });
  }, [logs, filterAction, filterStatus, filterRole, dateRange, searchQuery, activeCompanyId, activeDepartment]);

  // Pagination slice
  const totalItems = filteredLogs.length;
  const paginatedLogs = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredLogs.slice(start, start + pageSize);
  }, [filteredLogs, currentPage, pageSize]);

  useEffect(() => {
    const timer = setTimeout(() => setCurrentPage(1), 0);
    return () => clearTimeout(timer);
  }, [searchQuery, filterAction, filterStatus, filterRole, dateRange, activeCompanyId, activeDepartment, pageSize]);

  const isFilterActive =
    searchQuery.trim() !== '' ||
    filterAction !== 'all' ||
    filterStatus !== 'all' ||
    filterRole !== 'all' ||
    Boolean(dateRange && dateRange.preset !== 'all');

  const handleResetFilters = () => {
    setSearchQuery('');
    setFilterAction('all');
    setFilterStatus('all');
    setFilterRole('all');
    setDateRange({ preset: 'all' });
    setCurrentPage(1);
    toast.info('Filter jejak audit forensik berhasil direset.', { title: 'Filter Direset' });
  };

  const handleExportCSV = () => {
    if (filteredLogs.length === 0) {
      toast.error('Tidak ada data log forensik untuk diekspor.', { title: 'Ekspor Gagal' });
      return;
    }

    const headers = ['Waktu', 'Aktor', 'Peran', 'Aksi Tindakan', 'Sumber Daya', 'Rincian', 'Nilai Sebelum', 'Nilai Sesudah', 'Status'];
    const rows = filteredLogs.map((l) => [
      `"${formatDateTime(l.timestamp)}"`,
      `"${l.actor.replace(/"/g, '""')}"`,
      `"${formatRoleLabel(l.actorRole)}"`,
      `"${formatActionLabel(l.action)}"`,
      `"${l.resourceName.replace(/"/g, '""')}"`,
      `"${l.details.replace(/"/g, '""')}"`,
      `"${(l.previousValue || '').replace(/"/g, '""')}"`,
      `"${(l.newValue || '').replace(/"/g, '""')}"`,
      `"${l.status}"`,
    ]);
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `dokumenai_audit_trail_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Berhasil mengekspor ${filteredLogs.length} rekam log ke CSV!`, {
      title: 'Ekspor CSV Selesai',
    });
  };

  const handleExportExcel = () => {
    if (filteredLogs.length === 0) {
      toast.error('Tidak ada data log forensik untuk diekspor.', { title: 'Ekspor Gagal' });
      return;
    }

    const escapeHtml = (val: string) =>
      val
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const tableHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="utf-8"/></head>
      <body>
        <table border="1">
          <thead>
            <tr style="background-color: #4F46E5; color: #FFFFFF; font-weight: bold;">
              <th>Waktu</th>
              <th>Aktor</th>
              <th>Peran</th>
              <th>Aksi Tindakan</th>
              <th>Sumber Daya</th>
              <th>Rincian</th>
              <th>Nilai Sebelum</th>
              <th>Nilai Sesudah</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${filteredLogs
              .map(
                (l) => `
              <tr>
                <td>${escapeHtml(formatDateTime(l.timestamp))}</td>
                <td>${escapeHtml(l.actor)}</td>
                <td>${escapeHtml(formatRoleLabel(l.actorRole))}</td>
                <td>${escapeHtml(formatActionLabel(l.action))}</td>
                <td>${escapeHtml(l.resourceName)}</td>
                <td>${escapeHtml(l.details)}</td>
                <td>${escapeHtml(l.previousValue || '')}</td>
                <td>${escapeHtml(l.newValue || '')}</td>
                <td>${escapeHtml(l.status.toUpperCase())}</td>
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
    link.setAttribute('download', `dokumenai_audit_trail_${new Date().toISOString().slice(0, 10)}.xls`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Berhasil mengekspor ${filteredLogs.length} rekam log ke Excel (.xls)!`, {
      title: 'Ekspor Excel Selesai',
    });
  };

  const filterConfigs: FilterConfig[] = [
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
      id: 'action',
      label: 'Tipe Tindakan',
      type: 'select',
      placeholder: 'Semua Tindakan',
      searchable: true,
      options: [
        { label: 'Semua Tindakan', value: 'all' },
        { label: 'Unggah / Upload', value: 'upload' },
        { label: 'Persetujuan / Approval', value: 'approve' },
        { label: 'Penolakan / Reject', value: 'reject' },
        { label: 'Verifikasi / Koreksi', value: 'verify' },
        { label: 'Pembaruan / Update', value: 'update' },
        { label: 'Hapus / Delete', value: 'delete' },
        { label: 'Ekspor / Export', value: 'export' },
        { label: 'Antrean Batch', value: 'batch' },
      ],
      selectedValue: filterAction,
      onChange: (val) => setFilterAction(val),
    },
    {
      id: 'status',
      label: 'Status Kepatuhan',
      type: 'select',
      placeholder: 'Semua Status',
      searchable: true,
      options: [
        { label: 'Semua Status', value: 'all' },
        { label: 'Success / Berhasil', value: 'success' },
        { label: 'Warning / Peringatan', value: 'warning' },
        { label: 'Failure / Gagal', value: 'failure' },
      ],
      selectedValue: filterStatus,
      onChange: (val) => setFilterStatus(val),
    },
    {
      id: 'role',
      label: 'Peran Aktor (Role)',
      type: 'select',
      placeholder: 'Semua Peran',
      options: [
        { label: 'Semua Peran Aktor', value: 'all' },
        { label: 'Super Admin / CISO', value: 'super_admin' },
        { label: 'Finance & Tax Supervisor', value: 'finance_supervisor' },
        { label: 'Document Reviewer (HITL)', value: 'document_reviewer' },
        { label: 'Auditor Eksternal', value: 'auditor' },
        { label: 'System AI Engine', value: 'system' },
      ],
      selectedValue: filterRole,
      onChange: (val) => setFilterRole(val),
      searchable: true,
    },
    {
      id: 'dateRange',
      label: 'Rentang Waktu Audit',
      type: 'date-range',
      placeholder: 'Semua Waktu',
      selectedValue: dateRange,
      onChange: (val) => setDateRange(val as DateRangeValue),
    },
  ];

  const auditActions: RowAction<AuditLogEntry>[] = useMemo(
    () => [
      {
        id: 'inspect_log',
        label: 'Inspeksi Forensik Lengkap',
        icon: <EyeIcon className="w-4 h-4 text-[#4F46E5]" />,
        onSelect: (log) => setSelectedLog(log),
      },
      {
        id: 'copy_ip',
        label: 'Salin Alamat IP Aktor',
        icon: <CopyIcon className="w-4 h-4 text-[#64748B]" />,
        onSelect: (log) => handleCopyText(log.ipAddress || '192.168.1.104', 'Alamat IP'),
      },
      {
        id: 'copy_log_id',
        label: 'Salin ID Entri Forensik',
        icon: <CodeIcon className="w-4 h-4 text-[#64748B]" />,
        onSelect: (log) => handleCopyText(log.id, 'Log ID'),
      },
    ],
    [handleCopyText]
  );

  return (
    <div className="flex-1 flex flex-col relative">
      <Topbar
        title="Audit Trail Forensik & Rekam Jejak Kepatuhan"
        subtitle="Log aktivitas kepatuhan tidak dapat dimodifikasi untuk setiap tindakan persetujuan dan pengunggahan"
      />

      <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8 space-y-6 min-w-0">
        <PageHeader
          title="Audit Trail Forensik & Rekam Jejak Kepatuhan"
          subtitle="Log aktivitas kepatuhan tidak dapat dimodifikasi untuk setiap tindakan persetujuan dan pengunggahan."
          badge={{ label: 'Jalur Forensik Aktif', variant: 'success' }}
          actions={
            <div className="flex items-center gap-3">
              <DataTableExport
                options={{
                  onExportCSV: handleExportCSV,
                  onExportExcel: handleExportExcel,
                  disabled: filteredLogs.length === 0,
                }}
              />
            </div>
          }
        />

        {/* Reusable Global DataTableToolbar */}
        <DataTableToolbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Cari aktor, aksi tindakan, atau sumber berkas..."
          filters={filterConfigs}
          totalFiltered={filteredLogs.length}
          totalUnfiltered={logs.length}
          entityName="log forensik"
          isFilterActive={isFilterActive}
          onResetFilters={handleResetFilters}
        />

        {/* Audit Table */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#FAFAFF] text-[11px] font-bold text-[#64748B] uppercase tracking-wider select-none">
                  <th className="py-3 px-5">Waktu Aktivitas</th>
                  <th className="py-3 px-5">Aktor / Pengguna</th>
                  <th className="py-3 px-5">Aksi Tindakan</th>
                  <th className="py-3 px-5">Target Sumber Berkas</th>
                  <th className="py-3 px-5">Rincian Perubahan</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-xs text-[#334155]">
                {paginatedLogs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-0">
                      <DataTableEmptyState
                        title="Tidak ada log forensik yang sesuai"
                        description="Coba sesuaikan kata kunci pencarian atau reset filter tipe tindakan dan status."
                        isFilterActive={isFilterActive}
                        onResetFilters={handleResetFilters}
                      />
                    </td>
                  </tr>
                ) : (
                  paginatedLogs.map((log) => (
                    <DataTableRow
                      key={log.id}
                      row={log}
                      onRowDoubleClick={(l) => setSelectedLog(l)}
                      onRowContextMenu={(l, e) => openContextMenu(l, e, 'Aksi Audit Log')}
                    >
                      <td className="py-3.5 px-5 font-mono text-[#64748B]">
                        {formatDateTime(log.timestamp)}
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="font-bold text-[#0F172A]">{log.actor}</div>
                        <div className="text-[10px] text-[#64748B]">{formatRoleLabel(log.actorRole)}</div>
                      </td>
                      <td className="py-3.5 px-5 font-semibold text-[#4F46E5]">
                        {formatActionLabel(log.action)}
                      </td>
                      <td className="py-3.5 px-5 font-medium text-[#0F172A]">
                        {log.resourceName}
                      </td>
                      <td className="py-3.5 px-5 text-[#475569] max-w-sm">
                        {log.details}
                        {log.previousValue && (
                          <div className="text-[10px] text-[#64748B] mt-0.5">
                            {log.previousValue.replace(/_/g, ' ')} →{' '}
                            <strong className="text-[#059669]">{log.newValue?.replace(/_/g, ' ')}</strong>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-5">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${log.status === 'success'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                        >
                          {log.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={(e) => openDropdownMenu(log, e, 'Aksi Audit Log')}
                          onMouseEnter={(e) => handleButtonMouseEnter(log, e, 'Aksi Audit Log')}
                          onMouseLeave={handleButtonMouseLeave}
                          title="Menu Aksi"
                          className="p-1.5 rounded-md border border-[#CBD5E1] bg-white hover:bg-[#EEF2FF] text-slate-600 hover:text-[#4F46E5] transition-colors"
                        >
                          <MoreHorizontalIcon className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </DataTableRow>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Reusable DataTablePagination Controls */}
          <DataTablePagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={totalItems}
            pageSizeOptions={[5, 10, 20, 50]}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      </main>

      {/* Forensic Inspection Modal */}
      {selectedLog && (
        <AuditLogDetailModal
          log={selectedLog}
          onClose={() => setSelectedLog(null)}
          onCopyText={handleCopyText}
        />
      )}

      {/* Floating Action Menu */}
      {activeMenu && (
        <DataTableActionMenu
          isOpen={Boolean(activeMenu)}
          position={activeMenu.position}
          row={activeMenu.row}
          title={activeMenu.title || 'Aksi Audit Log'}
          subtitle={(l) => `${formatActionLabel(l.action)} - ${l.resourceName}`}
          actions={auditActions}
          onClose={closeMenu}
          onMouseEnter={cancelScheduledClose}
          onMouseLeave={() => scheduleCloseMenu(250)}
        />
      )}
    </div>
  );
}
