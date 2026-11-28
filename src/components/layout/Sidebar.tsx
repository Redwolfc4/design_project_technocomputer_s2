'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BrandLogo } from '@/components/shared/BrandLogo';
import {
  BarChart3Icon,
  FileTextIcon,
  CheckSquareIcon,
  DownloadIcon,
  ShieldCheckIcon,
  UsersIcon,
  SettingsIcon,
  UploadCloudIcon,
  XIcon,
  LogOutIcon,
  BuildingIcon,
  PlusIcon,
} from '@/components/ui/icons';
import { MockDocumentService } from '@/lib/mocks/storage';
import { MockAuthService } from '@/lib/services/mockAuth';
import { DocumentService } from '@/lib/modules/documents/document.service';
import { CompanyService } from '@/lib/modules/companies/company.service';
import { DEMO_PERSONAS } from '@/lib/constants/personas';
import { TruncatedTextWithTooltip } from '@/components/ui/Tooltip';
import { Select, SelectOption } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { UserRole, UserPersona } from '@/types';
import { useSidebar } from '@/context/SidebarContext';
import { useAppMode } from '@/context/ModeContext';
import { useAppScope } from '@/context/ScopeContext';
import { useAppRoutes } from '@/context/RouteContext';
import { useToast } from '@/context/ToastContext';

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export function Sidebar() {
  const pathname = usePathname();
  const { isOpen, closeSidebar } = useSidebar();
  const { isDemo, isProduction, tenantName, logout, user, refreshUser } = useAppMode();
  const { companies, activeCompanyId, activeCompany, refreshCompanies } = useAppScope();
  const { getRoute } = useAppRoutes();
  const toast = useToast();

  const [currentUser, setCurrentUser] = useState<UserPersona>(() => DEMO_PERSONAS.finance_supervisor);

  const [pendingCount, setPendingCount] = useState<number>(0);

  // Add Company Modal (Sandbox Demo)
  const [isAddCompanyOpen, setIsAddCompanyOpen] = useState(false);
  const [newCompanyName, setNewCompanyName] = useState('');
  const [newCompanyCode, setNewCompanyCode] = useState('');
  const [newCompanyTaxId, setNewCompanyTaxId] = useState('');
  const [newCompanyAddress, setNewCompanyAddress] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      const docs = DocumentService.getDocuments(activeCompanyId);
      setPendingCount(docs.filter((d) => d.status === 'needs_review').length);
      setCurrentUser(MockDocumentService.getCurrentUser());
    }, 0);
    return () => clearTimeout(timer);
  }, [activeCompanyId, pathname]);

  const handleRoleChange = (newRole: UserRole) => {
    const basePersona = DEMO_PERSONAS[newRole];
    if (basePersona) {
      const depts = CompanyService.getDepartments(activeCompanyId);
      const matchedDept =
        depts.find((d) => d.name.toLowerCase() === basePersona.department.toLowerCase())?.name ||
        depts[0]?.name ||
        basePersona.department;
      const scopedPersona: UserPersona = {
        ...basePersona,
        companyId: activeCompanyId,
        department: matchedDept,
      };
      MockDocumentService.setCurrentUser(scopedPersona);
      MockAuthService.loginDemo(scopedPersona);
      setCurrentUser(scopedPersona);
      window.location.reload();
    }
  };

  const handleDemoCompanyChange = (newCompanyId: string) => {
    if (newCompanyId === activeCompanyId) return;
    const res = MockAuthService.switchDemoCompany(newCompanyId);
    if (res.success) {
      refreshCompanies();
      refreshUser();
      window.location.reload();
    }
  };

  const handleCreateDemoCompany = (e: React.FormEvent) => {
    e.preventDefault();
    const res = CompanyService.createCompany({
      name: newCompanyName,
      code: newCompanyCode,
      taxId: newCompanyTaxId,
      address: newCompanyAddress,
    });
    if (!res.success || !res.company) {
      toast.error(res.error || 'Gagal menambahkan perusahaan.', {
        title: 'Tambah Company Gagal',
        badge: 'Demo Sandbox',
      });
      return;
    }

    MockAuthService.switchDemoCompany(res.company.id);
    refreshCompanies();
    refreshUser();
    setNewCompanyName('');
    setNewCompanyCode('');
    setNewCompanyTaxId('');
    setNewCompanyAddress('');
    setIsAddCompanyOpen(false);
    toast.success(`Perusahaan "${res.company.name}" dibuat dengan ruang data terisolasi!`, {
      title: 'Company Aktif',
      badge: res.company.code,
    });
    setTimeout(() => {
      window.location.reload();
    }, 350);
  };

  const demoRoleOptions: SelectOption<UserRole>[] = [
    {
      value: 'finance_supervisor',
      label: 'Finance & Tax Supervisor',
      description: 'Persona: Dewi Lestari',
      badge: 'Approval',
    },
    {
      value: 'super_admin',
      label: 'Super Admin / CISO',
      description: 'Persona: Budi Santoso',
      badge: 'Admin',
    },
    {
      value: 'document_reviewer',
      label: 'Document Specialist',
      description: 'Persona: Rizky Pratama',
      badge: 'HITL',
    },
    {
      value: 'auditor',
      label: 'Compliance Auditor',
      description: 'Persona: Siti Aminah',
      badge: 'Read/Audit',
    },
  ];

  const demoCompanyOptions: SelectOption<string>[] = companies.map((c) => ({
    value: c.id,
    label: c.name,
    description: `NPWP: ${c.taxId}`,
    badge: c.code,
  }));

  const navItems: NavItem[] = [
    { label: 'Ringkasan Utama', href: getRoute(''), icon: BarChart3Icon },
    { label: 'Unggah Batch', href: getRoute('/upload'), icon: UploadCloudIcon },
    {
      label: 'Antrean Verifikasi',
      href: getRoute('/verification'),
      icon: CheckSquareIcon,
      badge: pendingCount > 0 ? pendingCount : undefined,
    },
    { label: 'Repositori Dokumen', href: getRoute('/documents'), icon: FileTextIcon },
    { label: 'Ekspor & Integrasi', href: getRoute('/export'), icon: DownloadIcon },
    { label: 'Audit Trail Forensik', href: getRoute('/audit'), icon: ShieldCheckIcon },
    { label: 'Tim & Hak Akses', href: getRoute('/users'), icon: UsersIcon },
  ];

  const settingsItem: NavItem = {
    label: 'Pengaturan Workspace',
    href: getRoute('/settings'),
    icon: SettingsIcon,
  };
  const isSettingsActive = pathname === settingsItem.href;

  return (
    <>
      {isOpen && (
        <div
          onClick={closeSidebar}
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 lg:hidden transition-opacity"
          aria-hidden="true"
        />
      )}

      <aside
        className={`w-72 border-r border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] flex flex-col h-screen fixed left-0 top-0 z-50 transition-transform duration-200 ease-in-out select-none ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-[#E2E8F0] dark:border-[#1F2937]">
          <Link href="/" className="hover:opacity-90 transition-opacity">
            <BrandLogo size={36} textSize="base" />
          </Link>

          <button
            type="button"
            onClick={closeSidebar}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden cursor-pointer"
            aria-label="Tutup sidebar"
          >
            <XIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Demo Mode: Sandbox Role & Isolated Company Switcher | Production Mode: Strictly Locked Tenant Profile */}
        {isDemo ? (
          <div className="p-3.5 border-b border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 space-y-2.5">
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-900 dark:text-neutral-100 flex items-center justify-between">
                <span>Company Simulasi</span>
                <button
                  type="button"
                  onClick={() => setIsAddCompanyOpen(true)}
                  className="text-[10px] bg-white border border-indigo-200 text-[#4F46E5] hover:bg-indigo-50 px-2 py-0.5 rounded font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <PlusIcon className="w-3 h-3" />
                  <span>Company</span>
                </button>
              </div>
              <Select<string>
                size="sm"
                value={activeCompanyId}
                options={demoCompanyOptions}
                onChange={handleDemoCompanyChange}
                aria-label="Company Simulasi"
                minDropdownWidth={260}
              />
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300 flex items-center justify-between">
                <span>Peran Demo</span>
                <span className="text-[9px] bg-[#4F46E5] text-white px-2 py-0.5 rounded font-extrabold shadow-sm">
                  SANDBOX
                </span>
              </div>
              <Select<UserRole>
                size="sm"
                value={currentUser.role}
                options={demoRoleOptions}
                onChange={handleRoleChange}
                aria-label="Peran Pengguna Demo"
                minDropdownWidth={256}
              />
            </div>
          </div>
        ) : (
          <div className="p-4 border-b border-[#E2E8F0] bg-[#F8FAFC]">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-1.5 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5">
                <BuildingIcon className="w-3.5 h-3.5 text-[#4F46E5]" />
                <span>Tenant Terisolasi</span>
              </span>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[9px] font-extrabold text-emerald-700">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                {activeCompany?.code || 'LOCKED'}
              </span>
            </div>
            <div className="text-sm font-bold text-[#0F172A] truncate" title={activeCompany?.name || tenantName}>
              {activeCompany?.name || tenantName}
            </div>
            <div className="text-[11px] text-[#64748B] mt-0.5 truncate">
              NPWP: {activeCompany?.taxId || '01.345.678.9-012.000'}
            </div>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeSidebar}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${isActive
                    ? 'bg-[#EEF2FF] dark:bg-[#1E1B4B]/80 text-[#4F46E5] dark:text-[#818CF8] font-bold shadow-sm'
                    : 'text-[#475569] dark:text-gray-400 hover:bg-[#F8FAFC] dark:hover:bg-[#1F2937] hover:text-[#0F172A] dark:hover:text-gray-200'
                  }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`w-5 h-5 shrink-0 ${isActive ? 'text-[#4F46E5] dark:text-[#818CF8]' : 'text-[#64748B] dark:text-gray-400'
                      }`}
                  />
                  <span className="tracking-tight">{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span className="bg-[#4F46E5] text-white text-xs font-bold px-2 py-0.5 rounded-full min-w-5 text-center shadow-sm">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Pinned Workspace Settings (attached above User Card Footer) */}
        <div className="px-3.5 py-2 border-t border-[#E2E8F0] dark:border-[#1F2937]">
          <Link
            href={settingsItem.href}
            onClick={closeSidebar}
            className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${isSettingsActive
                ? 'bg-[#EEF2FF] dark:bg-[#1E1B4B]/80 text-[#4F46E5] dark:text-[#818CF8] font-bold shadow-sm'
                : 'text-[#475569] dark:text-gray-400 hover:bg-[#F8FAFC] dark:hover:bg-[#1F2937] hover:text-[#0F172A] dark:hover:text-gray-200'
              }`}
          >
            <div className="flex items-center gap-3">
              <SettingsIcon
                className={`w-5 h-5 shrink-0 ${isSettingsActive ? 'text-[#4F46E5] dark:text-[#818CF8]' : 'text-[#64748B] dark:text-gray-400'
                  }`}
              />
              <span className="tracking-tight">{settingsItem.label}</span>
            </div>
          </Link>
        </div>

        {/* User Card Footer */}
        <div className="p-4 border-t border-[#E2E8F0] dark:border-[#1F2937] bg-[#FAFAFF] dark:bg-[#0D1322]/50 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#4F46E5] text-white flex items-center justify-center font-bold text-sm ring-2 ring-[#EEF2FF] shrink-0 shadow-sm">
              {(isProduction && user?.name ? user.name : currentUser.name)
                .split(' ')
                .map((n) => n[0])
                .slice(0, 2)
                .join('')}
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <TruncatedTextWithTooltip
                text={isProduction && user?.name ? user.name : currentUser.name}
                className="text-sm font-semibold text-[#0F172A] dark:text-gray-200"
                position="top"
              />
              <TruncatedTextWithTooltip
                text={isProduction && user?.roleTitle ? user.roleTitle : currentUser.roleTitle}
                className="text-xs text-[#64748B] dark:text-[#94A3B8]"
                position="top"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            title="Keluar Sesi"
            className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <LogOutIcon className="w-5 h-5" />
          </button>
        </div>
      </aside>

      {/* Sandbox Modal to Add New Company Tenant */}
      <Modal
        isOpen={isAddCompanyOpen}
        onClose={() => setIsAddCompanyOpen(false)}
        title="+ Tambah Perusahaan (Tenant) Baru"
        subtitle="Setiap perusahaan memiliki workspace, dokumen, antrean batch, anggota RBAC, dan pengaturan terisolasi secara terpisah."
        maxWidth="md"
      >
        <form onSubmit={handleCreateDemoCompany} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-[#0F172A] block">
              Nama Perusahaan <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={newCompanyName}
              onChange={(e) => setNewCompanyName(e.target.value)}
              placeholder="Contoh: PT Maju Sentosa Manufaktur Tbk"
              className="w-full px-3 py-2 bg-[#FAFAFF] border border-[#CBD5E1] rounded-lg text-xs font-semibold text-[#0F172A]"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#0F172A] block">
                Kode Tenant <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={newCompanyCode}
                onChange={(e) => setNewCompanyCode(e.target.value.toUpperCase())}
                placeholder="Contoh: MSM-BDG"
                className="w-full px-3 py-2 bg-[#FAFAFF] border border-[#CBD5E1] rounded-lg text-xs font-semibold text-[#0F172A] uppercase"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-[#0F172A] block">
                NPWP Perusahaan <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={newCompanyTaxId}
                onChange={(e) => setNewCompanyTaxId(e.target.value)}
                placeholder="01.555.666.7-021.000"
                className="w-full px-3 py-2 bg-[#FAFAFF] border border-[#CBD5E1] rounded-lg text-xs font-semibold text-[#0F172A]"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-[#0F172A] block">Alamat Kantor (Opsional)</label>
            <input
              type="text"
              value={newCompanyAddress}
              onChange={(e) => setNewCompanyAddress(e.target.value)}
              placeholder="Jl. Asia Afrika No. 88, Bandung"
              className="w-full px-3 py-2 bg-[#FAFAFF] border border-[#CBD5E1] rounded-lg text-xs font-medium text-[#0F172A]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsAddCompanyOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold cursor-pointer"
            >
              Buat & Masuk Tenant
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
