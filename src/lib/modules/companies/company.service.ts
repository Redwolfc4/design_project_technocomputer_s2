import { CompanyScope, DepartmentScope } from '@/types';
import {
  STORAGE_KEYS,
  safeLocalStorageGet,
  safeLocalStorageSet,
  isClientEnvironment,
} from '../storage.base';

export const INITIAL_COMPANIES: CompanyScope[] = [
  {
    id: 'comp-01',
    name: 'PT Nusantara Teknologi Cipta Tbk (HQ Jakarta)',
    code: 'NTC-HQ',
    taxId: '01.345.678.9-012.000',
    address: 'Menara Astra Lt. 28, Jl. Jend. Sudirman, Jakarta',
    createdAt: '2025-01-01',
  },
  {
    id: 'comp-02',
    name: 'PT Nusantara Logistik Semesta (Surabaya Branch)',
    code: 'NLS-SUB',
    taxId: '02.987.654.3-054.000',
    address: 'Jl. Perak Timur No. 112, Tanjung Perak, Surabaya',
    createdAt: '2025-02-01',
  },
];

export const INITIAL_DEPARTMENTS: DepartmentScope[] = [
  // Departments under PT Nusantara Teknologi Cipta Tbk (comp-01)
  { id: 'dept-01', companyId: 'comp-01', name: 'Finance, AP & Tax', code: 'FIN' },
  { id: 'dept-02', companyId: 'comp-01', name: 'Enterprise IT & Security', code: 'IT' },
  { id: 'dept-03', companyId: 'comp-01', name: 'Accounts Payable Operation', code: 'AP' },
  { id: 'dept-04', companyId: 'comp-01', name: 'Risk Management & Audit', code: 'AUD' },
  { id: 'dept-05', companyId: 'comp-01', name: 'Procurement & Vendor Management', code: 'PROC' },
  { id: 'dept-06', companyId: 'comp-01', name: 'Legal & Corporate Governance', code: 'LEG' },

  // Departments under PT Nusantara Logistik Semesta (comp-02)
  { id: 'dept-07', companyId: 'comp-02', name: 'Operations & Fleet Logistics', code: 'OPS' },
  { id: 'dept-08', companyId: 'comp-02', name: 'Warehouse & Inventory Control', code: 'WH' },
  { id: 'dept-09', companyId: 'comp-02', name: 'Finance & Invoicing', code: 'FIN-LOG' },
  { id: 'dept-10', companyId: 'comp-02', name: 'Vendor Dispatch Management', code: 'DISP' },
];

const DEFAULT_NEW_COMPANY_DEPARTMENTS: { name: string; code: string }[] = [
  { name: 'Finance, AP & Tax', code: 'FIN' },
  { name: 'Operations & Logistics', code: 'OPS' },
  { name: 'Procurement & Vendor Management', code: 'PROC' },
  { name: 'IT, Risk & Compliance', code: 'IT' },
];

export interface CreateCompanyInput {
  name: string;
  code: string;
  taxId: string;
  address?: string;
  departments?: { name: string; code: string }[];
}

