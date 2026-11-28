'use client';

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useSyncExternalStore } from 'react';
import { useAppMode } from './ModeContext';
import { CompanyScope, DepartmentScope } from '@/types';
import { CompanyService, INITIAL_COMPANIES, INITIAL_DEPARTMENTS } from '@/lib/modules/companies/company.service';
import { MockDocumentService } from '@/lib/mocks/storage';

const emptySubscribe = () => () => {};
const getClientHydrated = () => true;
const getServerHydrated = () => false;

export type { CompanyScope, DepartmentScope };
export type ScopeRoleTier = 'developer' | 'admin' | 'supervisor';

export const MASTER_COMPANIES: CompanyScope[] = INITIAL_COMPANIES;
export const MASTER_DEPARTMENTS: DepartmentScope[] = INITIAL_DEPARTMENTS;

export interface ScopeContextValue {
  roleTier: ScopeRoleTier;
  canChangeCompany: boolean;
  canChangeDepartment: boolean;
  companies: CompanyScope[];
  allowedCompanies: CompanyScope[];
  allowedDepartments: DepartmentScope[];
  activeCompanyId: string; // 'all' for developer global view, or concrete company.id
  activeDepartmentId: string; // 'all' or department.id within activeCompany
  activeCompany: CompanyScope | null;
  activeDepartment: DepartmentScope | null;
  setActiveCompanyId: (id: string) => void;
  setActiveDepartmentId: (id: string) => void;
  refreshCompanies: () => void;
  resetScope: () => void;
}

const ScopeContext = createContext<ScopeContextValue | undefined>(undefined);

const STORAGE_KEY_COMPANY = 'dokumenai_scope_company';
const STORAGE_KEY_DEPARTMENT = 'dokumenai_scope_department';

