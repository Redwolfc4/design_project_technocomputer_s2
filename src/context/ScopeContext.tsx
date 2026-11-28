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
  activeCompanyId: string; // Strictly resolved company.id (never leaks cross-tenant 'all')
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

  // Strict single-company tenant isolation:
  // Even super_admin / CISO / supervisor is strictly bound to their assigned companyId.
  const roleTier: ScopeRoleTier = useMemo(() => {
    if (!user) return isDemo ? 'admin' : 'supervisor';
    const r = user.role.toLowerCase();
    if (r === 'super_admin' || r === 'ciso' || r.includes('admin') || r === 'enterprise_member') {
      return 'admin';
    }
    return 'supervisor';
  }, [user, isDemo]);

  // Assigned Company ID resolved ONLY from authenticated user / demo persona (fallback to first seeded company)
  const assignedCompanyId = useMemo(() => {
    const fallbackId = companies[0]?.id || 'comp-01';
    if (!isHydrated) return fallbackId;
    const userCompanyId = user?.companyId;
    if (userCompanyId && companies.some((c) => c.id === userCompanyId)) {
      return userCompanyId;
    }
    if (isDemo) {
      const demoPersona = MockDocumentService.getCurrentUser();
      if (demoPersona?.companyId && companies.some((c) => c.id === demoPersona.companyId)) {
        return demoPersona.companyId;
      }
    }
    return fallbackId;
  }, [user, isDemo, companies, isHydrated]);

  // Cross-company viewing is disabled to prevent tenant data leaks
  const canChangeCompany = false;
  // Within the user's OWN company, users can inspect/filter departments belonging strictly to that company
  const canChangeDepartment = true;

  const allowedCompanies = useMemo(() => {
    const matched = companies.find((c) => c.id === assignedCompanyId);
    return matched ? [matched] : companies.slice(0, 1);
  }, [companies, assignedCompanyId]);

  const activeCompanyId = assignedCompanyId;

  // Enforce strict lock to assignedCompanyId in sessionStorage whenever session/user changes
  useEffect(() => {
    if (isHydrated && typeof window !== 'undefined') {
      sessionStorage.setItem(STORAGE_KEY_COMPANY, assignedCompanyId);
    }
  }, [assignedCompanyId, isHydrated]);

  const allowedDepartments = useMemo(() => {
    return departments.filter((d) => d.companyId === activeCompanyId);
  }, [departments, activeCompanyId]);

  const [selectedDepartmentId, setSelectedDepartmentIdState] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const saved = sessionStorage.getItem(STORAGE_KEY_DEPARTMENT);
      if (saved) return saved;
    }
    return 'all';
  });

  // Always resolve department safely within the active company
  const activeDepartmentId = useMemo(() => {
    if (!isHydrated || selectedDepartmentId === 'all') return 'all';
    const belongsToCompany = departments.some(
      (d) => d.companyId === activeCompanyId && d.id === selectedDepartmentId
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
      // Security enforcement: ignore unauthorized company switches or 'all' requests
      if (requestedCompId !== assignedCompanyId) {
        return;
      }
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(STORAGE_KEY_COMPANY, assignedCompanyId);
      }
    },
    [assignedCompanyId]
  );

  const setActiveDepartmentId = useCallback(
    (newDeptId: string) => {
      if (newDeptId !== 'all') {
        const belongsToCompany = departments.some(
          (d) => d.companyId === activeCompanyId && d.id === newDeptId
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
    setSelectedDepartmentIdState('all');
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(STORAGE_KEY_COMPANY, assignedCompanyId);
      sessionStorage.setItem(STORAGE_KEY_DEPARTMENT, 'all');
    }
  }, [assignedCompanyId]);

  const activeCompany = useMemo(() => {
    return companies.find((c) => c.id === activeCompanyId) || allowedCompanies[0] || null;
  }, [companies, allowedCompanies, activeCompanyId]);

  const activeDepartment = useMemo(() => {
    if (activeDepartmentId === 'all') return null;
    return (
      departments.find((d) => d.id === activeDepartmentId && d.companyId === activeCompanyId) || null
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
