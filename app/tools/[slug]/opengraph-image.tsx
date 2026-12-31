import { ImageResponse } from 'next/og';
import { TEMPLATES } from '@/data/templates';

export const alt = 'Generator Dokumen Otomatis - LayananDokumen.com';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function ToolOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tpl = TEMPLATES[slug];
  const title = tpl?.title || 'Generator Draf Dokumen & Surat';
  const category = tpl?.category || 'Administrasi & Legal';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 60%, #064e3b 100%)',
          padding: '64px',
          fontFamily: 'sans-serif',
          color: '#ffffff',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div
            style={{
              display: 'flex',
              background: 'rgba(16,185,129,0.2)',
              border: '1px solid rgba(52,211,153,0.4)',
              borderRadius: '999px',
              padding: '10px 22px',
              fontSize: 22,
              fontWeight: 700,
              color: '#6ee7b7',
            }}
          >
            {category}
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#94a3b8' }}>
            LayananDokumen.com
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ fontSize: 54, fontWeight: 900, lineHeight: 1.15, letterSpacing: '-0.02em' }}>
            {title}
          </div>
          <div style={{ fontSize: 26, color: '#cbd5e1', lineHeight: 1.4 }}>
            Isi formulir langsung jadi — cetak PDF A4 atau unduh file Microsoft Word (.docx) siap edit.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 21,
            color: '#a7f3d0',
            borderTop: '1px solid rgba(255,255,255,0.16)',
            paddingTop: '24px',
          }}
        >
          <span>Tanpa Login • Privasi Lokal di Browser</span>
          <span>www.layanandokumen.com</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