export const ScopeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isDemo } = useAppMode();
  const isHydrated = useSyncExternalStore(emptySubscribe, getClientHydrated, getServerHydrated);

  const [clientCompanies, setCompanies] = useState<CompanyScope[]>(() => CompanyService.getCompanies());
  const [clientDepartments, setDepartments] = useState<DepartmentScope[]>(() =>
    CompanyService.getDepartments()
  );

  const companies = isHydrated ? clientCompanies : INITIAL_COMPANIES;
  const departments = isHydrated ? clientDepartments : INITIAL_DEPARTMENTS;

  const refreshCompanies = useCallback(() => {
    setCompanies(CompanyService.getCompanies());
    setDepartments(CompanyService.getDepartments());
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onCompaniesChanged = () => refreshCompanies();
    window.addEventListener('dokumenai:companies-updated', onCompaniesChanged);
    window.addEventListener('dokumenai:auth-updated', onCompaniesChanged);
    return () => {
      window.removeEventListener('dokumenai:companies-updated', onCompaniesChanged);
      window.removeEventListener('dokumenai:auth-updated', onCompaniesChanged);
    };
  }, [refreshCompanies]);

  const effectiveRole = useMemo(() => {
    if (!isHydrated) return undefined;
    if (user?.role) return user.role.toLowerCase();
    if (isDemo) {
      return MockDocumentService.getCurrentUser()?.role?.toLowerCase();
    }
    return undefined;
  }, [isHydrated, user, isDemo]);

  // Role Tier: ONLY 'developer' unlocks cross-company global visibility & company filter!
  // All company-bound roles ('super_admin', 'finance_supervisor', 'document_reviewer', 'auditor', 'enterprise_member')
  // remain strictly isolated to their single assigned company.
  const roleTier: ScopeRoleTier = useMemo(() => {
    if (!effectiveRole) return isDemo ? 'admin' : 'supervisor';
    if (effectiveRole === 'developer') return 'developer';
    if (
      effectiveRole === 'super_admin' ||
      effectiveRole === 'ciso' ||
      effectiveRole.includes('admin') ||
      effectiveRole === 'enterprise_member'
    ) {
      return 'admin';
    }
    return 'supervisor';
  }, [effectiveRole, isDemo]);

  const canChangeCompany = roleTier === 'developer';
  const canChangeDepartment = true;

  // Assigned Company ID resolved strictly for non-developer users
  const assignedCompanyId = useMemo(() => {
    const fallbackId = companies[0]?.id || 'comp-01';
    if (!isHydrated) return fallbackId;
    if (roleTier === 'developer') {
      const userComp = user?.companyId;
      if (userComp === 'all' || (userComp && companies.some((c) => c.id === userComp))) {
        return userComp;
      }
      return 'all';
    }
    const userCompanyId = user?.companyId;
    if (userCompanyId && userCompanyId !== 'all' && companies.some((c) => c.id === userCompanyId)) {
      return userCompanyId;
    }
    if (isDemo) {
      const demoPersona = MockDocumentService.getCurrentUser();
      if (
        demoPersona?.companyId &&
        demoPersona.companyId !== 'all' &&
        companies.some((c) => c.id === demoPersona.companyId)
      ) {
        return demoPersona.companyId;
      }
    }
    return fallbackId;
  }, [user, isDemo, companies, isHydrated, roleTier]);

  // Developer sees ALL companies; every other user sees strictly ONLY their own company
  const allowedCompanies = useMemo(() => {
    if (roleTier === 'developer') return companies;
    const matched = companies.find((c) => c.id === assignedCompanyId);
    return matched ? [matched] : companies.slice(0, 1);
  }, [companies, assignedCompanyId, roleTier]);

  const [developerSelectedCompanyId, setDeveloperSelectedCompanyId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const saved = sessionStorage.getItem(STORAGE_KEY_COMPANY);
      if (saved) return saved;
    }
    return 'all';
  });

  const activeCompanyId = useMemo(() => {
    if (!isHydrated) return INITIAL_COMPANIES[0].id;
    if (roleTier === 'developer') {
      if (
        developerSelectedCompanyId === 'all' ||
        companies.some((c) => c.id === developerSelectedCompanyId)
      ) {
        return developerSelectedCompanyId;
      }
      return 'all';
    }
    return assignedCompanyId;
  }, [isHydrated, roleTier, developerSelectedCompanyId, companies, assignedCompanyId]);

  useEffect(() => {
    if (isHydrated && typeof window !== 'undefined') {
      sessionStorage.setItem(STORAGE_KEY_COMPANY, activeCompanyId);
    }
  }, [activeCompanyId, isHydrated]);

  const allowedDepartments = useMemo(() => {
    if (activeCompanyId === 'all') {
      return departments;
    }
    return departments.filter((d) => d.companyId === activeCompanyId);
  }, [departments, activeCompanyId]);

  const [selectedDepartmentId, setSelectedDepartmentIdState] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const saved = sessionStorage.getItem(STORAGE_KEY_DEPARTMENT);
      if (saved) return saved;
    }
    return 'all';
  });

  const activeDepartmentId = useMemo(() => {
    if (!isHydrated || selectedDepartmentId === 'all') return 'all';
    const belongsToCompany = departments.some(
      (d) => (activeCompanyId === 'all' || d.companyId === activeCompanyId) && d.id === selectedDepartmentId
    );
    return belongsToCompany ? selectedDepartmentId : 'all';
  }, [isHydrated, selectedDepartmentId, departments, activeCompanyId]);

  useEffect(() => {
    if (isHydrated && typeof window !== 'undefined') {
      sessionStorage.setItem(STORAGE_KEY_DEPARTMENT, activeDepartmentId);
    }
  }, [activeDepartmentId, isHydrated]);

  const setActiveCompanyId = useCallback(
    (requestedCompId: string) => {
      if (roleTier !== 'developer') {
        // Strict tenant lock for non-developer users
        return;
      }
      const nextComp =
        requestedCompId === 'all' || companies.some((c) => c.id === requestedCompId)
          ? requestedCompId
          : 'all';
      setDeveloperSelectedCompanyId(nextComp);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(STORAGE_KEY_COMPANY, nextComp);
      }
    },
    [roleTier, companies]
  );

  const setActiveDepartmentId = useCallback(
    (newDeptId: string) => {
      if (newDeptId !== 'all') {
        const belongsToCompany = departments.some(
          (d) => (activeCompanyId === 'all' || d.companyId === activeCompanyId) && d.id === newDeptId
        );
        if (!belongsToCompany) return;
      }
      setSelectedDepartmentIdState(newDeptId);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(STORAGE_KEY_DEPARTMENT, newDeptId);
      }
    },
    [activeCompanyId, departments]
  );

  const resetScope = useCallback(() => {
    if (roleTier === 'developer') {
      setDeveloperSelectedCompanyId('all');
    }
    setSelectedDepartmentIdState('all');
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(STORAGE_KEY_COMPANY, roleTier === 'developer' ? 'all' : assignedCompanyId);
      sessionStorage.setItem(STORAGE_KEY_DEPARTMENT, 'all');
    }
  }, [roleTier, assignedCompanyId]);

  const activeCompany = useMemo(() => {
    if (activeCompanyId === 'all') return null;
    return companies.find((c) => c.id === activeCompanyId) || allowedCompanies[0] || null;
  }, [companies, allowedCompanies, activeCompanyId]);

  const activeDepartment = useMemo(() => {
    if (activeDepartmentId === 'all') return null;
    return (
      departments.find(
        (d) => d.id === activeDepartmentId && (activeCompanyId === 'all' || d.companyId === activeCompanyId)
      ) || null
    );
  }, [departments, activeDepartmentId, activeCompanyId]);

  return (
    <ScopeContext.Provider
      value={{
        roleTier,
        canChangeCompany,
        canChangeDepartment,
        companies,
        allowedCompanies,
        allowedDepartments,
        activeCompanyId,
        activeDepartmentId,
        activeCompany,
        activeDepartment,
        setActiveCompanyId,
        setActiveDepartmentId,
        refreshCompanies,
        resetScope,
      }}
    >
      {children}
    </ScopeContext.Provider>
  );
};

export const useAppScope = (): ScopeContextValue => {
  const context = useContext(ScopeContext);
  if (!context) {
    throw new Error('useAppScope must be used within a ScopeProvider');
  }
  return context;
};
