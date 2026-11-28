'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { ArrowRightIcon, BuildingIcon, PlusIcon } from '@/components/ui/icons';
import { Select } from '@/components/ui/Select';
import { DEMO_PERSONAS } from '@/lib/constants/personas';
import { formatRoleLabel } from '@/lib/utils/formatters';
import { MockDocumentService } from '@/lib/mocks/storage';
import { MockAuthService } from '@/lib/services/mockAuth';
import { CompanyService } from '@/lib/modules/companies/company.service';
import { CompanyScope, UserRole } from '@/types';
import { useToast } from '@/context/ToastContext';

interface DemoLoginFormProps {
  onSwitchToRegister: () => void;
}

export const DemoLoginForm: React.FC<DemoLoginFormProps> = ({ onSwitchToRegister }) => {
  const router = useRouter();
  const toast = useToast();
  const [companies, setCompanies] = useState<CompanyScope[]>(() => CompanyService.getCompanies());
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(() => CompanyService.getCompanies()[0]?.id || 'comp-01');
  const [selectedRole, setSelectedRole] = useState<UserRole>('finance_supervisor');
  const [showAddCompany, setShowAddCompany] = useState(false);
  const [newCompanyName, setNewCompanyName] = useState('');
  const [newCompanyCode, setNewCompanyCode] = useState('');
  const [newCompanyTaxId, setNewCompanyTaxId] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSelectRole = (nextRole: UserRole) => {
    setSelectedRole(nextRole);
    if (nextRole === 'developer') {
      setSelectedCompanyId('all');
    } else if (selectedCompanyId === 'all') {
      setSelectedCompanyId(companies[0]?.id || 'comp-01');
    }
  };

  const handleCreateQuickCompany = () => {
    const res = CompanyService.createCompany({
      name: newCompanyName,
      code: newCompanyCode,
      taxId: newCompanyTaxId,
    });
    if (!res.success || !res.company) {
      toast.error(res.error || 'Gagal menambahkan perusahaan.', {
        title: 'Tambah Company Gagal',
        badge: 'Demo Sandbox',
      });
      return;
    }

    const updatedList = CompanyService.getCompanies();
    setCompanies(updatedList);
    setSelectedCompanyId(res.company.id);
    setNewCompanyName('');
    setNewCompanyCode('');
    setNewCompanyTaxId('');
    setShowAddCompany(false);
    toast.success(`Perusahaan "${res.company.name}" siap dipakai dengan ruang data terisolasi!`, {
      title: 'Company Ditambahkan',
      badge: 'Demo Sandbox',
    });
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const basePersona = DEMO_PERSONAS[selectedRole];
    if (!basePersona) {
      toast.error('Peran demo tidak ditemukan. Silakan pilih peran lain.', {
        title: 'Sesi Demo Gagal',
        badge: 'Demo Sandbox',
      });
      return;
    }

    const isDev = selectedRole === 'developer';
    const selectedCompany =
      selectedCompanyId !== 'all'
        ? CompanyService.getCompanyById(selectedCompanyId) || CompanyService.getCompanies()[0]
        : null;
    const companyDepts = selectedCompany
      ? CompanyService.getDepartments(selectedCompany.id)
      : [];
    const matchingDept =
      companyDepts.find((d) => d.name.toLowerCase() === basePersona.department.toLowerCase())?.name ||
      companyDepts[0]?.name ||
      basePersona.department;

    const scopedPersona = {
      ...basePersona,
      companyId: isDev ? (selectedCompany ? selectedCompany.id : 'all') : selectedCompany?.id || 'comp-01',
      department: matchingDept,
    };

    setIsLoading(true);
    setTimeout(() => {
      MockDocumentService.setCurrentUser(scopedPersona);
      MockAuthService.loginDemo(scopedPersona);
      toast.success(
        `Masuk sebagai ${scopedPersona.name} (${scopedPersona.roleTitle}) pada scope ${
          selectedCompany ? selectedCompany.name : 'Semua Perusahaan (Global Developer)'
        }.`,
        {
          title: 'Mode Demo Aktif',
          badge: selectedCompany ? selectedCompany.code : 'GLOBAL',
        }
      );
      router.push('/demo/dashboard');
    }, 450);
  };

  return (
    <div className="w-full max-w-md mx-auto p-6 sm:p-8 flex flex-col justify-between gap-6">
      <div className="space-y-5">
        <div className="space-y-2">
          <BrandLogo size={36} textSize="base" subtitle="" />
          <h2 className="text-2xl font-black text-[#0F172A] tracking-tight">
            Portal Operasional Demo
          </h2>
          <p className="text-xs text-[#64748B]">
            Pilih perusahaan (tenant terisolasi) dan peran simulasi di bawah ini
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          {/* Company Selection + Inline Quick Create */}
          <div className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#334155] inline-flex items-center gap-1.5">
                <BuildingIcon className="w-3.5 h-3.5 text-[#4F46E5]" />
                <span>Perusahaan (Scope Data)</span>
              </label>
              <button
                type="button"
                onClick={() => setShowAddCompany((prev) => !prev)}
                className="text-[11px] font-bold text-[#4F46E5] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <PlusIcon className="w-3 h-3" />
                <span>{showAddCompany ? 'Tutup Form' : 'Tambah Company'}</span>
              </button>
            </div>

            <Select<string>
              value={selectedCompanyId}
              onChange={(val) => setSelectedCompanyId(val)}
              options={[
                ...(selectedRole === 'developer'
                  ? [
                      {
                        value: 'all',
                        label: 'Semua Perusahaan (Global Developer)',
                        description: 'Lihat seluruh data & filter lintas perusahaan',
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
              ]}
              aria-label="Pilih Perusahaan Simulasi"
            />

            {showAddCompany && (
              <div className="pt-2 border-t border-[#E2E8F0] space-y-2">
                <input
                  type="text"
                  value={newCompanyName}
                  onChange={(e) => setNewCompanyName(e.target.value)}
                  placeholder="Nama PT (cth: PT Karya Energi Mandiri)"
                  className="w-full text-xs font-semibold px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={newCompanyCode}
                    onChange={(e) => setNewCompanyCode(e.target.value.toUpperCase())}
                    placeholder="Kode (cth: KEM-BDG)"
                    className="w-full text-xs font-semibold px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] uppercase"
                  />
                  <input
                    type="text"
                    value={newCompanyTaxId}
                    onChange={(e) => setNewCompanyTaxId(e.target.value)}
                    placeholder="NPWP Perusahaan"
                    className="w-full text-xs font-semibold px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleCreateQuickCompany}
                  className="w-full py-2 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-[11px] font-bold cursor-pointer"
                >
                  Simpan Company Baru
                </button>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-[#475569]">Pilih Peran Demo:</label>
            <div className="space-y-2">
              {Object.values(DEMO_PERSONAS).map((persona) => {
                const isChecked = selectedRole === persona.role;
                return (
                  <div
                    key={persona.id}
                    onClick={() => handleSelectRole(persona.role)}
                    className={`p-3 rounded-xl border-2 cursor-pointer transition-all flex items-center justify-between ${
                      isChecked
                        ? 'border-[#4F46E5] bg-[#EEF2FF]/60 shadow-sm ring-2 ring-[#4F46E5]/10'
                        : 'border-[#E2E8F0] hover:border-[#CBD5E1] bg-white'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold text-[#0F172A]">{persona.name}</div>
                      <div className="text-[11px] text-[#64748B]">{persona.roleTitle}</div>
                    </div>
                    <span className="text-[10px] font-bold uppercase text-[#4F46E5] px-2 py-0.5 rounded bg-white border border-indigo-200 shadow-sm">
                      {formatRoleLabel(persona.role)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold shadow-md shadow-[#4F46E5]/25 transition-all cursor-pointer disabled:opacity-70 mt-2"
          >
            {isLoading ? (
              <span className="inline-flex items-center gap-2">
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Membuka Sesi Demo...</span>
              </span>
            ) : (
              <>
                <span>Masuk Sebagai {DEMO_PERSONAS[selectedRole]?.name.split(' ')[0]}</span>
                <ArrowRightIcon className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>

      <div className="pt-6 border-t border-[#E2E8F0] text-center space-y-2">
        <p className="text-xs text-[#64748B]">
          Ingin mendaftarkan peran & company simulasi baru?{' '}
          <button
            type="button"
            onClick={onSwitchToRegister}
            className="font-bold text-[#4F46E5] hover:underline cursor-pointer"
          >
            Daftar Simulasi Demo
          </button>
        </p>

        <div>
          <Link href="/" className="text-[11px] text-[#94A3B8] hover:text-[#475569] font-medium transition-colors">
            ← Kembali ke Beranda DokumenAI
          </Link>
        </div>
      </div>
    </div>
  );
};
