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
} from '@/components/ui/icons';
import { MockDocumentService } from '@/lib/mocks/storage';
import { MockAuthService } from '@/lib/services/mockAuth';
import { DocumentService } from '@/lib/modules/documents/document.service';
import { CompanyService } from '@/lib/modules/companies/company.service';
import { DEMO_PERSONAS } from '@/lib/constants/personas';
import { TruncatedTextWithTooltip } from '@/components/ui/Tooltip';
import { Select, SelectOption } from '@/components/ui/Select';
import { UserRole, UserPersona } from '@/types';
import { useSidebar } from '@/context/SidebarContext';
import { useAppMode } from '@/context/ModeContext';
import { useAppScope } from '@/context/ScopeContext';
import { useAppRoutes } from '@/context/RouteContext';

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
  const {
    roleTier,
    canChangeCompany,
    companies,
    activeCompanyId,
    activeCompany,
    setActiveCompanyId,
    refreshCompanies,
  } = useAppScope();
  const { getRoute } = useAppRoutes();

  const [currentUser, setCurrentUser] = useState<UserPersona>(() => DEMO_PERSONAS.finance_supervisor);
  const [pendingCount, setPendingCount] = useState<number>(0);

  useEffect(() => {
    const syncSidebarState = () => {
      const docs = DocumentService.getDocuments(activeCompanyId);
      setPendingCount(docs.filter((d) => d.status === 'needs_review').length);
      setCurrentUser(MockDocumentService.getCurrentUser());
    };
    const timer = setTimeout(syncSidebarState, 0);
    window.addEventListener('dokumenai:auth-updated', syncSidebarState);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('dokumenai:auth-updated', syncSidebarState);
    };
  }, [activeCompanyId, pathname, user]);

  const effectiveDemoUser: UserPersona = user
    ? {
        ...currentUser,
        id: user.id,
        name: user.name,
        email: user.email,
        role: (user.role as UserRole) || currentUser.role,
        roleTitle: user.roleTitle,
        department: user.department,
        companyId: user.companyId,
      }
    : currentUser;

  const handleRoleChange = (newRole: UserRole) => {
    const basePersona = DEMO_PERSONAS[newRole];
    if (basePersona) {
      if (newRole === 'developer') {
        const devPersona: UserPersona = {
          ...basePersona,
          companyId: 'all',
        };
        MockDocumentService.setCurrentUser(devPersona);
        MockAuthService.loginDemo(devPersona);
        setCurrentUser(devPersona);
        window.location.reload();
        return;
      }

      const fallbackCompId =
        activeCompanyId && activeCompanyId !== 'all'
          ? activeCompanyId
          : companies[0]?.id || 'comp-01';
      const depts = CompanyService.getDepartments(fallbackCompId);
      const matchedDept =
        depts.find((d) => d.name.toLowerCase() === basePersona.department.toLowerCase())?.name ||
        depts[0]?.name ||
        basePersona.department;
      const scopedPersona: UserPersona = {
        ...basePersona,
        companyId: fallbackCompId,
        department: matchedDept,
      };
      MockDocumentService.setCurrentUser(scopedPersona);
      MockAuthService.loginDemo(scopedPersona);
      setCurrentUser(scopedPersona);
      window.location.reload();
    }
  };

  const handleCompanyScopeChange = (newCompanyId: string) => {
    if (newCompanyId === activeCompanyId) return;
    // Developer filters company globally in-place without forcing full-page reload
    if (canChangeCompany) {
      setActiveCompanyId(newCompanyId);
      return;
    }
    if (isDemo) {
      const res = MockAuthService.switchDemoCompany(newCompanyId);
      if (res.success) {
        refreshCompanies();
        refreshUser();
        window.location.reload();
      }
    }
  };

  const demoRoleOptions: SelectOption<UserRole>[] = [
    {
      value: 'developer',
      label: 'Developer (All Companies)',
      description: 'Persona: Zaki Mahendra',
      badge: 'Global',
    },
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
      description: 'Persona: Siti Rahmawati',
      badge: 'Read/Audit',
    },
  ];

  const companySelectOptions: SelectOption<string>[] = [
    ...(canChangeCompany
      ? [
          {
            value: 'all',
            label: 'Semua Perusahaan (Global)',
            description: `${companies.length} Tenant Aktif`,
            badge: 'ALL',
          },
        ]
      : []),
    ...companies.map((c) => ({
      value: c.id,
      label: c.name,
      description: `NPWP: ${c.taxId}`,
      badge: c.code,
    })),
  ];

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
    { label: 'Pengaturan Workspace', href: getRoute('/settings'), icon: SettingsIcon },
  ];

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
        className={`w-72 border-r border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] flex flex-col h-screen fixed left-0 top-0 z-50 transition-transform duration-200 ease-in-out select-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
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

        {/* Scope Panel */}
        {isDemo ? (
          <div className="p-3.5 border-b border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 space-y-2.5">
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300 flex items-center justify-between">
                <span>Peran Demo</span>
                <span
                  className={`text-[9px] text-white px-2 py-0.5 rounded font-extrabold shadow-sm ${
                    roleTier === 'developer' ? 'bg-purple-600' : 'bg-[#4F46E5]'
                  }`}
                >
                  {roleTier === 'developer' ? 'DEVELOPER' : 'SANDBOX'}
                </span>
              </div>
              <Select<UserRole>
                size="sm"
                value={effectiveDemoUser.role}
                options={demoRoleOptions}
                onChange={handleRoleChange}
                aria-label="Peran Pengguna Demo"
                minDropdownWidth={256}
              />
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-900 dark:text-neutral-100 flex items-center justify-between">
                <span>{canChangeCompany ? 'Filter Company (Global)' : 'Company Simulasi'}</span>
                <Link
                  href={getRoute('/users?tab=companies')}
                  className="text-[10px] text-[#4F46E5] hover:underline font-bold"
                >
                  Kelola Company →
                </Link>
              </div>
              <Select<string>
                size="sm"
                value={activeCompanyId}
                options={companySelectOptions}
                onChange={handleCompanyScopeChange}
                aria-label="Company Simulasi"
                minDropdownWidth={260}
              />
            </div>
          </div>
        ) : canChangeCompany ? (
          <div className="p-4 border-b border-[#E2E8F0] bg-purple-50/40 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-purple-700 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5">
                <BuildingIcon className="w-3.5 h-3.5 text-purple-600" />
                <span>Developer Multi-Company</span>
              </span>
              <Link
                href={getRoute('/users?tab=companies')}
                className="text-[10px] font-bold text-[#4F46E5] hover:underline"
              >
                CRUD Company →
              </Link>
            </div>
            <Select<string>
              size="sm"
              value={activeCompanyId}
              options={companySelectOptions}
              onChange={handleCompanyScopeChange}
              aria-label="Filter Company Global"
              minDropdownWidth={260}
            />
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
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#EEF2FF] dark:bg-[#1E1B4B]/80 text-[#4F46E5] dark:text-[#818CF8] font-bold shadow-sm'
                    : 'text-[#475569] dark:text-gray-400 hover:bg-[#F8FAFC] dark:hover:bg-[#1F2937] hover:text-[#0F172A] dark:hover:text-gray-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`w-5 h-5 shrink-0 ${
                      isActive ? 'text-[#4F46E5] dark:text-[#818CF8]' : 'text-[#64748B] dark:text-gray-400'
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

        {/* User Card Footer */}
        <div className="p-4 border-t border-[#E2E8F0] dark:border-[#1F2937] bg-[#FAFAFF] dark:bg-[#0D1322]/50 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#4F46E5] text-white flex items-center justify-center font-bold text-sm ring-2 ring-[#EEF2FF] shrink-0 shadow-sm">
              {(isProduction && user?.name ? user.name : effectiveDemoUser.name)
                .split(' ')
                .map((n) => n[0])
                .slice(0, 2)
                .join('')}
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <TruncatedTextWithTooltip
                text={isProduction && user?.name ? user.name : effectiveDemoUser.name}
                className="text-sm font-semibold text-[#0F172A] dark:text-gray-200"
                position="top"
              />
              <TruncatedTextWithTooltip
                text={isProduction && user?.roleTitle ? user.roleTitle : effectiveDemoUser.roleTitle}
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
    </>
  );
}
