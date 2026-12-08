"use client";

import React, { useEffect, useState } from 'react';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { APP_TRANSLATION_LANGUAGES } from '@/lib/hinglish';

interface GlobalLanguagePickerProps {
  options?: ReadonlyArray<{ code: string; label: string }>;
  onLanguageChange?: (code: string) => void;
  className?: string;
  align?: 'left' | 'right';
}

export const GlobalLanguagePicker: React.FC<GlobalLanguagePickerProps> = ({
  options = APP_TRANSLATION_LANGUAGES,
  onLanguageChange,
  className = '',
  align = 'right',
}) => {
  const { appLanguage, setAppLanguage } = useAppStore();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const activeLabel =
    options.find((l) => l.code === appLanguage)?.label ||
    APP_TRANSLATION_LANGUAGES.find((l) => l.code === appLanguage)?.label ||
    appLanguage.toUpperCase();

  return (
    <div className={`relative shrink-0 ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Global Page Translation Language"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-700 hover:text-brand-accent border-b border-stone-200 pb-0.5 transition-colors max-w-[165px]"
      >
        <Globe size={13} className="text-brand-accent shrink-0" />
        <span className="truncate">{activeLabel}</span>
        <ChevronDown
          size={12}
          className={`shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            className={`absolute ${
              align === 'left' ? 'left-0' : 'right-0'
            } top-full mt-1.5 z-50 w-56 max-w-[calc(100vw-2.5rem)] max-h-[60vh] overflow-y-auto bg-brand-background rounded-xl shadow-xl border border-stone-200/90 py-1 px-1 divide-y divide-stone-200/50 text-left`}
          >
            {options.map((l) => {
              const selected = l.code === appLanguage;
              return (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => {
                    setAppLanguage(l.code);
                    onLanguageChange?.(l.code);
                    setOpen(false);
                  }}
                  className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-xs rounded-lg transition-colors text-left ${
                    selected
                      ? 'bg-brand-accent/[0.08] font-semibold text-stone-900'
                      : 'text-stone-700 hover:bg-stone-900/[0.04]'
                  }`}
                >
                  <span className="truncate">{l.label}</span>
                  {selected && <Check size={14} className="text-brand-accent shrink-0" />}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
