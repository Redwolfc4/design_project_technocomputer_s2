'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { ArrowRightIcon, BuildingIcon, PlusIcon } from '@/components/ui/icons';
import { Select } from '@/components/ui/Select';
import { MockDocumentService } from '@/lib/mocks/storage';
import { MockAuthService } from '@/lib/services/mockAuth';
import { CompanyService } from '@/lib/modules/companies/company.service';
import { useToast } from '@/context/ToastContext';
import { CompanyScope, UserPersona, UserRole } from '@/types';

function createCustomDemoPersonaId(): string {
  return `custom-${Date.now()}`;
}

interface DemoRegisterFormProps {
  onSwitchToLogin: () => void;
}

export const DemoRegisterForm: React.FC<DemoRegisterFormProps> = ({ onSwitchToLogin }) => {
  const router = useRouter();
  const toast = useToast();
  const [companies] = useState<CompanyScope[]>(() => CompanyService.getCompanies());
  const [companyMode, setCompanyMode] = useState<'existing' | 'new'>('existing');
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(() => CompanyService.getCompanies()[0]?.id || 'comp-01');

  const [newCompanyName, setNewCompanyName] = useState('');
  const [newCompanyCode, setNewCompanyCode] = useState('');
  const [newCompanyTaxId, setNewCompanyTaxId] = useState('');

  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('document_reviewer');
  const [department, setDepartment] = useState(() => {
    const depts = CompanyService.getDepartments('comp-01');
    return depts[0]?.name || 'Finance, AP & Tax';
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSelectCompany = (compId: string) => {
    setSelectedCompanyId(compId);
    const depts = CompanyService.getDepartments(compId);
    if (depts[0]?.name) {
      setDepartment(depts[0].name);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedName = name.trim();
    const trimmedDepartment = department.trim();

    if (!trimmedName || trimmedName.length < 2) {
      const msg = 'Nama lengkap peserta demo wajib diisi (minimal 2 karakter).';
      setErrorMsg(msg);
      toast.error(msg, {
        title: 'Profil Demo Tidak Lengkap',
        badge: 'Demo Sandbox',
      });
      return;
    }

    if (companyMode === 'new') {
      if (!newCompanyName.trim() || !newCompanyCode.trim() || !newCompanyTaxId.trim()) {
        const msg = 'Nama Perusahaan, Kode Perusahaan, dan NPWP wajib diisi lengkap.';
        setErrorMsg(msg);
        toast.error(msg, {
          title: 'Data Company Tidak Lengkap',
          badge: 'Demo Sandbox',
        });
        return;
      }
    }

    if (!trimmedDepartment) {
      const msg = 'Departemen / divisi peserta demo wajib diisi.';
      setErrorMsg(msg);
      toast.error(msg, {
        title: 'Profil Demo Tidak Lengkap',
        badge: 'Demo Sandbox',
      });
      return;
    }

    setIsLoading(true);

    let resolvedCompany = CompanyService.getCompanyById(selectedCompanyId) || CompanyService.getCompanies()[0];
    if (companyMode === 'new') {
      const created = CompanyService.createCompany({
        name: newCompanyName.trim(),
        code: newCompanyCode.trim(),
        taxId: newCompanyTaxId.trim(),
      });
      if (!created.success || !created.company) {
        setIsLoading(false);
        const err = created.error || 'Gagal membuat perusahaan baru.';
        setErrorMsg(err);
        toast.error(err, { title: 'Buat Company Gagal', badge: 'Demo Sandbox' });
        return;
      }
      resolvedCompany = created.company;
    }

    const isDeveloper = role === 'developer';
    const newPersona: UserPersona = {
      id: createCustomDemoPersonaId(),
      name: trimmedName,
      email: `${trimmedName.toLowerCase().replace(/[^a-z0-9]/g, '.')}@${resolvedCompany.code.toLowerCase()}.co.id`,
      role,
      roleTitle:
        role === 'developer'
          ? 'Platform Multi-Company Developer (Simulasi)'
          : role === 'super_admin'
          ? 'Super Admin (Simulasi)'
          : role === 'finance_supervisor'
          ? 'Finance Supervisor (Simulasi)'
          : role === 'auditor'
          ? 'Auditor Eksternal (Simulasi)'
          : 'Document Specialist (Simulasi)',
      department: trimmedDepartment,
      companyId: isDeveloper ? 'all' : resolvedCompany.id,
      avatar: '/demo-documents/avatar.png',
      permissions: isDeveloper ? ['all', 'manage_companies', 'manage_users'] : ['read', 'write', 'verify'],
    };

    setTimeout(() => {
      MockDocumentService.setCurrentUser(newPersona);
      MockAuthService.loginDemo(newPersona);
      toast.success(
        `Profil simulasi ${trimmedName} aktif pada tenant terisolasi ${resolvedCompany.name}!`,
        {
          title: 'Sesi Demo Siap',
          badge: resolvedCompany.code,
        }
      );
      router.push('/demo/dashboard');
    }, 500);
  };

  return (
    <div className="w-full max-w-md mx-auto p-6 sm:p-8 flex flex-col justify-between gap-6">
      <div className="space-y-5">
        <div className="space-y-2">
          <BrandLogo size={36} textSize="base" subtitle="" />
          <h2 className="text-2xl font-black text-[#0F172A] tracking-tight">
            Daftar Peran Demo Custom
          </h2>
          <p className="text-xs text-[#64748B]">
            Buat profil peran kustom & tugaskan ke company terdaftar atau company simulasi baru
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
          <div className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#334155] inline-flex items-center gap-1.5">
                <BuildingIcon className="w-3.5 h-3.5 text-[#4F46E5]" />
                <span>Perusahaan Simulasi (Company)</span>
              </label>
              <button
                type="button"
                onClick={() => setCompanyMode((prev) => (prev === 'existing' ? 'new' : 'existing'))}
                className="text-[11px] font-bold text-[#4F46E5] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                {companyMode === 'existing' ? (
                  <>
                    <PlusIcon className="w-3 h-3" />
                    <span>Buat Company Baru</span>
                  </>
                ) : (
                  <span>Pilih Company Ada</span>
                )}
              </button>
            </div>

            {companyMode === 'existing' ? (
              <Select<string>
                value={selectedCompanyId}
                onChange={handleSelectCompany}
                options={companies.map((c) => ({
                  value: c.id,
                  label: c.name,
                  description: `NPWP: ${c.taxId}`,
                  badge: c.code,
                }))}
                aria-label="Pilih Perusahaan Simulasi"
              />
            ) : (
              <div className="space-y-2">
                <input
                  type="text"
                  value={newCompanyName}
                  onChange={(e) => setNewCompanyName(e.target.value)}
                  placeholder="Nama Perusahaan Simulasi Baru"
                  className="w-full text-xs font-semibold px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={newCompanyCode}
                    onChange={(e) => setNewCompanyCode(e.target.value.toUpperCase())}
                    placeholder="Kode (cth: SJM-SBY)"
                    className="w-full text-xs font-semibold px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] uppercase"
                  />
                  <input
                    type="text"
                    value={newCompanyTaxId}
                    onChange={(e) => setNewCompanyTaxId(e.target.value)}
                    placeholder="NPWP (01.xxx.xxx.x-xxx.000)"
                    className="w-full text-xs font-semibold px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A]"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#475569]">Nama Peserta Demo</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Anugerah Saputra, M.Ak."
              className="w-full text-xs font-semibold px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#475569]">Pilih Level Hak Akses Simulasi</label>
            <Select<UserRole>
              value={role}
              onChange={(val) => setRole(val)}
              options={[
                {
                  value: 'developer',
                  label: 'Developer (Multi-Company)',
                  description: 'Akses Global Lintas Perusahaan + Filter Company',
                  badge: 'Global',
                },
                {
                  value: 'document_reviewer',
                  label: 'Document Specialist',
                  description: 'Reviewer Verifikasi HITL',
                  badge: 'HITL',
                },
                {
                  value: 'finance_supervisor',
                  label: 'Finance & Tax Supervisor',
                  description: 'Persetujuan Keuangan & Pajak',
                  badge: 'Approval',
                },
                {
                  value: 'auditor',
                  label: 'Compliance Auditor',
                  description: 'Inspeksi Forensik & Audit Trail',
                  badge: 'Read/Audit',
                },
                {
                  value: 'super_admin',
                  label: 'Super Admin / CISO',
                  description: 'Admin Tenant & Konfigurasi',
                  badge: 'Admin',
                },
              ]}
              aria-label="Pilih Level Hak Akses Simulasi"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#475569]">Departemen / Divisi</label>
            <input
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="Divisi Akuntansi / Pajak"
              className="w-full text-xs font-semibold px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold shadow-md shadow-[#4F46E5]/25 transition-all cursor-pointer disabled:opacity-70 mt-3"
          >
            {isLoading ? (
              <span className="inline-flex items-center gap-2">
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Menyiapkan Sesi Simulasi...</span>
              </span>
            ) : (
              <>
                <span>Mulai Simulasi Demo Sekarang</span>
                <ArrowRightIcon className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>

      <div className="pt-6 border-t border-[#E2E8F0] text-center space-y-2">
        <p className="text-xs text-[#64748B]">
          Sudah punya peran yang ingin dipakai?{' '}
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="font-bold text-[#4F46E5] hover:underline cursor-pointer"
          >
            Pilih Peran Demo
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
