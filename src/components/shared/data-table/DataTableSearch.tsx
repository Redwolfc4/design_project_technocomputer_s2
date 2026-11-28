'use client';

import React from 'react';
import { LoaderIcon, SearchIcon, XIcon } from '@/components/ui/icons';
import { useDebouncedInput, DEFAULT_SEARCH_DEBOUNCE_MS } from '@/hooks/useDebounce';

export interface DataTableSearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
  debounceMs?: number;
  resetSignal?: number;
  size?: 'sm' | 'md';
  'aria-label'?: string;
}

export const DataTableSearch: React.FC<DataTableSearchProps> = ({
  value,
  onChange,
  placeholder = 'Cari...',
  className = '',
  autoFocus = false,
  debounceMs = DEFAULT_SEARCH_DEBOUNCE_MS,
  resetSignal,
  size = 'md',
  'aria-label': ariaLabel,
}) => {
  const {
    localValue,
    isDebouncing,
    handleInputChange,
    handleClearImmediate,
    flushImmediate,
  } = useDebouncedInput({
    value,
    onChange,
    delayMs: debounceMs,
    resetSignal,
  });

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      flushImmediate();
    }
  };

  const isSmall = size === 'sm';

  return (
    <div className={`relative w-full ${className}`}>
      <SearchIcon
        className={`${
          isSmall ? 'w-3.5 h-3.5 left-2.5' : 'w-4 h-4 left-3.5'
        } text-[#94A3B8] absolute top-1/2 -translate-y-1/2 pointer-events-none`}
      />
      <input
        type="text"
        value={localValue}
        onChange={(e) => handleInputChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        autoFocus={autoFocus}
        aria-label={ariaLabel || placeholder}
        data-debouncing={isDebouncing ? 'true' : 'false'}
        className={`w-full ${
          isSmall
            ? 'pl-8 pr-16 py-1.5 bg-white border-[#CBD5E1]'
            : 'pl-10 pr-24 py-2.5 bg-[#FAFAFF] border-[#CBD5E1] shadow-sm'
        } border rounded-lg text-xs text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#4F46E5] focus:bg-white transition-all`}
      />

      {(isDebouncing || localValue) && (
        <div
          className={`absolute ${
            isSmall ? 'right-2' : 'right-3'
          } top-1/2 -translate-y-1/2 flex items-center gap-1.5`}
        >
          {isDebouncing && localValue.trim().length > 0 && (
            <span
              className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#4F46E5] bg-[#EEF2FF] px-1.5 py-0.5 rounded"
              aria-live="polite"
            >
              <LoaderIcon className="w-3 h-3 animate-spin" />
              {!isSmall && <span className="hidden sm:inline">Mencari</span>}
            </span>
          )}
          {localValue && (
            <button
              type="button"
              onClick={handleClearImmediate}
              className="text-[#94A3B8] hover:text-[#0F172A] transition-colors p-0.5 cursor-pointer"
              title="Hapus pencarian"
              aria-label="Hapus pencarian"
            >
              <XIcon className={isSmall ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
