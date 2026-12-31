export interface ToolFaqItem {
  question: string;
  answer: string;
}

/**
 * Menyusun daftar Tanya Jawab (FAQ) konsisten untuk ditampilkan di halaman tool sekaligus skema JSON-LD FAQPage.
 */
export function buildToolFaqItems(params: {
  title: string;
  category?: string;
  price?: number;
}): ToolFaqItem[] {
  const formattedPrice = Math.max(10000, params.price || 10000).toLocaleString('id-ID');
  const title = params.title || 'dokumen ini';

  return [
    {
      question: `Apakah ${title} tersedia dalam format PDF dan Microsoft Word (.docx)?`,
      answer: `Ya. Anda dapat mencetak atau menyimpan draf PDF secara gratis dengan watermark draf, atau memilih Paket Lengkap sebesar Rp ${formattedPrice} untuk mendapatkan PDF bersih tanpa watermark sekaligus file Microsoft Word (.docx) yang siap diedit.`,
    },
    {
      question: `Apakah data pribadi yang saya ketik di formulir ${title} aman?`,
      answer:
        'Aman. Seluruh pengisian formulir, pratinjau surat, hingga penyusunan file PDF maupun Word (.docx) diproses secara lokal di browser perangkat Anda (client-side) tanpa login dan tidak disimpan di database kami.',
    },
    {
      question: 'Bagaimana jika ada salah ketik setelah saya membayar Paket Lengkap?',
      answer:
        'Setiap pembayaran dilindungi Garansi Revisi 24 Jam di perangkat dan browser yang sama. Anda bebas mengubah isi formulir lalu mencetak ulang PDF bersih maupun mengunduh ulang file Word (.docx) tanpa biaya tambahan.',
    },
    {
      question: `Apakah hasil draf ${title} ini dapat langsung digunakan secara resmi?`,
      answer:
        'Draf disusun mengikuti struktur baku administrasi dan hukum di Indonesia. Untuk dokumen berkekuatan hukum atau administrasi instansi/desa/RT-RW, pastikan isi telah diperiksa ulang, ditandatangani para pihak atau pejabat berwenang, serta dibubuhi meterai bila dipersyaratkan.',
    },
  ];
}
