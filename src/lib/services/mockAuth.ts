import { CompanyService } from '@/lib/modules/companies/company.service';
import { INITIAL_RBAC_USERS } from '@/lib/mocks/rbacUsers';
import { STORAGE_KEYS, safeLocalStorageGet, safeLocalStorageSet } from '@/lib/modules/storage.base';
import { RBACMember, UserRole } from '@/types';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  roleTitle: string;
  department: string;
  companyId: string;
  companyName: string;
  isDemo: boolean;
}

export interface RegisterCompanyOptions {
  companyId?: string;
  newCompany?: {
    name: string;
    code: string;
    taxId: string;
    address?: string;
  };
  department?: string;
  role?: UserRole;
  roleTitle?: string;
}

const AUTH_KEY = 'dokumenai_auth_session';
const REMEMBER_KEY = 'dokumenai_remember_email';
const SCOPE_COMPANY_KEY = 'dokumenai_scope_company';
const SCOPE_DEPARTMENT_KEY = 'dokumenai_scope_department';

function getStoredMembersSnapshot(): RBACMember[] {
  if (typeof window === 'undefined') return INITIAL_RBAC_USERS;
  const raw = localStorage.getItem(STORAGE_KEYS.MEMBERS);
  if (!raw) return INITIAL_RBAC_USERS;
  return safeLocalStorageGet<RBACMember[]>(STORAGE_KEYS.MEMBERS, INITIAL_RBAC_USERS);
}

function syncSessionScope(companyId: string): void {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(SCOPE_COMPANY_KEY, companyId);
  sessionStorage.setItem(SCOPE_DEPARTMENT_KEY, 'all');
  window.dispatchEvent(new Event('dokumenai:auth-updated'));
}

export class MockAuthService {
  private static isClient(): boolean {
    return typeof window !== 'undefined';
  }

  static getCurrentUser(): AuthUser | null {
    if (!this.isClient()) return null;
    const data = sessionStorage.getItem(AUTH_KEY);
    if (!data) return null;
    try {
      const parsed = JSON.parse(data) as Partial<AuthUser>;
      const fallbackCompany = CompanyService.getCompanies()[0];
      const resolvedCompany =
        (parsed.companyId && CompanyService.getCompanyById(parsed.companyId)) || fallbackCompany;

      return {
        id: parsed.id || `usr-${Date.now()}`,
        name: parsed.name || 'Enterprise User',
        email: parsed.email || 'user@nusantara-tech.co.id',
        role: parsed.role || 'enterprise_member',
        roleTitle: parsed.roleTitle || 'Enterprise Member',
        department: parsed.department || 'Finance, AP & Tax',
        companyId: resolvedCompany?.id || 'comp-01',
        companyName: resolvedCompany?.name || 'PT Nusantara Teknologi Cipta Tbk (HQ Jakarta)',
        isDemo: Boolean(parsed.isDemo),
      };
    } catch {
      return null;
    }
  }

  static getActiveSessionCompanyId(): string {
    const current = this.getCurrentUser();
    if (current?.companyId) return current.companyId;
    if (this.isClient()) {
      const savedScope = sessionStorage.getItem(SCOPE_COMPANY_KEY);
      if (savedScope && savedScope !== 'all' && CompanyService.getCompanyById(savedScope)) {
        return savedScope;
      }
    }
    return CompanyService.getCompanies()[0]?.id || 'comp-01';
  }

