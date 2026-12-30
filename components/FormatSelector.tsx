'use client';

import React, { useState, useRef, useEffect } from 'react';
import { LayoutTemplate, ChevronDown, Check } from 'lucide-react';

interface FormatSelectorProps {
  templateId: number;
  onChange: (id: number) => void;
}

/**
 * Mengembalikan kelas tipografi wrapper kertas sesuai pilihan format Legal (Serif) atau Modern (Sans).
 */
export function getFormatPaperClass(templateId: number): string {
  return templateId === 1 ? 'font-serif text-[10.5pt]' : 'font-sans text-[10pt]';
}

const FORMAT_OPTIONS = [
  {
    id: 1,
    shortLabel: 'Legal',
    desktopLabel: 'Legal Formal',
    title: 'Legal Formal (Serif)',
    subtitle: 'Times New Roman · 10.5pt · Resmi & Kontrak',
  },
  {
    id: 2,
    shortLabel: 'Modern',
    desktopLabel: 'Modern Sans',
    title: 'Modern (Sans-Serif)',
    subtitle: 'Arial / Inter · 10pt · Ringkas & Korporat',
  },
] as const;

/**
 * Dropdown interaktif untuk memilih tampilan format dokumen (Legal Formal vs Modern Sans).
 */
export default function FormatSelector({ templateId, onChange }: FormatSelectorProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleMouseDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const active = FORMAT_OPTIONS.find((opt) => opt.id === templateId) ?? FORMAT_OPTIONS[0];

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        title="Ubah gaya huruf & tata letak dokumen (Legal Formal vs Modern)"
        className="bg-slate-800 hover:bg-slate-700 border border-slate-600 hover:border-slate-500 px-3 sm:px-3.5 py-2 rounded-xl font-bold text-xs uppercase tracking-wider text-slate-100 flex items-center gap-2 transition-all cursor-pointer active:scale-[0.98]"
      >
        <LayoutTemplate size={14} className="text-sky-400 shrink-0" />
        <span className="hidden md:inline">{active.desktopLabel}</span>
        <span className="md:hidden">{active.shortLabel}</span>
        <ChevronDown
          size={14}
          className={`text-slate-400 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute top-full right-0 mt-2 w-72 bg-white text-slate-800 border border-slate-200 rounded-xl shadow-2xl p-1.5 z-[9999]"
        >
          <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Pilih Format Dokumen
          </div>
          {FORMAT_OPTIONS.map((opt) => {
            const isSelected = opt.id === templateId;
            return (
              <button
                key={opt.id}
                type="button"
                role="menuitemradio"
                aria-checked={isSelected}
                onClick={() => {
                  onChange(opt.id);
                  setOpen(false);
                }}
                className={`w-full text-left p-2.5 rounded-lg flex items-start justify-between gap-2 transition-colors ${
                  isSelected
                    ? 'bg-sky-50 text-sky-900 border border-sky-200'
                    : 'hover:bg-slate-50 text-slate-700 border border-transparent'
                }`}
              >
                <div>
                  <div className="text-xs font-bold flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isSelected ? 'bg-sky-500' : 'bg-slate-300'
                      }`}
                    />
                    {opt.title}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 pl-4">{opt.subtitle}</div>
                </div>
                {isSelected && <Check size={14} className="text-sky-600 shrink-0 mt-0.5" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
