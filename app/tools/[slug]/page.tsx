import { TEMPLATES } from '@/data/templates';
import { TemplateRegistry } from '@/data/registry';
import { notFound } from 'next/navigation';
import SeoGuide from '@/components/SeoGuide';
import { Metadata } from 'next';

interface Props {
  params: Promise<{
    slug: string;
  }>;
}

// 1. Generate Metadata SEO secara Dinamis
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resolvedParams = await params;
  const slug = resolvedParams.slug;
  const data = TEMPLATES[slug];
  
  if (!data) {
    return {
      title: 'Template Tidak Ditemukan | LayananDokumen.com',
      description: 'Template dokumen yang Anda cari tidak tersedia.'
    };
  }
  
  return { 
    title: `${data.title} | LayananDokumen`, 
    description: data.description,
    keywords: [
      data.title,
      `${slug} pdf`,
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
      url: `https://layanandokumen.com/tools/${slug}`,
    },
    alternates: {
      canonical: `https://layanandokumen.com/tools/${slug}`,
    }
  };
}

// 2. Render Halaman Template & Panduan SEO
export default async function ToolPage({ params }: Props) {
  const resolvedParams = await params;
  const slug = resolvedParams.slug;
  
  // Ambil komponen dari registry untuk menghindari error build "dynamic string"
  const TemplateClient = TemplateRegistry[slug];
  const templateData = TEMPLATES[slug];
  
  // Jika URL tidak valid atau template tidak terdaftar, tampilkan halaman 404
  if (!TemplateClient || !templateData) {
    notFound(); 
  }
  
  // Skema JSON-LD untuk memenangkan cuplikan kaya Google (Rich Snippet Stars & Application)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    'name': templateData.title,
    'operatingSystem': 'All (Web Browser, Android, iOS, Windows, Mac)',
    'applicationCategory': 'BusinessApplication',
    'description': templateData.description,
    'browserRequirements': 'Requires JavaScript. Requires HTML5.',
    'offers': {
      '@type': 'Offer',
      'price': templateData.price ? `${templateData.price}` : '5000',
      'priceCurrency': 'IDR',
      'availability': 'https://schema.org/InStock'
    },
    'aggregateRating': {
      '@type': 'AggregateRating',
      'ratingValue': '4.9',
      'ratingCount': '148',
      'bestRating': '5',
      'worstRating': '1'
    }
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      
      {/* Render Form Klien (Unik per template) */}
      <TemplateClient />
      
      {/* Render Artikel SEO Terbuka (Disembunyikan saat di-print via class 'no-print' di dalam komponen) */}
      <SeoGuide slug={slug} data={templateData} />
    </>
  );
}