  static authenticateAccount(
    email: string,
    options?: { name?: string; companyId?: string }
  ): { success: boolean; user?: AuthUser; error?: string } {
    const normalizedEmail = email.trim().toLowerCase();
    const members = getStoredMembersSnapshot();
    const matchedMember = members.find((m) => m.email.toLowerCase() === normalizedEmail);

    if (matchedMember) {
      if (matchedMember.status === 'Nonaktif') {
        return {
          success: false,
          error: 'Akun anggota ini berstatus Nonaktif di perusahaan terkait. Hubungi admin perusahaan Anda.',
        };
      }

      const memberCompanyId = matchedMember.companyId || 'comp-01';
      if (options?.companyId && options.companyId !== memberCompanyId) {
        const targetComp = CompanyService.getCompanyById(options.companyId);
        return {
          success: false,
          error: `Akses ditolak: Akun ${normalizedEmail} tidak terdaftar pada ${
            targetComp?.name || options.companyId
          } (isolasi antar-perusahaan aktif).`,
        };
      }

      const company = CompanyService.getCompanyById(memberCompanyId) || CompanyService.getCompanies()[0];
      const user: AuthUser = {
        id: matchedMember.id,
        name: matchedMember.name,
        email: matchedMember.email,
        role: matchedMember.role,
        roleTitle: matchedMember.roleTitle,
        department: matchedMember.department,
        companyId: company.id,
        companyName: company.name,
        isDemo: false,
      };

      if (this.isClient()) {
        sessionStorage.setItem(AUTH_KEY, JSON.stringify(user));
        syncSessionScope(company.id);
      }
      return { success: true, user };
    }

    // New or generic corporate test email bound strictly to selected company
    const targetCompany =
      (options?.companyId && CompanyService.getCompanyById(options.companyId)) ||
      CompanyService.getCompanies()[0];

    const depts = CompanyService.getDepartments(targetCompany.id);
    const defaultDept = depts[0]?.name || 'Finance, AP & Tax';

    const user: AuthUser = {
      id: `usr-${Date.now()}`,
      name: options?.name || email.split('@')[0].replace(/[^a-zA-Z0-9]/g, ' '),
      email: normalizedEmail,
      role: 'enterprise_member',
      roleTitle: 'Enterprise Member',
      department: defaultDept,
      companyId: targetCompany.id,
      companyName: targetCompany.name,
      isDemo: false,
    };

    if (this.isClient()) {
      sessionStorage.setItem(AUTH_KEY, JSON.stringify(user));
      syncSessionScope(targetCompany.id);
    }
    return { success: true, user };
  }

  static loginAccount(email: string, name?: string, companyId?: string): AuthUser {
    const res = this.authenticateAccount(email, { name, companyId });
    if (!res.success || !res.user) {
      throw new Error(res.error || 'Autentikasi gagal.');
    }
    return res.user;
  }

  static registerAccount(
    name: string,
    email: string,
    options?: RegisterCompanyOptions
  ): { success: boolean; user?: AuthUser; error?: string } {
    const normalizedEmail = email.trim().toLowerCase();
    const members = getStoredMembersSnapshot();
    const existingByEmail = members.find((m) => m.email.toLowerCase() === normalizedEmail);

    let targetCompany = options?.companyId
      ? CompanyService.getCompanyById(options.companyId)
      : CompanyService.getCompanies()[0];

    if (options?.newCompany) {
      const created = CompanyService.createCompany(options.newCompany);
      if (!created.success || !created.company) {
        return { success: false, error: created.error || 'Gagal mendaftarkan perusahaan baru.' };
      }
      targetCompany = created.company;
    }

    if (!targetCompany) {
      return { success: false, error: 'Perusahaan tujuan wajib dipilih atau didaftarkan.' };
    }

    if (existingByEmail && (existingByEmail.companyId || 'comp-01') !== targetCompany.id) {
      return {
        success: false,
        error: `Email ${normalizedEmail} sudah terdaftar di perusahaan lain. Gunakan email lain untuk menjaga isolasi tenant.`,
      };
    }

    const companyDepts = CompanyService.getDepartments(targetCompany.id);
    const resolvedDept = options?.department?.trim() || companyDepts[0]?.name || 'Finance, AP & Tax';
    const isWorkspaceCreator = Boolean(options?.newCompany);
    const assignedRole = options?.role || (isWorkspaceCreator ? 'super_admin' : 'enterprise_member');
    const assignedRoleTitle =
      options?.roleTitle || (isWorkspaceCreator ? 'Company Admin & Owner' : 'Enterprise Member');

    const newUserId = existingByEmail?.id || `usr-${Date.now().toString(36)}`;
    if (!existingByEmail && this.isClient()) {
      const newMember: RBACMember = {
        id: newUserId,
        name: name.trim(),
        email: normalizedEmail,
        role: assignedRole,
        roleTitle: assignedRoleTitle,
        department: resolvedDept,
        companyId: targetCompany.id,
        permissions: isWorkspaceCreator
          ? ['all', 'admin', 'manage_users', 'system_config', 'approve_documents', 'export_reports']
          : ['view_dashboard', 'upload_documents', 'verify_documents', 'save_draft'],
        status: 'Aktif',
        createdAt: new Date().toISOString().split('T')[0],
      };
      safeLocalStorageSet(STORAGE_KEYS.MEMBERS, [newMember, ...members]);
    }

    const user: AuthUser = {
      id: newUserId,
      name: name.trim(),
      email: normalizedEmail,
      role: assignedRole,
      roleTitle: assignedRoleTitle,
      department: resolvedDept,
      companyId: targetCompany.id,
      companyName: targetCompany.name,
      isDemo: false,
    };

    if (this.isClient()) {
      sessionStorage.setItem(AUTH_KEY, JSON.stringify(user));
      syncSessionScope(targetCompany.id);
    }

    return { success: true, user };
  }

