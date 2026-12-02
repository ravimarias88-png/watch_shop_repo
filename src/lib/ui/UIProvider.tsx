'use client';
// Workspace UI state: active cashier counter, owner phone view, command
// palette, notification centre, mobile drawer and global print modals.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Invoice, ReturnRecord, WatchItem } from '../types';

interface UIContextValue {
  activeCounter: string;
  setActiveCounter: (c: string) => void;
  mobileOwnerPreview: boolean;
  setMobileOwnerPreview: (v: boolean) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (v: boolean) => void;
  commandOpen: boolean;
  setCommandOpen: (v: boolean) => void;
  notificationsOpen: boolean;
  setNotificationsOpen: (v: boolean) => void;
  /** 80mm thermal invoice + warranty modal */
  receiptInvoice: Invoice | null;
  openReceipt: (inv: Invoice | null) => void;
  /** Credit note slip modal */
  creditNote: ReturnRecord | null;
  openCreditNote: (r: ReturnRecord | null) => void;
  /** Watch-strap thermal barcode label modal */
  barcodeWatch: WatchItem | null;
  openBarcode: (w: WatchItem | null) => void;
}

const UIContext = createContext<UIContextValue | null>(null);

export function UIProvider({ initialCounter, storageKey, children }: { initialCounter: string; storageKey: string; children: React.ReactNode }) {
  const [activeCounter, setActiveCounterState] = useState(initialCounter);
  const [mobileOwnerPreview, setMobileOwnerPreview] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [receiptInvoice, openReceipt] = useState<Invoice | null>(null);
  const [creditNote, openCreditNote] = useState<ReturnRecord | null>(null);
  const [barcodeWatch, openBarcode] = useState<WatchItem | null>(null);

  // Remember the counter per device/terminal
  useEffect(() => {
    const stored = localStorage.getItem(`cw:counter:${storageKey}`);
    if (stored) setActiveCounterState(stored);
    else setActiveCounterState(initialCounter);
  }, [storageKey, initialCounter]);

  const setActiveCounter = useCallback(
    (c: string) => {
      setActiveCounterState(c);
      localStorage.setItem(`cw:counter:${storageKey}`, c);
    },
    [storageKey]
  );

  // Global Ctrl/Cmd + K
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((v) => !v);
      }
      if (e.key === 'Escape') {
        setCommandOpen(false);
        setNotificationsOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const value = useMemo<UIContextValue>(
    () => ({
      activeCounter,
      setActiveCounter,
      mobileOwnerPreview,
      setMobileOwnerPreview,
      mobileMenuOpen,
      setMobileMenuOpen,
      commandOpen,
      setCommandOpen,
      notificationsOpen,
      setNotificationsOpen,
      receiptInvoice,
      openReceipt,
      creditNote,
      openCreditNote,
      barcodeWatch,
      openBarcode
    }),
    [activeCounter, setActiveCounter, mobileOwnerPreview, mobileMenuOpen, commandOpen, notificationsOpen, receiptInvoice, creditNote, barcodeWatch]
  );

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}

export function useUI() {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI must be used inside <UIProvider>');
  return ctx;
}

