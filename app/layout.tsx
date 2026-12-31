import type { Metadata, Viewport } from "next";
import Link from "next/link";

// @ts-ignore: Bypass error TS2882 dari VS Code karena Next.js memproses CSS secara internal
import "./globals.css"; 

export const metadata: Metadata = {
  title: "LayananDokumen.com - Generator Draf Surat & Administrasi",
  description: "Platform penyusunan draf dokumen administratif, kontrak bisnis, dan surat menyurat. Gratis & Tanpa Login.",
  verification: { google: "tayBKyloVxPMxQEdM-zAI_pIqd90go0uw3KIovuWSyM" },
  metadataBase: new URL('https://layanandokumen.com'),
  icons: { icon: '/logo.png', shortcut: '/logo.png', apple: '/logo.png' },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className="scroll-smooth" suppressHydrationWarning>
      <head>
        {/* --- Google Analytics GA4 --- */}
        <script async src="https://www.googletagmanager.com/gtag/js?id=G-7Q73R9SKEL"></script>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', 'G-7Q73R9SKEL');
            `,
          }}
        />

      </head>

      <body className="font-sans bg-slate-50 text-slate-900 antialiased flex flex-col min-h-screen">
        
        {/* KONTEN UTAMA */}
        <main className="flex-grow relative mt-4 print:mt-0">
          {children}
        </main>

        {/* FOOTER BERSIH */}
        <div className="w-full bg-white border-t border-slate-200 py-6 mt-10 no-print">
          <div className="max-w-4xl mx-auto px-4 flex flex-col items-center text-center gap-2">
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
              <span>Menemukan surat rusak atau kendala?</span>
              <Link href="/bantuan" className="text-emerald-600 font-semibold hover:underline">
                Lapor Bug &amp; Bantuan
              </Link>
              <span className="text-slate-300">•</span>
              <span>
                Mail :{' '}
                <a href="mailto:support@personahub.net" className="text-slate-600 hover:text-emerald-600 hover:underline font-medium">
                  support@personahub.net
                </a>
              </span>
            </div>
            <p className="text-[10px] text-slate-300 font-medium">
              &copy; 2026 LayananDokumen.com
            </p>
          </div>
        </div>
      </body>
    </html>
  );
}