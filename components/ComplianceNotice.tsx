import React from 'react';
import Link from 'next/link';
import { AlertTriangle, Info, ShieldAlert } from 'lucide-react';

interface ComplianceNoticeProps {
  slug: string;
  category?: string;
}

const VILLAGE_OR_GOV_DRAFT_SLUGS = new Set([
  'pengantar-rt',
  'sku',
  'domisili',
  'sktm',
  'belum-menikah',
  'izin-keramaian',
  'pernyataan-kehilangan',
  'beda-nama',
  'belum-punya-rumah',
  'kematian',
  'penghasilan-ortu',
  'ahli-waris-desa',
  'nikah',
  'sk-non-bantuan',
  'imb',
  'tanah-aman',
  'sporadik-tanah',
  'cabut-laporan',
  'usia',
]);

const MEDICAL_REF_SLUGS = new Set(['rawat-inap', 'donor']);

const TAX_OR_ESTIMATE_SLUGS: Record<
  string,
  { title: string; yearRef: string; detail: string }
> = {
  pph: {
    title: 'Estimasi Awal & Draf Referensi PPh 21 (Bukan Nasihat Pajak Resmi)',
    yearRef: 'Acuan Peraturan Tahun 2026: Tarif Progresif Pasal 17 UU HPP (UU No. 7/2021) & format referensi 1721-A1.',
    detail:
      'Hasil perhitungan bersifat estimasi awal untuk penyusunan draf internal (pemotongan bulanan menggunakan TER PP 58/2023 dapat berbeda). Untuk pelaporan pajak resmi, gunakan sistem Coretax DJP atau konsultasikan dengan konsultan pajak terdaftar.',
  },
  'pajak-tanah': {
    title: 'Draf Keterangan & Estimasi Awal Pajak Tanah (Bukan Penetapan Resmi)',
    yearRef: 'Acuan Ketentuan Umum Tahun 2026 (PBB-P2, BPHTB UU HKPD, & PPh Final PP 34/2016).',
    detail:
      'Nilai NJOP, tarif PBB, serta ambang batas tidak kena pajak (NPOPTKP) berbeda di setiap Pemerintah Daerah Kabupaten/Kota. Dokumen surat keterangan PBB hanya sah jika diterbitkan dan ditandatangani oleh pejabat berwenang / Bapenda.',
  },
  pesangon: {
    title: 'Estimasi Awal & Draf Bipartit Pesangon PHK (Bukan Nasihat Hukum Resmi)',
    yearRef: 'Acuan Peraturan Tahun 2026: UU Cipta Kerja & PP No. 35 Tahun 2021.',
    detail:
      'Hak pesangon, uang penghargaan masa kerja (UPMK), dan uang penggantian hak (UPH) bergantung pada alasan PHK, masa kerja, dan perjanjian kerja/PKB. Konsultasikan dengan HRD, mediator Disnaker, atau konsultan hukum ketenagakerjaan sebelum penandatanganan final.',
  },
  kpr: {
    title: 'Simulasi Estimasi Awal & Draf Pengajuan KPR (Bukan Persetujuan Kredit)',
    yearRef: 'Acuan Simulasi Tahun 2026.',
    detail:
      'Suku bunga fixed/floating, biaya provisi, administrasi, dan persetujuan plafon sepenuhnya mengikuti ketentuan analis kredit masing-masing bank.',
  },
};

export default function ComplianceNotice({ slug, category }: ComplianceNoticeProps) {
  if (slug === 'faktur-pajak') {
    return (
      <div className="no-print bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-amber-950">
        <div className="max-w-7xl mx-auto flex items-start sm:items-center gap-2.5 text-xs">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
          <p className="leading-snug">
            <strong>Format Invoice / Nota Bantu Internal (Bukan Faktur Pajak Resmi DJP):</strong> Dokumen ini hanya alat bantu tagihan/rekap internal UMKM dan tidak menggantikan Faktur Pajak elektronik resmi (e-Faktur / Coretax DJP).{' '}
            <Link href="/legalitas?tab=disclaimer" className="underline font-semibold hover:text-amber-800">
              Lihat Disclaimer
            </Link>
          </p>
        </div>
      </div>
    );
  }

  if (TAX_OR_ESTIMATE_SLUGS[slug]) {
    const info = TAX_OR_ESTIMATE_SLUGS[slug];
    return (
      <div className="no-print bg-indigo-50 border-b border-indigo-200 px-4 py-2.5 text-indigo-950">
        <div className="max-w-7xl mx-auto flex items-start gap-2.5 text-xs">
          <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
          <div className="leading-snug">
            <p className="font-bold">
              {info.title} — <span className="font-semibold text-indigo-800">{info.yearRef}</span>
            </p>
            <p className="text-[11px] text-indigo-900/90 mt-0.5">
              {info.detail}{' '}
              <Link href="/legalitas?tab=disclaimer" className="underline font-semibold">
                Disclaimer Lengkap
              </Link>
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (VILLAGE_OR_GOV_DRAFT_SLUGS.has(slug) || category === 'Administrasi Desa') {
    return (
      <div className="no-print bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-amber-950">
        <div className="max-w-7xl mx-auto flex items-start sm:items-center gap-2.5 text-xs">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
          <p className="leading-snug">
            <strong>Draf Permohonan / Contoh Format Referensi:</strong> Hasil cetak adalah draf bantu yang <strong>wajib diajukan, diverifikasi, dan ditandatangani oleh Pejabat Berwenang</strong> (Ketua RT/RW, Kepala Desa/Lurah, DPMPTSP, atau Kepolisian) sebelum sah digunakan secara resmi.
          </p>
        </div>
      </div>
    );
  }

  if (MEDICAL_REF_SLUGS.has(slug)) {
    return (
      <div className="no-print bg-rose-50 border-b border-rose-200 px-4 py-2.5 text-rose-950">
        <div className="max-w-7xl mx-auto flex items-start sm:items-center gap-2.5 text-xs">
          <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5 sm:mt-0" />
          <p className="leading-snug">
            <strong>Contoh Format Referensi Administrasi Fasilitas Kesehatan:</strong> Dokumen medis hanya sah apabila diterbitkan dan ditandatangani oleh tenaga medis/rumah sakit atau unit PMI berwenang. Dilarang memalsukan surat keterangan medis.
          </p>
        </div>
      </div>
    );
  }

  return null;
}
