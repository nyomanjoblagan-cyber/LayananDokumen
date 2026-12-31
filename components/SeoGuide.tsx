import React from 'react';
import Link from 'next/link';
import { Info, BookOpen, CheckCircle, HelpCircle, ChevronRight } from 'lucide-react';
import RelatedTemplates from './RelatedTemplates';
import { buildToolFaqItems } from '@/lib/seoFaq';

interface SeoGuideProps {
  slug: string;
  data: {
    title: string;
    category?: string;
    price?: number;
    description: string;
    seoGuide: string;
  };
}

export default function SeoGuide({ slug, data }: SeoGuideProps) {
  if (!data) return null;

  const faqItems = buildToolFaqItems({
    title: data.title,
    category: data.category,
    price: data.price,
  });

  return (
    <div className="no-print max-w-4xl mx-auto mt-12 mb-16 px-4">
      <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-200">
        {/* Breadcrumb Navigasi SEO */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mb-4 pb-3 border-b border-slate-100">
          <Link href="/" className="hover:text-emerald-600 font-medium transition-colors">
            Beranda
          </Link>
          <ChevronRight size={13} className="text-slate-300 shrink-0" />
          <Link href="/#directory" className="hover:text-emerald-600 font-medium transition-colors">
            {data.category || 'Katalog Dokumen'}
          </Link>
          <ChevronRight size={13} className="text-slate-300 shrink-0" />
          <span className="text-slate-800 font-semibold truncate">{data.title}</span>
        </nav>

        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2 mb-4">
          <BookOpen className="text-emerald-600 shrink-0" />
          <span>Panduan: {data.title}</span>
        </h2>
        
        <div className="prose prose-slate max-w-none text-sm leading-relaxed text-slate-600">
          <p>{data.seoGuide}</p>
          
          <div className="mt-6 bg-slate-50 p-4 rounded-xl border border-slate-100">
            <h3 className="text-sm font-bold text-slate-700 flex items-center gap-2 mb-3">
              <Info size={16} className="text-blue-500" />
              Keunggulan Cetak Dokumen di LayananDokumen.com
            </h3>
            <ul className="space-y-2">
              <li className="flex items-start gap-2">
                <CheckCircle size={14} className="text-emerald-500 mt-1 shrink-0" />
                <span><strong>PDF Siap Cetak &amp; Word (.docx) Bisa Diedit:</strong> Tersedia pilihan cetak PDF instan maupun unduhan file Microsoft Word (.docx) agar mudah disunting atau ditambah kop surat perusahaan.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle size={14} className="text-emerald-500 mt-1 shrink-0" />
                <span><strong>Otomatis &amp; Cepat:</strong> Tidak perlu repot mengatur spasi, margin, atau <em>font</em> dari nol. Cukup isi form, dan sistem kami meraciknya secara presisi.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle size={14} className="text-emerald-500 mt-1 shrink-0" />
                <span><strong>Format Resmi (A4):</strong> Layout dokumen didesain sesuai dengan standar dokumen administrasi formal di Indonesia.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle size={14} className="text-emerald-500 mt-1 shrink-0" />
                <span><strong>Privasi Aman:</strong> Seluruh data yang Anda ketik diproses langsung di perangkat Anda (<em>browser</em>), tidak disimpan di <em>database</em> kami.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Tanya Jawab (FAQ) Sesuai JSON-LD FAQPage */}
        <div className="mt-8 border-t border-slate-200 pt-8">
          <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
            <HelpCircle size={16} className="text-emerald-600" />
            Pertanyaan Umum (FAQ)
          </h3>
          <div className="space-y-3">
            {faqItems.map((faq, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
                <h4 className="text-xs sm:text-sm font-bold text-slate-800 mb-1.5">
                  {faq.question}
                </h4>
                <p className="text-xs leading-relaxed text-slate-600">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Jaring Laba-laba SEO / Internal Linking */}
        <RelatedTemplates currentSlug={slug} />
      </div>
    </div>
  );
}
