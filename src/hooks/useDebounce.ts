'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

export const DEFAULT_SEARCH_DEBOUNCE_MS = 300;
export const DEFAULT_FILTER_SEARCH_DEBOUNCE_MS = 180;

/**
 * Menunda pembaruan nilai hingga pengguna berhenti mengubah input selama `delayMs`.
 * Pengosongan string (`''`) langsung diteruskan pada tick berikutnya agar aksi Clear instan.
 */
export function useDebouncedValue<T>(
  value: T,
  delayMs: number = DEFAULT_SEARCH_DEBOUNCE_MS
): { debouncedValue: T; isDebouncing: boolean } {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const isEmptyString = typeof value === 'string' && value === '';
    const effectiveDelay = isEmptyString || delayMs <= 0 ? 0 : delayMs;

    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, effectiveDelay);

    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return {
    debouncedValue,
    isDebouncing: !Object.is(value, debouncedValue),
  };
}

export interface UseDebouncedInputOptions {
  value: string;
  onChange: (value: string) => void;
  delayMs?: number;
  /** Counter eksternal (mis. dari tombol Reset Filter) untuk membatalkan debounce & mereset input segera */
  resetSignal?: number;
}

export interface UseDebouncedInputResult {
  localValue: string;
  isDebouncing: boolean;
  handleInputChange: (nextValue: string) => void;
  handleClearImmediate: () => void;
  flushImmediate: () => void;
}

/**
 * Mengelola input pencarian dengan buffer lokal 0ms agar mengetik tetap mulus,
 * sementara pemanggilan callback `onChange` ke parent di-debounce sesuai `delayMs`.
 * Mendukung flush instan saat Enter, clear 0ms lewat tombol X, dan sinkronisasi reset eksternal.
 */
export function useDebouncedInput({
  value,
  onChange,
  delayMs = DEFAULT_SEARCH_DEBOUNCE_MS,
  resetSignal,
}: UseDebouncedInputOptions): UseDebouncedInputResult {
  const [localValue, setLocalValue] = useState<string>(value);
  const [isDebouncing, setIsDebouncing] = useState<boolean>(false);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastEmittedRef = useRef<string>(value);
  const lastResetSignalRef = useRef<number | undefined>(resetSignal);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const clearPendingTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Bersihkan timer saat komponen unmount
  useEffect(() => clearPendingTimer, [clearPendingTimer]);

  // Sinkronkan perubahan prop `value` dari luar (mis. URL query ?q= atau Reset eksternal)
  // tanpa menimpa ketikan aktif pengguna saat timer baru saja memicu update parent.
  useEffect(() => {
    if (value === lastEmittedRef.current) return;
    lastEmittedRef.current = value;
    const syncTimer = setTimeout(() => {
      clearPendingTimer();
      setLocalValue(value);
      setIsDebouncing(false);
    }, 0);
    return () => clearTimeout(syncTimer);
  }, [value, clearPendingTimer]);

  // Sinkronkan sinyal reset eksplisit dari toolbar meskipun prop `value` masih bernilai `''`
  useEffect(() => {
    if (resetSignal === undefined || resetSignal === lastResetSignalRef.current) return;
    lastResetSignalRef.current = resetSignal;
    lastEmittedRef.current = '';
    const resetTimer = setTimeout(() => {
      clearPendingTimer();
      setLocalValue('');
      setIsDebouncing(false);
    }, 0);
    return () => clearTimeout(resetTimer);
  }, [resetSignal, clearPendingTimer]);

  const handleInputChange = useCallback(
    (nextValue: string) => {
      setLocalValue(nextValue);
      clearPendingTimer();

      if (delayMs <= 0) {
        lastEmittedRef.current = nextValue;
        setIsDebouncing(false);
        onChangeRef.current(nextValue);
        return;
      }

      setIsDebouncing(true);
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        lastEmittedRef.current = nextValue;
        setIsDebouncing(false);
        onChangeRef.current(nextValue);
      }, delayMs);
    },
    [delayMs, clearPendingTimer]
  );

  const handleClearImmediate = useCallback(() => {
    clearPendingTimer();
    lastEmittedRef.current = '';
    setLocalValue('');
    setIsDebouncing(false);
    onChangeRef.current('');
  }, [clearPendingTimer]);

  const flushImmediate = useCallback(() => {
    if (timerRef.current === null && lastEmittedRef.current === localValue) {
      return;
    }
    clearPendingTimer();
    lastEmittedRef.current = localValue;
    setIsDebouncing(false);
    onChangeRef.current(localValue);
  }, [localValue, clearPendingTimer]);

  return {
    localValue,
    isDebouncing,
    handleInputChange,
    handleClearImmediate,
    flushImmediate,
  };
}