  static loginDemo(persona: {
    name: string;
    role: string;
    roleTitle: string;
    department?: string;
    email?: string;
    companyId?: string;
  }): AuthUser {
    const company =
      (persona.companyId && CompanyService.getCompanyById(persona.companyId)) ||
      CompanyService.getCompanies()[0];
    const companyDepts = CompanyService.getDepartments(company.id);
    const matchingDept = companyDepts.find(
      (d) => d.name.toLowerCase() === (persona.department || '').toLowerCase()
    );
    const resolvedDept = matchingDept?.name || persona.department || companyDepts[0]?.name || 'Finance, AP & Tax';

    const user: AuthUser = {
      id: `demo-${persona.role}-${company.id}`,
      name: persona.name,
      email: persona.email || `${persona.role.toLowerCase()}@${company.code.toLowerCase()}.co.id`,
      role: persona.role,
      roleTitle: persona.roleTitle,
      department: resolvedDept,
      companyId: company.id,
      companyName: company.name,
      isDemo: true,
    };

    if (this.isClient()) {
      sessionStorage.setItem(AUTH_KEY, JSON.stringify(user));
      syncSessionScope(company.id);
    }
    return user;
  }

  static switchDemoCompany(companyId: string): { success: boolean; user?: AuthUser; error?: string } {
    if (!this.isClient()) return { success: false, error: 'Client environment required.' };
    const company = CompanyService.getCompanyById(companyId);
    if (!company) {
      return { success: false, error: 'Perusahaan simulasi tidak ditemukan.' };
    }

    const current = this.getCurrentUser();
    const baseRole = current?.role || 'finance_supervisor';
    const baseName = current?.name || 'Dewi Lestari, S.E., Ak., CA';
    const baseRoleTitle = current?.roleTitle || 'Finance & Tax Operations Supervisor';
    const depts = CompanyService.getDepartments(company.id);
    const nextDept = depts[0]?.name || 'Finance, AP & Tax';

    const nextUser: AuthUser = {
      id: `demo-${baseRole}-${company.id}`,
      name: baseName,
      email: current?.email || `demo@${company.code.toLowerCase()}.co.id`,
      role: baseRole,
      roleTitle: baseRoleTitle,
      department: nextDept,
      companyId: company.id,
      companyName: company.name,
      isDemo: true,
    };

    sessionStorage.setItem(AUTH_KEY, JSON.stringify(nextUser));

    const storedPersona = safeLocalStorageGet<Record<string, unknown>>(STORAGE_KEYS.CURRENT_USER, {});
    safeLocalStorageSet(STORAGE_KEYS.CURRENT_USER, {
      ...storedPersona,
      companyId: company.id,
      department: nextDept,
    });

    syncSessionScope(company.id);
    return { success: true, user: nextUser };
  }

  static logout(): void {
    if (this.isClient()) {
      sessionStorage.removeItem(AUTH_KEY);
      sessionStorage.removeItem(SCOPE_COMPANY_KEY);
      sessionStorage.removeItem(SCOPE_DEPARTMENT_KEY);
      window.dispatchEvent(new Event('dokumenai:auth-updated'));
    }
  }

  static setRememberEmail(email: string): void {
    if (this.isClient()) {
      localStorage.setItem(REMEMBER_KEY, email);
    }
  }

  static getRememberEmail(): string {
    if (!this.isClient()) return '';
    return localStorage.getItem(REMEMBER_KEY) || '';
  }

  static clearRememberEmail(): void {
    if (this.isClient()) {
      localStorage.removeItem(REMEMBER_KEY);
    }
  }
}
