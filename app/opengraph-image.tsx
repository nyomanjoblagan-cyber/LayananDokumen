import { ImageResponse } from 'next/og';

export const alt = 'LayananDokumen.com - Buat Draf Dokumen & Surat Siap Pakai (PDF & Word)';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: 'linear-gradient(135deg, #0f172a 0%, #064e3b 55%, #065f46 100%)',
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
              alignItems: 'center',
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '999px',
              padding: '10px 22px',
              fontSize: 22,
              fontWeight: 700,
              color: '#a7f3d0',
            }}
          >
            www.layanandokumen.com
          </div>
          <div
            style={{
              display: 'flex',
              background: '#10b981',
              color: '#022c22',
              borderRadius: '999px',
              padding: '10px 22px',
              fontSize: 20,
              fontWeight: 800,
            }}
          >
            PDF &amp; Word (.docx)
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div style={{ fontSize: 64, fontWeight: 900, lineHeight: 1.12, letterSpacing: '-0.02em' }}>
            Buat Draf Dokumen &amp; Surat Siap Pakai.
          </div>
          <div style={{ fontSize: 28, color: '#cbd5e1', lineHeight: 1.4 }}>
            116+ generator surat kontrak, HRD, bisnis, &amp; administrasi. Tanpa login, diproses aman di browser.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '24px',
            fontSize: 21,
            color: '#e2e8f0',
            borderTop: '1px solid rgba(255,255,255,0.18)',
            paddingTop: '24px',
          }}
        >
          <span>Format A4 Rapi</span>
          <span>•</span>
          <span>Legal Serif &amp; Modern Sans</span>
          <span>•</span>
          <span>Garansi Revisi 24 Jam</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
