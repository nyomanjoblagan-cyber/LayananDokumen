import React, { Suspense } from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import ContactSupportSection from '@/components/ContactSupportSection';

export const metadata = {
  title: 'Pusat Bantuan & Lapor Masalah | LayananDokumen.com',
  description:
    'Kirim pesan langsung ke tim support LayananDokumen untuk melaporkan format surat rusak, salah ketik pasal, atau bantuan pembayaran.',
};

export default function BantuanPage() {
  return (
    <div className="min-h-screen font-sans text-slate-900 relative overflow-hidden bg-gradient-to-br from-purple-100/80 via-slate-50 to-emerald-50/70">
      {/* Glow dekoratif lembut ala PersonaHub */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-purple-300/25 blur-3xl" />
      <div className="pointer-events-none absolute top-20 -right-24 w-96 h-96 rounded-full bg-teal-200/30 blur-3xl" />

      {/* Header */}
      <header className="bg-white/85 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2 text-slate-600 hover:text-indigo-600 transition-colors text-xs sm:text-sm font-bold"
          >
            <ArrowLeft size={18} />
            <span>Kembali ke Beranda</span>
          </Link>
          <div className="flex items-center gap-2 text-slate-900 font-bold text-xs sm:text-sm">
            <ShieldCheck size={18} className="text-indigo-600" />
            <span>LayananDokumen Support</span>
          </div>
        </div>
      </header>

      <main>
        <Suspense
          fallback={
            <div className="max-w-5xl mx-auto px-4 py-20 text-center text-sm text-slate-500">
              Memuat formulir bantuan...
            </div>
          }
        >
          <ContactSupportSection />
        </Suspense>
      </main>
    </div>
  );
}
