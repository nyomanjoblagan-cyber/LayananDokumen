'use client';

import React, { useEffect, useState } from 'react';
import {
  Send,
  MapPin,
  Mail,
  MessageSquare,
  CheckCircle2,
  Loader2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';

const SUPPORT_EMAIL = 'support@personahub.net';

const TOPIC_OPTIONS = [
  'Format / Tampilan Surat Rusak',
  'Salah Ketik / Revisi Isi Pasal',
  'Kendala Pembayaran / Order ID',
  'Kendala Download PDF / Word (.docx)',
  'Usul Template Surat Baru',
  'Lainnya (Tuliskan Sendiri)',
] as const;

interface ContactSupportSectionProps {
  compact?: boolean;
}

/**
 * Komponen formulir bantuan & laporan kendala LayananDokumen bergaya PersonaHub HR.
 * Pada mode `compact` (di dalam /legalitas), disusun memanjang penuh agar tidak berdesakan dengan sidebar.
 */
export default function ContactSupportSection({ compact = false }: ContactSupportSectionProps) {
  const searchParams = useSearchParams();
  const docParam = searchParams.get('doc') || '';
  const orderIdParam = searchParams.get('order_id') || '';
  const issueParam = searchParams.get('issue') || '';

  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showFallbackActions, setShowFallbackActions] = useState(false);
  const [customTopic, setCustomTopic] = useState('');
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    docName: '',
    orderId: '',
    topic: TOPIC_OPTIONS[0] as string,
    message: '',
  });

  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      docName: docParam || prev.docName,
      orderId: orderIdParam || prev.orderId,
      topic: issueParam === 'payment' ? 'Kendala Pembayaran / Order ID' : prev.topic,
    }));
  }, [docParam, orderIdParam, issueParam]);

  const resolvedTopic =
    formData.topic === 'Lainnya (Tuliskan Sendiri)'
      ? customTopic.trim() || 'Lainnya'
      : formData.topic;

  const getFallbackMailLinks = () => {
    const subject = `[LayananDokumen] ${resolvedTopic}${
      formData.docName.trim() ? ` - ${formData.docName.trim()}` : ''
    }`;
    const body = [
      `Nama     : ${`${formData.firstName} ${formData.lastName}`.trim() || '-'}`,
      `Email    : ${formData.email.trim() || '-'}`,
      `Surat    : ${formData.docName.trim() || '-'}`,
      `Order ID : ${formData.orderId.trim() || '-'}`,
      '',
      'Detail Pesan:',
      formData.message.trim() || '-',
    ].join('\n');

    return {
      mailtoHref: `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
      gmailHref: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(SUPPORT_EMAIL)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);
    setShowFallbackActions(false);

    try {
      const deviceInfo =
        typeof window !== 'undefined'
          ? `${window.innerWidth < 768 ? 'Mobile' : 'Desktop'} (${window.innerWidth}px)`
          : '-';

      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          topic: resolvedTopic,
          deviceInfo,
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.error) {
        if (res.status === 503 || json.missingConfig) {
          setShowFallbackActions(true);
        }
        throw new Error(json.error || 'Terjadi kesalahan saat mengirim pesan.');
      }

      setSubmitted(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal mengirim pesan.';
      setErrorMsg(msg);
      setShowFallbackActions(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const fallbackLinks = getFallbackMailLinks();

  const renderFormBody = () =>
    submitted ? (
      <div className="py-10 text-center space-y-3">
        <div className="w-12 h-12 mx-auto rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <h3 className="text-base font-bold text-slate-900">Pesan Berhasil Terkirim!</h3>
        <p className="text-slate-500 text-xs max-w-sm mx-auto leading-relaxed">
          Terima kasih telah menghubungi LayananDokumen. Laporan Anda telah diteruskan ke{' '}
          <strong>{SUPPORT_EMAIL}</strong> dan akan ditinjau tim kami dalam 1x24 jam kerja.
        </p>
        <button
          type="button"
          onClick={() => {
            setSubmitted(false);
            setFormData((prev) => ({ ...prev, message: '' }));
          }}
          className="mt-3 px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          Kirim Pesan Lainnya
        </button>
      </div>
    ) : (
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs space-y-2">
            <div className="flex items-start gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
            {showFallbackActions && (
              <div className="flex flex-wrap gap-2 pl-6 pt-1">
                <a
                  href={fallbackLinks.gmailHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-rose-200 text-rose-700 font-bold hover:bg-rose-100 transition-colors"
                >
                  Kirim via Gmail Web <ExternalLink size={11} />
                </a>
                <a
                  href={fallbackLinks.mailtoHref}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-rose-200 text-rose-700 font-bold hover:bg-rose-100 transition-colors"
                >
                  Buka Aplikasi Email
                </a>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">Nama Depan</label>
            <input
              type="text"
              required
              value={formData.firstName}
              onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
              className="w-full h-10 px-3.5 rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all text-slate-900 text-xs sm:text-[13px]"
              placeholder="Budi"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">Nama Belakang</label>
            <input
              type="text"
              value={formData.lastName}
              onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
              className="w-full h-10 px-3.5 rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all text-slate-900 text-xs sm:text-[13px]"
              placeholder="Santoso"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-700">Email Balasan</label>
          <input
            type="email"
            required
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            className="w-full h-10 px-3.5 rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all text-slate-900 text-xs sm:text-[13px]"
            placeholder="nama@email.com"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Jenis Surat (Opsional)
            </label>
            <input
              type="text"
              value={formData.docName}
              onChange={(e) => setFormData({ ...formData, docName: e.target.value })}
              className="w-full h-10 px-3.5 rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all text-slate-900 text-xs sm:text-[13px]"
              placeholder="Contoh: hutang-piutang"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Order ID (Opsional)
            </label>
            <input
              type="text"
              value={formData.orderId}
              onChange={(e) => setFormData({ ...formData, orderId: e.target.value })}
              className="w-full h-10 px-3.5 rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all text-slate-900 font-mono text-xs sm:text-[13px]"
              placeholder="LD-179843..."
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-700">Topik Laporan</label>
          <select
            value={formData.topic}
            onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
            className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all text-slate-900 text-xs sm:text-[13px]"
          >
            {TOPIC_OPTIONS.map((topic) => (
              <option key={topic} value={topic}>
                {topic}
              </option>
            ))}
          </select>

          {formData.topic === 'Lainnya (Tuliskan Sendiri)' && (
            <div className="pt-2">
              <input
                type="text"
                required
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                className="w-full h-10 px-3.5 rounded-lg border border-indigo-400/60 bg-indigo-50/40 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all text-slate-900 text-xs sm:text-[13px]"
                placeholder="Tuliskan topik spesifik Anda di sini..."
              />
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-700">
            Pesan / Detail Kendala
          </label>
          <textarea
            rows={4}
            required
            value={formData.message}
            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
            className="w-full p-3 rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all resize-none text-slate-900 text-xs sm:text-[13px]"
            placeholder="Ceritakan surat mana yang bermasalah, bagian yang salah ketik, atau kendala transaksi Anda..."
          ></textarea>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white w-full h-10 rounded-lg font-semibold text-xs sm:text-[13px] transition-colors flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Mengirim...</span>
            </>
          ) : (
            <>
              <Send className="w-3.5 h-3.5" />
              <span>Kirim Pesan</span>
            </>
          )}
        </button>
      </form>
    );

  // Mode di dalam /legalitas: susun info atas + form full-width agar tidak sempit/menumpuk
  if (compact) {
    return (
      <div className="w-full space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0 text-indigo-600">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <div className="font-semibold text-slate-900 text-xs">Basis Operasional</div>
                <div className="text-slate-600 text-xs">Tabanan, Bali · Seluruh Indonesia</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0 text-indigo-600">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <div className="font-semibold text-slate-900 text-xs">Email Dukungan</div>
                <a
                  href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('[LayananDokumen] Bantuan & Laporan Pengguna')}`}
                  className="text-xs font-medium text-indigo-600 hover:underline break-all"
                >
                  {SUPPORT_EMAIL}
                </a>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-slate-900 to-indigo-950 rounded-xl p-4 text-white border border-indigo-500/20 flex flex-col justify-center">
            <div className="flex items-center gap-2 mb-1.5">
              <MessageSquare className="w-4 h-4 text-indigo-400 shrink-0" />
              <span className="font-bold text-xs sm:text-sm">Penanganan Cepat &amp; Garansi</span>
            </div>
            <p className="text-slate-300 text-[11.5px] leading-relaxed">
              Kendala format surat, ekspor Word (.docx), atau verifikasi Order ID dikirim langsung ke inbox kami. Respon maksimal 1x24 jam kerja.
            </p>
          </div>
        </div>

        <div className="pt-2">{renderFormBody()}</div>
      </div>
    );
  }

  // Mode halaman penuh (/bantuan): layout 2 kolom luas bergaya PersonaHub HR
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-12 pb-20">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-2.5">
          Mari Mulai Berdiskusi
        </h1>
        <p className="text-slate-600 text-xs sm:text-[13.5px] leading-relaxed max-w-lg mx-auto font-normal">
          Menemukan format surat yang rusak, salah ketik pasal, kendala unduh PDF/Word, atau butuh bantuan verifikasi Order ID? Tim support kami siap membantu.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Kolom Kiri - Informasi Kontak & Kartu Gelap */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white/90 backdrop-blur-md rounded-2xl p-6 border border-slate-200/80 shadow-sm">
            <h3 className="font-bold text-sm sm:text-base text-slate-900 mb-5">
              Informasi Kontak
            </h3>

            <div className="space-y-5">
              <div className="flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0 text-indigo-600">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900 text-xs mb-0.5">
                    Basis Operasional
                  </h4>
                  <p className="text-slate-600 text-xs leading-relaxed">
                    Tabanan, Bali
                    <br />
                    <span className="text-[11px] text-slate-500">
                      Melayani Pengguna Seluruh Indonesia
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0 text-indigo-600">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900 text-xs mb-0.5">
                    Email Dukungan
                  </h4>
                  <p className="text-xs leading-relaxed">
                    <a
                      href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('[LayananDokumen] Bantuan & Laporan Pengguna')}`}
                      className="font-medium text-indigo-600 hover:underline"
                    >
                      {SUPPORT_EMAIL}
                    </a>
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-slate-900 to-indigo-950 rounded-2xl p-6 text-white shadow-lg border border-indigo-500/20">
            <MessageSquare className="w-6 h-6 text-indigo-400 mb-3" />
            <h3 className="font-bold text-sm sm:text-base mb-1.5">
              Penanganan Cepat &amp; Garansi Revisi
            </h3>
            <p className="text-slate-300 text-[11.5px] sm:text-xs leading-relaxed font-normal">
              Laporan terkait format dokumen, file Word (.docx), atau kendala pembayaran akan langsung diterima tim kami di <strong>{SUPPORT_EMAIL}</strong>. Cantumkan nama surat &amp; Order ID agar pengecekan lebih cepat.
            </p>
          </div>
        </div>

        {/* Kolom Kanan - Form Kirim Pesan */}
        <div className="lg:col-span-7">
          <div className="bg-white/95 backdrop-blur-md rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-sm">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-6">
              Kirim Pesan ke Tim Kami
            </h2>
            {renderFormBody()}
          </div>
        </div>
      </div>
    </div>
  );
}