export class CompanyService {
  static getCompanies(): CompanyScope[] {
    if (!isClientEnvironment()) return INITIAL_COMPANIES;
    const raw = localStorage.getItem(STORAGE_KEYS.COMPANIES);
    if (raw === null) {
      safeLocalStorageSet(STORAGE_KEYS.COMPANIES, INITIAL_COMPANIES);
      return INITIAL_COMPANIES;
    }
    const parsed = safeLocalStorageGet<CompanyScope[]>(STORAGE_KEYS.COMPANIES, INITIAL_COMPANIES);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      safeLocalStorageSet(STORAGE_KEYS.COMPANIES, INITIAL_COMPANIES);
      return INITIAL_COMPANIES;
    }
    return parsed;
  }

  static getCompanyById(id: string): CompanyScope | undefined {
    if (!id || id === 'all') return undefined;
    return this.getCompanies().find((c) => c.id === id);
  }

  static getDepartments(companyId?: string): DepartmentScope[] {
    let allDepts: DepartmentScope[];
    if (!isClientEnvironment()) {
      allDepts = INITIAL_DEPARTMENTS;
    } else {
      const raw = localStorage.getItem(STORAGE_KEYS.DEPARTMENTS);
      if (raw === null) {
        safeLocalStorageSet(STORAGE_KEYS.DEPARTMENTS, INITIAL_DEPARTMENTS);
        allDepts = INITIAL_DEPARTMENTS;
      } else {
        const parsed = safeLocalStorageGet<DepartmentScope[]>(STORAGE_KEYS.DEPARTMENTS, INITIAL_DEPARTMENTS);
        allDepts = Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_DEPARTMENTS;
      }
    }

    if (!companyId || companyId === 'all') {
      return allDepts;
    }
    return allDepts.filter((d) => d.companyId === companyId);
  }

  static getDepartmentById(id: string): DepartmentScope | undefined {
    if (!id || id === 'all') return undefined;
    return this.getDepartments().find((d) => d.id === id);
  }

  static createCompany(
    data: CreateCompanyInput
  ): { success: boolean; company?: CompanyScope; departments?: DepartmentScope[]; error?: string } {
    const trimmedName = data.name.trim();
    const normalizedCode = data.code.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
    const trimmedTaxId = data.taxId.trim();
    const trimmedAddress = (data.address || '').trim();

    if (!trimmedName || trimmedName.length < 3) {
      return { success: false, error: 'Nama perusahaan minimal 3 karakter.' };
    }
    if (!normalizedCode || normalizedCode.length < 2) {
      return { success: false, error: 'Kode perusahaan minimal 2 karakter (huruf/angka).' };
    }
    if (!trimmedTaxId || trimmedTaxId.length < 10) {
      return { success: false, error: 'NPWP perusahaan wajib diisi lengkap (minimal 10 karakter).' };
    }

    const existingCompanies = this.getCompanies();
    if (existingCompanies.some((c) => c.name.toLowerCase() === trimmedName.toLowerCase())) {
      return { success: false, error: `Perusahaan "${trimmedName}" sudah terdaftar di sistem.` };
    }
    if (existingCompanies.some((c) => c.code.toLowerCase() === normalizedCode.toLowerCase())) {
      return { success: false, error: `Kode perusahaan "${normalizedCode}" sudah digunakan.` };
    }

    const uniqueSuffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
    const newCompany: CompanyScope = {
      id: `comp-${uniqueSuffix}`,
      name: trimmedName,
      code: normalizedCode,
      taxId: trimmedTaxId,
      address: trimmedAddress || 'Indonesia Enterprise Workspace',
      createdAt: new Date().toISOString().split('T')[0],
    };

    const updatedCompanies = [...existingCompanies, newCompany];
    safeLocalStorageSet(STORAGE_KEYS.COMPANIES, updatedCompanies);

    const existingDepts = this.getDepartments();
    const deptTemplates =
      data.departments && data.departments.length > 0
        ? data.departments
        : DEFAULT_NEW_COMPANY_DEPARTMENTS;

    const newDepts: DepartmentScope[] = deptTemplates.map((tpl, idx) => ({
      id: `dept-${uniqueSuffix}-${idx + 1}`,
      companyId: newCompany.id,
      name: tpl.name.trim(),
      code: tpl.code.trim().toUpperCase() || `DEPT-${idx + 1}`,
    }));

    safeLocalStorageSet(STORAGE_KEYS.DEPARTMENTS, [...existingDepts, ...newDepts]);
    if (isClientEnvironment()) {
      window.dispatchEvent(new Event('dokumenai:companies-updated'));
    }

    return { success: true, company: newCompany, departments: newDepts };
  }

  static updateCompany(
    id: string,
    updates: Partial<Omit<CompanyScope, 'id'>>
  ): { success: boolean; company?: CompanyScope; error?: string } {
    const companies = this.getCompanies();
    const index = companies.findIndex((c) => c.id === id);
    if (index === -1) {
      return { success: false, error: 'Perusahaan tidak ditemukan.' };
    }

    const nextName = updates.name !== undefined ? updates.name.trim() : companies[index].name;
    const nextCode =
      updates.code !== undefined
        ? updates.code.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '')
        : companies[index].code;
    const nextTaxId = updates.taxId !== undefined ? updates.taxId.trim() : companies[index].taxId;

    if (!nextName || nextName.length < 3) {
      return { success: false, error: 'Nama perusahaan minimal 3 karakter.' };
    }
    if (!nextCode || nextCode.length < 2) {
      return { success: false, error: 'Kode perusahaan minimal 2 karakter.' };
    }
    if (!nextTaxId || nextTaxId.length < 10) {
      return { success: false, error: 'NPWP perusahaan minimal 10 karakter.' };
    }
    if (companies.some((c) => c.id !== id && c.name.toLowerCase() === nextName.toLowerCase())) {
      return { success: false, error: `Perusahaan "${nextName}" sudah terdaftar.` };
    }
    if (companies.some((c) => c.id !== id && c.code.toLowerCase() === nextCode.toLowerCase())) {
      return { success: false, error: `Kode perusahaan "${nextCode}" sudah digunakan.` };
    }

    const updated: CompanyScope = {
      ...companies[index],
      ...updates,
      id: companies[index].id,
      name: nextName,
      code: nextCode,
      taxId: nextTaxId,
      address:
        updates.address !== undefined ? updates.address.trim() : companies[index].address,
    };
    const nextList = [...companies];
    nextList[index] = updated;
    safeLocalStorageSet(STORAGE_KEYS.COMPANIES, nextList);
    if (isClientEnvironment()) {
      window.dispatchEvent(new Event('dokumenai:companies-updated'));
    }
    return { success: true, company: updated };
  }

  static deleteCompany(
    id: string
  ): { success: boolean; deletedCompany?: CompanyScope; error?: string } {
    const companies = this.getCompanies();
    if (companies.length <= 1) {
      return {
        success: false,
        error: 'Minimal harus terdapat 1 perusahaan aktif di sistem.',
      };
    }

    const target = companies.find((c) => c.id === id);
    if (!target) {
      return { success: false, error: 'Perusahaan tidak ditemukan.' };
    }

    const remainingCompanies = companies.filter((c) => c.id !== id);
    safeLocalStorageSet(STORAGE_KEYS.COMPANIES, remainingCompanies);

    const remainingDepts = this.getDepartments().filter((d) => d.companyId !== id);
    safeLocalStorageSet(STORAGE_KEYS.DEPARTMENTS, remainingDepts);

    if (isClientEnvironment()) {
      // Cascade clean tenant-scoped data so no orphan cross-tenant records remain
      const filterOutCompany = (key: string) => {
        const list = safeLocalStorageGet<{ companyId?: string }[]>(key, []);
        if (Array.isArray(list)) {
          safeLocalStorageSet(
            key,
            list.filter((item) => item.companyId !== id)
          );
        }
      };
      filterOutCompany(STORAGE_KEYS.MEMBERS);
      filterOutCompany(STORAGE_KEYS.DOCUMENTS);
      filterOutCompany(STORAGE_KEYS.BATCHES);
      filterOutCompany(STORAGE_KEYS.INTEGRATIONS);
      filterOutCompany(STORAGE_KEYS.AUDIT);

      const settingsMap = safeLocalStorageGet<Record<string, unknown>>(STORAGE_KEYS.SETTINGS, {});
      if (settingsMap && typeof settingsMap === 'object' && id in settingsMap) {
        const nextSettings = { ...settingsMap };
        delete nextSettings[id];
        safeLocalStorageSet(STORAGE_KEYS.SETTINGS, nextSettings);
      }

      window.dispatchEvent(new Event('dokumenai:companies-updated'));
    }

    return { success: true, deletedCompany: target };
  }

  static addDepartment(
    companyId: string,
    name: string,
    code?: string
  ): { success: boolean; department?: DepartmentScope; error?: string } {
    if (!companyId || companyId === 'all') {
      return { success: false, error: 'Company scope wajib valid untuk menambah departemen.' };
    }
    const company = this.getCompanyById(companyId);
    if (!company) {
      return { success: false, error: 'Perusahaan tidak ditemukan.' };
    }

    const trimmedName = name.trim();
    if (!trimmedName || trimmedName.length < 2) {
      return { success: false, error: 'Nama departemen minimal 2 karakter.' };
    }

    const allDepts = this.getDepartments();
    const inCompany = allDepts.filter((d) => d.companyId === companyId);
    if (inCompany.some((d) => d.name.toLowerCase() === trimmedName.toLowerCase())) {
      return { success: false, error: `Departemen "${trimmedName}" sudah ada di ${company.name}.` };
    }

    const cleanCode =
      (code || trimmedName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6)).toUpperCase() || 'DEPT';
    const newDept: DepartmentScope = {
      id: `dept-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      companyId,
      name: trimmedName,
      code: cleanCode,
    };

    safeLocalStorageSet(STORAGE_KEYS.DEPARTMENTS, [...allDepts, newDept]);
    return { success: true, department: newDept };
  }

  static resetCompanies(): void {
    if (!isClientEnvironment()) return;
    safeLocalStorageSet(STORAGE_KEYS.COMPANIES, INITIAL_COMPANIES);
    safeLocalStorageSet(STORAGE_KEYS.DEPARTMENTS, INITIAL_DEPARTMENTS);
  }
}

