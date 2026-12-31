import type { Metadata, Viewport } from "next";
import GlobalFooter from "@/components/GlobalFooter";

// @ts-ignore: Bypass error TS2882 dari VS Code karena Next.js memproses CSS secara internal
import "./globals.css"; 

export const metadata: Metadata = {
  title: "LayananDokumen.com - Generator Draf Surat & Administrasi",
  description: "Platform penyusunan draf dokumen administratif, kontrak bisnis, dan surat menyurat (PDF & Word .docx). Gratis & Tanpa Login.",
  verification: { google: "tayBKyloVxPMxQEdM-zAI_pIqd90go0uw3KIovuWSyM" },
  metadataBase: new URL('https://www.layanandokumen.com'),
  openGraph: {
    title: "LayananDokumen.com - Generator Draf Surat & Administrasi",
    description: "Buat draf surat bisnis, kontrak legal, HRD, dan administrasi (PDF & Word .docx) secara otomatis, cepat, dan aman di browser.",
    type: "website",
    locale: "id_ID",
    siteName: "LayananDokumen.com",
    url: "https://www.layanandokumen.com",
  },
  twitter: {
    card: "summary_large_image",
    title: "LayananDokumen.com - Generator Draf Surat & Administrasi",
    description: "Buat draf surat & dokumen bisnis otomatis (PDF & Word .docx) tanpa login.",
  },
  icons: { icon: '/logo.png', shortcut: '/logo.png', apple: '/logo.png' },
};

const SITE_JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      name: 'LayananDokumen.com',
      url: 'https://www.layanandokumen.com',
      logo: 'https://www.layanandokumen.com/logo.png',
      contactPoint: {
        '@type': 'ContactPoint',
        email: 'support@personahub.net',
        contactType: 'customer support',
        areaServed: 'ID',
        availableLanguage: 'Indonesian',
      },
    },
    {
      '@type': 'WebSite',
      name: 'LayananDokumen.com',
      url: 'https://www.layanandokumen.com',
      inLanguage: 'id-ID',
    },
  ],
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

        {/* JSON-LD Identitas Situs & Kontak Resmi */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_JSON_LD) }}
        />

      </head>

      <body className="font-sans bg-slate-50 text-slate-900 antialiased flex flex-col min-h-screen">
        
        {/* KONTEN UTAMA */}
        <main className="flex-grow relative mt-4 print:mt-0">
          {children}
        </main>

        <GlobalFooter />
      </body>
    </html>
  );
}