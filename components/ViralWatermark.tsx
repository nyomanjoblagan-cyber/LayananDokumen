'use client';

import React from 'react';
import QRCode from 'react-qr-code';
import { createPortal } from 'react-dom';

interface ViralWatermarkProps {
  url?: string;
}

export default function ViralWatermark({ url = 'https://www.layanandokumen.com' }: ViralWatermarkProps) {
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return createPortal(
    <div className="viral-watermark hidden print:flex flex-col items-center justify-center gap-0.5 mix-blend-multiply">
      <QRCode
        value={url}
        size={48}
        bgColor="transparent"
        fgColor="#475569"
        style={{ width: '13mm', height: '13mm' }}
      />
      <span className="text-[6.5px] font-bold tracking-tight text-slate-500">
        layanandokumen.com
      </span>
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          .viral-watermark {
            position: fixed !important;
            bottom: 2mm !important;
            right: 2mm !important;
            opacity: 0.24 !important;
            z-index: 2147483645 !important;
            background: transparent !important;
            pointer-events: none;
            display: flex !important;
          }
          .viral-watermark span {
            color: rgba(71, 85, 105, 0.7) !important;
          }
        }
      `}} />
    </div>,
    document.body
  );
}
