import { TEMPLATES } from '@/data/templates';
import { TemplateRegistry } from '@/data/registry';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import SeoGuide from '@/components/SeoGuide';
import ComplianceNotice from '@/components/ComplianceNotice';
import { buildToolFaqItems } from '@/lib/seoFaq';
import { Metadata } from 'next';

const DISABLED_AUTHORITY_TEMPLATES: Record<string, { title: string; authority: string }> = {
  'ket-dokter': {
    title: 'Surat Keterangan Dokter / Sakit',
    authority: 'dokter dan fasilitas kesehatan berwenang setelah pemeriksaan medis langsung',
  },
  'bebas-narkoba': {
    title: 'Surat Keterangan Bebas Narkoba (SKHPN)',
    authority: 'BNN, Kepolisian (RS Bhayangkara), atau rumah sakit pemerintah/laboratorium berwenang',
  },
  'skl': {
    title: 'Ijazah Sementara / Surat Keterangan Lulus (SKL)',
    authority: 'institusi sekolah atau perguruan tinggi resmi tempat peserta didik terdaftar',
  },
  'rujukan': {
    title: 'Surat Rujukan Medis Faskes',
    authority: 'dokter pemeriksa di Fasilitas Kesehatan Tingkat Pertama (Puskesmas/Klinik)',
  },
};

interface Props {
  params: Promise<{
    slug: string;
  }>;
}

// 1. Generate Metadata SEO secara Dinamis
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resolvedParams = await params;
  const slug = resolvedParams.slug;

  if (DISABLED_AUTHORITY_TEMPLATES[slug]) {
    return {
      title: `Templat Dinonaktifkan (${DISABLED_AUTHORITY_TEMPLATES[slug].title}) | LayananDokumen.com`,
      description: 'Dokumen ini hanya boleh diterbitkan oleh instansi/pejabat berwenang.',
      robots: { index: false, follow: false },
    };
  }

  const data = TEMPLATES[slug];
  
  if (!data) {
    return {
      title: 'Template Tidak Ditemukan | LayananDokumen.com',
      description: 'Template dokumen yang Anda cari tidak tersedia.'
    };
  }

  const canonicalUrl = `https://www.layanandokumen.com/tools/${slug}`;
  
  return { 
    title: `${data.title} | LayananDokumen`, 
    description: data.description,
    keywords: [
      data.title,
      `${slug} pdf`,
      `${slug} word`,
      `download ${slug} docx`,
      `buat ${slug} online`,
      `contoh surat ${slug}`,
      `format ${slug}`,
      'surat resmi indonesia',
      'generator dokumen online'
    ],
    openGraph: {
      title: `${data.title} | LayananDokumen`,
      description: data.description,
      type: 'website',
      locale: 'id_ID',
      siteName: 'LayananDokumen.com',
      url: canonicalUrl,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${data.title} | LayananDokumen`,
      description: data.description,
    },
    alternates: {
      canonical: canonicalUrl,
    }
  };
}

// 2. Render Halaman Template & Panduan SEO
export default async function ToolPage({ params }: Props) {
  const resolvedParams = await params;
  const slug = resolvedParams.slug;

  const disabledInfo = DISABLED_AUTHORITY_TEMPLATES[slug];
  if (disabledInfo) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
        <div className="max-w-lg w-full bg-white border border-rose-200 rounded-2xl shadow-lg p-6 md:p-8 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100">
            <ShieldAlert size={28} />
          </div>
          <h1 className="text-lg md:text-xl font-black text-slate-900">
            Templat Dinonaktifkan Demi Kepatuhan Hukum
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Generator <strong>{disabledInfo.title}</strong> telah dinonaktifkan karena dokumen ini merupakan kewenangan mutlak <strong>{disabledInfo.authority}</strong> dan berisiko disalahgunakan.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold transition"
            >
              <ArrowLeft size={16} /> Kembali ke Katalog Surat
            </Link>
            <Link
              href="/legalitas?tab=disclaimer"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition"
            >
              Baca Kebijakan & Disclaimer
            </Link>
          </div>
        </div>
      </div>
    );
  }
  
  // Ambil komponen dari registry untuk menghindari error build "dynamic string"
  const TemplateClient = TemplateRegistry[slug];
  const templateData = TEMPLATES[slug];
  
  // Jika URL tidak valid atau template tidak terdaftar, tampilkan halaman 404
  if (!TemplateClient || !templateData) {
    notFound(); 
  }

  const canonicalUrl = `https://www.layanandokumen.com/tools/${slug}`;
  const effectivePrice = templateData.price ? Math.max(10000, templateData.price) : 10000;
  const faqItems = buildToolFaqItems({
    title: templateData.title,
    category: templateData.category,
    price: effectivePrice,
  });

  // Skema JSON-LD resmi: WebApplication + BreadcrumbList + FAQPage (tanpa rating fiktif)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: templateData.title,
        url: canonicalUrl,
        inLanguage: 'id-ID',
        operatingSystem: 'All (Web Browser, Android, iOS, Windows, Mac)',
        applicationCategory: 'BusinessApplication',
        description: templateData.description,
        browserRequirements: 'Requires JavaScript. Requires HTML5.',
        offers: {
          '@type': 'Offer',
          price: `${effectivePrice}`,
          priceCurrency: 'IDR',
          availability: 'https://schema.org/InStock',
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Beranda',
            item: 'https://www.layanandokumen.com/',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: templateData.category || 'Katalog Dokumen',
            item: 'https://www.layanandokumen.com/#directory',
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: templateData.title,
            item: canonicalUrl,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqItems.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      
      {/* Notice Kepatuhan / Estimasi (Hanya tampil di layar, disembunyikan saat cetak) */}
      <ComplianceNotice slug={slug} category={templateData.category} />

      {/* Render Form Klien (Unik per template) */}
      <TemplateClient />
      
      {/* Render Artikel SEO Terbuka & FAQ (Disembunyikan saat di-print via class 'no-print' di dalam komponen) */}
      <SeoGuide slug={slug} data={templateData} />
    </>
  );
}
