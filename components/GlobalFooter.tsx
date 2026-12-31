'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

/**
 * Footer global tipis untuk halaman sub-rute (menyembunyikan diri di '/' yang sudah punya footer direktori penuh).
 */
export default function GlobalFooter() {
  const pathname = usePathname();
  if (pathname === '/') return null;

  return (
    <footer className="w-full bg-white border-t border-slate-200 py-6 mt-10 no-print">
      <div className="max-w-4xl mx-auto px-4 flex flex-col items-center text-center gap-2">
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
          <span>Menemukan surat rusak atau kendala?</span>
          <Link href="/bantuan" className="text-emerald-600 font-semibold hover:underline">
            Lapor Bug &amp; Bantuan
          </Link>
          <span className="text-slate-300">•</span>
          <span>
            Mail :{' '}
            <a
              href="mailto:support@personahub.net"
              className="text-slate-600 hover:text-emerald-600 hover:underline font-medium"
            >
              support@personahub.net
            </a>
          </span>
        </div>
        <p className="text-[10px] text-slate-400 font-medium">
          &copy; {new Date().getFullYear()} LayananDokumen.com
        </p>
      </div>
    </footer>
  );
}
