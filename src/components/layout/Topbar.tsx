'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  SearchIcon,
  RefreshCwIcon,
  MenuIcon,
  XIcon,
  LoaderIcon,
  FileTextIcon,
  ArrowRightIcon,
} from '@/components/ui/icons';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { MockDocumentService } from '@/lib/mocks/storage';
import { DocumentService } from '@/lib/modules/documents/document.service';
import { getStatusBadgeInfo } from '@/lib/utils/formatters';
import { useSidebar } from '@/context/SidebarContext';
import { useAppMode } from '@/context/ModeContext';
import { useAppScope } from '@/context/ScopeContext';
import { useAppRoutes } from '@/context/RouteContext';
import { useToast } from '@/context/ToastContext';
import { useDebouncedInput, DEFAULT_SEARCH_DEBOUNCE_MS } from '@/hooks/useDebounce';

interface TopbarProps {
  title?: string;
  subtitle?: string;
  searchValue?: string;
  onSearch?: (query: string) => void;
  searchDebounceMs?: number;
}

export function Topbar({
  searchValue,
  onSearch,
  searchDebounceMs = DEFAULT_SEARCH_DEBOUNCE_MS,
}: TopbarProps) {
  const router = useRouter();
  const [committedGlobalQuery, setCommittedGlobalQuery] = useState('');
  const [isQuickMenuOpen, setIsQuickMenuOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);
  const quickSearchRef = useRef<HTMLDivElement>(null);

  const { toggleSidebar } = useSidebar();
  const { isDemo, isProduction, tenantName } = useAppMode();
  const { activeCompanyId } = useAppScope();
  const { getRoute } = useAppRoutes();
  const toast = useToast();

  const handleDebouncedEmit = useCallback(
    (nextQuery: string) => {
      if (onSearch) {
        onSearch(nextQuery);
      } else {
        setCommittedGlobalQuery(nextQuery);
        setIsQuickMenuOpen(Boolean(nextQuery.trim()));
      }
    },
    [onSearch]
  );

  const resolvedExternalValue = searchValue !== undefined ? searchValue : committedGlobalQuery;

  const {
    localValue,
    isDebouncing,
    handleInputChange,
    handleClearImmediate,
    flushImmediate,
  } = useDebouncedInput({
    value: resolvedExternalValue,
    onChange: handleDebouncedEmit,
    delayMs: searchDebounceMs,
  });

  useEffect(() => {
    if (!isQuickMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (quickSearchRef.current && !quickSearchRef.current.contains(e.target as Node)) {
        setIsQuickMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isQuickMenuOpen]);

  const quickSearchResults = useMemo(() => {
    if (onSearch || !committedGlobalQuery.trim()) return [];
    const q = committedGlobalQuery.trim().toLowerCase();
    return DocumentService.getDocuments(activeCompanyId)
      .filter(
        (d) =>
          d.fileNumber.toLowerCase().includes(q) ||
          d.vendorName.toLowerCase().includes(q) ||
          d.title.toLowerCase().includes(q) ||
          (d.vendorTaxId && d.vendorTaxId.toLowerCase().includes(q))
      )
      .slice(0, 5);
  }, [onSearch, committedGlobalQuery, activeCompanyId]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsQuickMenuOpen(false);
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      flushImmediate();
      if (!onSearch && localValue.trim()) {
        setIsQuickMenuOpen(false);
        router.push(getRoute(`/documents?q=${encodeURIComponent(localValue.trim())}`));
      }
    }
  };

  const handleConfirmResetData = () => {
    setIsResetting(true);
    MockDocumentService.resetDemoData();
    toast.success('Seluruh data sandbox berhasil direset ke fixtures awal!', {
      title: 'Reset Data Demo',
      badge: 'Demo Sandbox',
    });
    setTimeout(() => {
      setIsResetting(false);
      setIsResetDialogOpen(false);
      window.location.reload();
    }, 450);
  };

  return (
    <>
      <header className="h-16 border-b border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] sticky top-0 z-20 w-full">
        <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 h-full flex items-center justify-between gap-3">
          {/* Left: Mobile Hamburger Toggle */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={toggleSidebar}
              className="p-2 -ml-1 rounded-lg text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden shrink-0 cursor-pointer"
              aria-label="Buka navigasi sidebar"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Debounced Global / Page Search Bar */}
            <div ref={quickSearchRef} className="relative w-44 sm:w-64 md:w-80">
              <SearchIcon className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Cari faktur, vendor..."
                value={localValue}
                onChange={(e) => handleInputChange(e.target.value)}
                onFocus={() => {
                  if (!onSearch && committedGlobalQuery.trim()) setIsQuickMenuOpen(true);
                }}
                onKeyDown={handleKeyDown}
                aria-label="Pencarian cepat faktur atau vendor"
                data-debouncing={isDebouncing ? 'true' : 'false'}
                className="w-full text-xs pl-9 pr-14 py-1.5 rounded-md border border-[#E2E8F0] dark:border-[#374151] bg-[#F8FAFC] dark:bg-[#1F2937] text-[#0F172A] dark:text-gray-100 placeholder-[#94A3B8] focus:outline-none focus:ring-1 focus:ring-[#4F46E5] focus:bg-white transition-all"
              />
              {(isDebouncing || localValue) && (
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  {isDebouncing && localValue.trim().length > 0 && (
                    <LoaderIcon className="w-3.5 h-3.5 text-[#4F46E5] animate-spin" />
                  )}
                  {localValue && (
                    <button
                      type="button"
                      onClick={() => {
                        handleClearImmediate();
                        setIsQuickMenuOpen(false);
                      }}
                      className="text-[#94A3B8] hover:text-[#0F172A] p-0.5 transition-colors cursor-pointer"
                      aria-label="Hapus pencarian header"
                      title="Hapus pencarian"
                    >
                      <XIcon className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              {/* Global Quick-Jump Results Popover (on pages where onSearch is not handled inline) */}
              {!onSearch && isQuickMenuOpen && committedGlobalQuery.trim() && (
                <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white border border-[#CBD5E1] rounded-xl shadow-xl z-40 overflow-hidden">
                  <div className="px-3 py-2 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                      Hasil Pencarian Cepat
                    </span>
                    <span className="text-[10px] text-[#64748B]">
                      {quickSearchResults.length} ditemukan
                    </span>
                  </div>

                  {quickSearchResults.length === 0 ? (
                    <div className="px-4 py-5 text-center text-xs text-[#64748B]">
                      Tidak ada dokumen cocok untuk &ldquo;{committedGlobalQuery.trim()}&rdquo;.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#F1F5F9] max-h-64 overflow-y-auto">
                      {quickSearchResults.map((doc) => {
                        const badge = getStatusBadgeInfo(doc.status);
                        return (
                          <Link
                            key={doc.id}
                            href={getRoute(`/verification?docId=${doc.id}`)}
                            onClick={() => setIsQuickMenuOpen(false)}
                            className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[#F8FAFC] transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-7 h-7 rounded-lg bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
                                <FileTextIcon className="w-3.5 h-3.5" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-[#0F172A] truncate">
                                  {doc.fileNumber}
                                </div>
                                <div className="text-[11px] text-[#64748B] truncate">
                                  {doc.vendorName}
                                </div>
                              </div>
                            </div>
                            <span
                              className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${badge.bg}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                              {badge.label}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  )}

                  <Link
                    href={getRoute(`/documents?q=${encodeURIComponent(committedGlobalQuery.trim())}`)}
                    onClick={() => setIsQuickMenuOpen(false)}
                    className="px-3.5 py-2 bg-[#FAFAFF] border-t border-[#E2E8F0] flex items-center justify-between text-xs font-bold text-[#4F46E5] hover:bg-[#EEF2FF] transition-colors"
                  >
                    <span className="truncate">
                      Buka di Repositori Dokumen (&ldquo;{committedGlobalQuery.trim()}&rdquo;)
                    </span>
                    <ArrowRightIcon className="w-3.5 h-3.5 shrink-0" />
                  </Link>
                </div>
              )}
            </div>

            {/* Conditional Reset Button (Only in Demo Mode) */}
            {isDemo && (
              <button
                type="button"
                onClick={() => setIsResetDialogOpen(true)}
                disabled={isResetting}
                title="Reset Data Simulasi"
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md border border-neutral-300 bg-white hover:bg-neutral-100 hover:border-black text-xs font-semibold text-black transition-colors shrink-0 cursor-pointer"
              >
                <RefreshCwIcon className={`w-3.5 h-3.5 text-black ${isResetting ? 'animate-spin' : ''}`} />
                <span className="hidden md:inline">Reset Demo Data</span>
              </button>
            )}

            {/* In Production: Show Tenant & Connectivity Badge */}
            {isProduction && (
              <div className="hidden md:flex items-center gap-2 pl-2 border-l border-slate-200">
                <span className="text-[11px] font-semibold text-slate-600 truncate max-w-[200px]">
                  {tenantName}
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                  API 200 OK
                </span>
              </div>
            )}
          </div>
        </div>
      </header>

      <ConfirmDialog
        isOpen={isResetDialogOpen}
        onClose={() => !isResetting && setIsResetDialogOpen(false)}
        onConfirm={handleConfirmResetData}
        title="Reset Seluruh Data Demo?"
        description="Semua perubahan simulasi (dokumen yang diunggah, draf batch, konektor, serta log audit sandbox) akan dikembalikan ke fixtures awal."
        confirmLabel="Ya, Reset Demo"
        cancelLabel="Batal"
        variant="warning"
        isLoading={isResetting}
      />
    </>
  );
}
