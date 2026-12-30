'use client';

import React from 'react';
import QRCode from 'react-qr-code';
import { createPortal } from 'react-dom';

interface ViralWatermarkProps {
  url?: string;
}

export default function ViralWatermark({ url = 'https://layanandokumen.com' }: ViralWatermarkProps) {
  // Hanya render di client side untuk menghindari hydration mismatch dan karena kita butuh document.body
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  // Render via portal agar bebas dari hambatan CSS parent (misalnya .no-print)
  return createPortal(
    <div className="viral-watermark hidden print:flex flex-col items-center justify-center gap-1">
      <div className="bg-white/95 border border-slate-300 px-2 py-1.5 rounded shadow-sm flex flex-col items-center gap-1">
        <span className="text-[7px] font-black uppercase tracking-wider text-rose-700">
          DRAF GRATIS
        </span>
        <QRCode value={url} size={56} style={{ width: '20mm', height: '20mm' }} />
        <span className="text-[7px] font-bold text-slate-800">
          layanandokumen.com
        </span>
      </div>
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          .viral-watermark {
            position: fixed !important;
            bottom: 8mm !important;
            right: 8mm !important;
            opacity: 0.88 !important;
            z-index: 2147483646 !important;
            pointer-events: none;
            display: flex !important;
          }
        }
      `}} />
    </div>,
    document.body
  );
}
