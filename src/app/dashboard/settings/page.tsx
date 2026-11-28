'use client';

import React, { useState, useEffect } from 'react';
import { Topbar } from '@/components/layout/Topbar';
import { PageHeader } from '@/components/shared/PageHeader';
import { SectionHeader } from '@/components/shared/SectionHeader';
import { SettingService, INITIAL_SETTINGS } from '@/lib/modules/settings/setting.service';
import { WorkspaceSettings } from '@/types';
import { CheckIcon, BuildingIcon } from '@/components/ui/icons';
import { WebhookConfigSection } from '@/components/dashboard/settings/WebhookConfigSection';
import { useToast } from '@/context/ToastContext';
import { useAppRoutes } from '@/context/RouteContext';
import { Select } from '@/components/ui/Select';
import { useAppScope } from '@/context/ScopeContext';

export default function WorkspaceSettingsPage() {
  const toast = useToast();
  const { isDemo } = useAppRoutes();
  const { activeCompanyId, activeCompany, canChangeCompany, allowedCompanies, setActiveCompanyId } =
    useAppScope();
  const resolvedSettingsCompanyId =
    activeCompanyId === 'all' ? allowedCompanies[0]?.id || 'comp-01' : activeCompanyId;
  const resolvedCompanyObj =
    activeCompany || allowedCompanies.find((c) => c.id === resolvedSettingsCompanyId) || null;
  const [settings, setSettings] = useState<WorkspaceSettings>(INITIAL_SETTINGS);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSettings(SettingService.getSettings(resolvedSettingsCompanyId));
      setSavedSuccess(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [resolvedSettingsCompanyId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedSuccess(false);

    const badge = isDemo ? 'Demo Sandbox' : 'Konfigurasi Sistem';

    if (!settings.workspaceName.trim() || settings.workspaceName.trim().length < 3) {
      toast.error('Nama Workspace wajib diisi (minimal 3 karakter).', {
        title: 'Validasi Pengaturan Gagal',
        badge,
      });
      return;
    }

    if (!settings.companyName.trim() || settings.companyName.trim().length < 2) {
      toast.error('Nama Perusahaan PKP wajib diisi.', {
        title: 'Validasi Pengaturan Gagal',
        badge,
      });
      return;
    }

    if (!settings.taxId.trim() || settings.taxId.trim().length < 10) {
      toast.error('NPWP Perusahaan wajib diisi dengan format yang lengkap.', {
        title: 'Validasi Pengaturan Gagal',
        badge,
      });
      return;
    }

    if (
      Number.isNaN(settings.autoApproveConfidenceThreshold) ||
      settings.autoApproveConfidenceThreshold < 50 ||
      settings.autoApproveConfidenceThreshold > 100
    ) {
      toast.error('Ambang batas Auto-Approval harus berada pada rentang 50% hingga 100%.', {
        title: 'Validasi Pengaturan Gagal',
        badge,
      });
      return;
    }

    if (
      Number.isNaN(settings.defaultTaxRatePercent) ||
      settings.defaultTaxRatePercent < 0 ||
      settings.defaultTaxRatePercent > 100
    ) {
      toast.error('Tarif Default PPN harus berada pada rentang 0% hingga 100%.', {
        title: 'Validasi Pengaturan Gagal',
        badge,
      });
      return;
    }

    if (settings.webhookUrl?.trim()) {
      try {
        const parsedUrl = new URL(settings.webhookUrl.trim());
        if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
          toast.error('URL Endpoint Webhook harus menggunakan protokol http:// atau https://.', {
            title: 'Validasi Webhook Gagal',
            badge,
          });
          return;
        }
      } catch {
        toast.error('Format URL Endpoint Webhook tidak valid.', {
          title: 'Validasi Webhook Gagal',
          badge,
        });
        return;
      }
    }

    SettingService.updateSettings(
      {
        ...settings,
        companyId: resolvedSettingsCompanyId,
        workspaceName: settings.workspaceName.trim(),
        companyName: settings.companyName.trim(),
        taxId: settings.taxId.trim(),
      },
      undefined,
      resolvedSettingsCompanyId
    );
    setSavedSuccess(true);
    toast.success(
      isDemo
        ? `Pengaturan simulasi "${settings.workspaceName.trim()}" berhasil disimpan ke sandbox.`
        : `Pengaturan workspace "${settings.workspaceName.trim()}" dan aturan AI berhasil diperbarui.`,
      {
        title: 'Pengaturan Disimpan',
        badge,
      }
    );
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="flex-1 flex flex-col">
      <Topbar
        title="Pengaturan Workspace & Aturan AI"
        subtitle="Konfigurasi parameter ambang batas auto-approval, tarif PPN default, dan URL Webhook"
      />

      <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8 space-y-6 min-w-0">
        <PageHeader
          title="Pengaturan Workspace & Aturan AI"
          subtitle="Konfigurasi parameter ambang batas auto-approval, tarif PPN default, dan URL Webhook integrasi."
          badge={{ label: isDemo ? 'Demo Sandbox' : 'Konfigurasi Sistem', variant: isDemo ? 'warning' : 'neutral' }}
        />

        <form onSubmit={handleSubmit} noValidate className="p-6 sm:p-8 rounded-xl border border-[#CBD5E1] bg-white shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
            <SectionHeader
              title="Parameter Workspace Enterprise"
              description="Konfigurasi disimpan terpisah per scope perusahaan (multi-tenant isolation)."
            />
            {canChangeCompany ? (
              <div className="min-w-[260px]">
                <Select<string>
                  size="sm"
                  value={resolvedSettingsCompanyId}
                  onChange={(val) => setActiveCompanyId(val)}
                  aria-label="Pilih Perusahaan Pengaturan"
                  options={allowedCompanies.map((c) => ({
                    value: c.id,
                    label: c.name,
                    badge: c.code,
                  }))}
                />
              </div>
            ) : (
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#EEF2FF] border border-indigo-200 text-xs font-bold text-[#4F46E5] shrink-0">
                <BuildingIcon className="w-4 h-4 shrink-0" />
                <span>
                  {resolvedCompanyObj?.name || settings.companyName} (
                  {resolvedCompanyObj?.code || resolvedSettingsCompanyId})
                </span>
              </span>
            )}
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#475569]">Nama Workspace</label>
              <input
                type="text"
                value={settings.workspaceName}
                onChange={(e) => setSettings({ ...settings, workspaceName: e.target.value })}
                className="w-full text-xs font-semibold px-3 py-2 rounded-md border border-[#CBD5E1] bg-white text-[#0F172A]"
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#475569]">Nama Perusahaan PKP</label>
                <input
                  type="text"
                  value={settings.companyName}
                  onChange={(e) => setSettings({ ...settings, companyName: e.target.value })}
                  className="w-full text-xs font-semibold px-3 py-2 rounded-md border border-[#CBD5E1] bg-white text-[#0F172A]"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#475569]">NPWP Perusahaan</label>
                <input
                  type="text"
                  value={settings.taxId}
                  onChange={(e) => setSettings({ ...settings, taxId: e.target.value })}
                  className="w-full text-xs font-semibold px-3 py-2 rounded-md border border-[#CBD5E1] bg-white text-[#0F172A]"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#475569]">Ambang Batas Auto-Approval (%)</label>
                <input
                  type="number"
                  min="50"
                  max="100"
                  value={settings.autoApproveConfidenceThreshold}
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    setSettings({ ...settings, autoApproveConfidenceThreshold: Number.isNaN(parsed) ? 0 : parsed });
                  }}
                  className="w-full text-xs font-semibold px-3 py-2 rounded-md border border-[#CBD5E1] bg-white text-[#0F172A]"
                />
                <span className="text-[11px] text-[#64748B]">Dokumen dengan skor keyakinan di atas nilai ini langsung disetujui.</span>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#475569]">Tarif Default PPN (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={settings.defaultTaxRatePercent}
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    setSettings({ ...settings, defaultTaxRatePercent: Number.isNaN(parsed) ? -1 : parsed });
                  }}
                  className="w-full text-xs font-semibold px-3 py-2 rounded-md border border-[#CBD5E1] bg-white text-[#0F172A]"
                />
                <span className="text-[11px] text-[#64748B]">Dapat dikonfigurasi adaptif 11% atau 12% sesuai regulasi.</span>
              </div>
            </div>

            <WebhookConfigSection
              key={resolvedSettingsCompanyId}
              initialUrl={settings.webhookUrl}
              onChange={(cfg) =>
                setSettings((prev) => ({
                  ...prev,
                  webhookUrl: cfg.url,
                  webhookConfig: cfg,
                }))
              }
            />
          </div>

          {savedSuccess && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
              <CheckIcon className="w-4 h-4 text-emerald-600" />
              <span>Pengaturan berhasil disimpan ke penyimpanan lokal browser!</span>
            </div>
          )}

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold shadow-md shadow-[#4F46E5]/25 transition-all"
            >
              Simpan Perubahan
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

