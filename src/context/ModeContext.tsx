'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useSyncExternalStore } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { MockAuthService, AuthUser } from '@/lib/services/mockAuth';
import { CompanyService } from '@/lib/modules/companies/company.service';

const emptySubscribe = () => () => {};
const getClientHydrated = () => true;
const getServerHydrated = () => false;

export type AppEnvironmentMode = 'demo' | 'production';

interface ModeContextType {
  mode: AppEnvironmentMode;
  isDemo: boolean;
  isProduction: boolean;
  user: AuthUser | null;
  tenantName: string;
  setMode: (mode: AppEnvironmentMode) => void;
  switchToDemo: () => void;
  switchToProduction: () => void;
  refreshUser: () => void;
  logout: () => void;
}

const ModeContext = createContext<ModeContextType | undefined>(undefined);

export const ModeProvider: React.FC<{ children: React.ReactNode; defaultMode?: AppEnvironmentMode }> = ({
  children,
  defaultMode,
}) => {
  const pathname = usePathname();
  const router = useRouter();

  const [modeState, setModeState] = useState<AppEnvironmentMode>(() => {
    if (defaultMode) return defaultMode;
    if (pathname?.startsWith('/demo')) return 'demo';
    if (pathname?.startsWith('/dashboard')) return 'production';
    if (typeof window !== 'undefined') {
      if (window.location.pathname.startsWith('/demo')) return 'demo';
      if (window.location.pathname.startsWith('/dashboard')) return 'production';
      const savedUser = MockAuthService.getCurrentUser();
      if (savedUser && !savedUser.isDemo) return 'production';
    }
    return 'production';
  });

  const mode: AppEnvironmentMode = defaultMode
    ? defaultMode
    : pathname?.startsWith('/demo')
    ? 'demo'
    : pathname?.startsWith('/dashboard')
    ? 'production'
    : modeState;

  const isHydrated = useSyncExternalStore(emptySubscribe, getClientHydrated, getServerHydrated);
  const [clientUser, setUser] = useState<AuthUser | null>(() => {
    if (typeof window !== 'undefined') {
      return MockAuthService.getCurrentUser();
    }
    return null;
  });

  const user = isHydrated ? clientUser : null;

  const refreshUser = useCallback(() => {
    if (typeof window !== 'undefined') {
      setUser(MockAuthService.getCurrentUser());
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onAuthUpdated = () => refreshUser();
    window.addEventListener('dokumenai:auth-updated', onAuthUpdated);
    return () => window.removeEventListener('dokumenai:auth-updated', onAuthUpdated);
  }, [refreshUser]);

  const isDemo = mode === 'demo';
  const isProduction = mode === 'production';

  const resolvedCompanyName =
    user?.role?.toLowerCase() === 'developer' && user?.companyId === 'all'
      ? 'Semua Perusahaan (Global Developer)'
      : user?.companyName ||
        (isHydrated ? CompanyService.getCompanyById(user?.companyId || '')?.name : undefined) ||
        CompanyService.getCompanies()[0]?.name ||
        'PT Nusantara Teknologi Cipta Tbk (HQ Jakarta)';

  const tenantName = isProduction
    ? resolvedCompanyName
    : `${resolvedCompanyName} (Sandbox)`;

  const setMode = (newMode: AppEnvironmentMode) => {
    setModeState(newMode);
    if (newMode === 'demo') {
      router.push('/demo/dashboard');
    } else {
      router.push('/dashboard');
    }
  };

  const switchToDemo = () => setMode('demo');
  const switchToProduction = () => setMode('production');

  const logout = () => {
    MockAuthService.logout();
    setUser(null);
    if (isDemo) {
      router.push('/demo/login');
    } else {
      router.push('/login');
    }
  };

  return (
    <ModeContext.Provider
      value={{
        mode,
        isDemo,
        isProduction,
        user,
        tenantName,
        setMode,
        switchToDemo,
        switchToProduction,
        refreshUser,
        logout,
      }}
    >
      {children}
    </ModeContext.Provider>
  );
};

export const useAppMode = (): ModeContextType => {
  const context = useContext(ModeContext);
  if (!context) {
    throw new Error('useAppMode must be used within a ModeProvider');
  }
  return context;
};
