'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import Script from 'next/script';
import {
  Printer,
  CheckCircle,
  Loader2,
  ShieldCheck,
  Lightbulb,
  AlertTriangle,
  RefreshCcw,
  X,
  FileText,
  FileCheck2,
  Sparkles,
} from 'lucide-react';
import ViralWatermark from './ViralWatermark';
import { TEMPLATES } from '@/data/templates';
import { exportPrintRootToDocx } from '@/lib/exportDocx';

interface PrintWrapperProps {
  documentName: string;
  price: number;
}

interface NoticeModalState {
  isOpen: boolean;
  type: 'retry' | 'error' | 'pending' | 'success';
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}

// Extend Window interface for Midtrans snap
declare global {
  interface Window {
    snap: any;
  }
}

export default function PrintWrapper({
  documentName,
  price,
}: PrintWrapperProps) {
  const [isPremium, setIsPremium] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || '';
  const [isOpen, setIsOpen] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);
  const [isRecovering, setIsRecovering] = useState(false);
  const [noticeModal, setNoticeModal] = useState<NoticeModalState | null>(null);
  const [mounted, setMounted] = useState(false);
  const autoCheckLockRef = useRef(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Dapatkan identifier dokumen yang stabil (berbasis slug URL jika ada, fallback ke documentName)
  const getDocKey = useCallback(() => {
    if (typeof window !== 'undefined') {
      const match = window.location.pathname.match(/\/tools\/([a-zA-Z0-9_-]+)/);
      if (match && match[1]) {
        return match[1];
      }
    }
    return documentName.toLowerCase().replace(/[^a-zA-Z0-9_-]/g, '_');
  }, [documentName]);

  // Harga resmi diambil dari Single Source of Truth (TEMPLATES) agar selalu sinkron dengan server
  const docKey = getDocKey();
  const effectivePrice =
    typeof TEMPLATES[docKey]?.price === 'number'
      ? Math.max(10000, TEMPLATES[docKey].price)
      : Math.max(10000, price);

  const getViralUrl = useCallback(() => {
    if (typeof window !== 'undefined') {
      const match = window.location.pathname.match(/\/tools\/([a-zA-Z0-9_-]+)/);
      if (match && match[1]) {
        return `https://www.layanandokumen.com/tools/${match[1]}`;
      }
    }
    return 'https://www.layanandokumen.com';
  }, []);

  const syncSavedSession = useCallback(async () => {
    try {
      const key = getDocKey();
      const primaryAuthKey = 'layanandokumen_auth_' + key;
      const legacyKey = 'layanandokumen_paid_' + key;

      try {
        localStorage.removeItem(legacyKey);
      } catch {}

      const rawAuth = localStorage.getItem(primaryAuthKey);
      if (rawAuth) {
        const authData = JSON.parse(rawAuth);
        if (
          authData.expiresAt &&
          Number(authData.expiresAt) > Date.now() &&
          typeof authData.token === 'string' &&
          typeof authData.order_id === 'string'
        ) {
          const verifyRes = await fetch(
            `/api/check-payment?order_id=${encodeURIComponent(authData.order_id)}&verify_token=${encodeURIComponent(authData.token)}`,
            { cache: 'no-store' }
          );
          if (verifyRes.ok) {
            const verifyJson = await verifyRes.json();
            if (verifyJson.verified === true) {
              setIsPremium(true);
            }
          } else if (verifyRes.status === 401) {
            localStorage.removeItem(primaryAuthKey);
            setIsPremium(false);
          }
        } else {
          localStorage.removeItem(primaryAuthKey);
        }
      }

      const primaryPendingKey = 'layanandokumen_pending_order_' + key;
      const legacyPendingKey =
        'layanandokumen_pending_order_' + documentName.replace(/\s+/g, '_');
      const savedPendingId =
        localStorage.getItem(primaryPendingKey) ||
        localStorage.getItem(legacyPendingKey);
      if (savedPendingId) {
        setPendingOrderId(savedPendingId);
      }
    } catch {
      // Abaikan error akses localStorage / jaringan
    }
  }, [documentName, getDocKey]);

  useEffect(() => {
    syncSavedSession();
  }, [syncSavedSession]);

  useEffect(() => {
    // 1. Keamanan Dasar: Paksa mode 'print-free' aktif jika belum premium (Cegah bypass Ctrl+P)
    if (!isPremium) {
      document.body.classList.add('print-free');
      document.body.classList.remove('print-premium');
    } else {
      document.body.classList.remove('print-free');
      document.body.classList.add('print-premium');
    }

    // 2. Keamanan Tambahan: Blokir klik kanan
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    // 3. Keamanan Tambahan: Blokir F12, Ctrl+Shift+I, Ctrl+U
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F12') e.preventDefault();
      if (
        (e.ctrlKey && e.shiftKey && ['I', 'i', 'J', 'j', 'C', 'c'].includes(e.key)) ||
        (e.ctrlKey && ['U', 'u'].includes(e.key))
      ) {
        e.preventDefault();
      }
    };

    window.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('keydown', handleKeyDown);

    const handleOpen = () => {
      syncSavedSession();
      setIsOpen(true);
    };
    window.addEventListener('open-print-modal', handleOpen);

    return () => {
      window.removeEventListener('open-print-modal', handleOpen);
      window.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isPremium, syncSavedSession]);

  const executePrint = useCallback((isPremiumPrint: boolean) => {
    if (isPremiumPrint) {
      document.body.classList.remove('print-free');
      document.body.classList.add('print-premium');
    } else {
      document.body.classList.remove('print-premium');
      document.body.classList.add('print-free');
    }

    window.print();
    setIsOpen(false);
  }, []);

  const activatePremiumSession = useCallback(
    (
      currentKey: string,
      checkData: { order_id: string; token: string; expiresAt: number },
      isRestore = false
    ) => {
      try {
        const sessionData = {
          order_id: checkData.order_id,
          token: checkData.token,
          expiresAt: checkData.expiresAt,
        };
        localStorage.setItem(
          'layanandokumen_auth_' + currentKey,
          JSON.stringify(sessionData)
        );
        localStorage.removeItem('layanandokumen_pending_order_' + currentKey);
        localStorage.removeItem(
          'layanandokumen_pending_order_' + documentName.replace(/\s+/g, '_')
        );
      } catch {}

      setPendingOrderId(null);
      setIsPremium(true);
      setNoticeModal({
        isOpen: true,
        type: 'success',
        title: isRestore ? 'Pemulihan Berhasil! 🎉' : 'Pembayaran Berhasil! 🎉',
        message:
          'Akses Paket Lengkap Anda aktif selama 24 jam ke depan. Pilih unduh file Word (.docx) agar bebas diedit, atau langsung cetak PDF bersih tanpa watermark.',
        actionLabel: '📝 Download File Word (.docx)',
        onAction: async () => {
          setNoticeModal(null);
          await exportPrintRootToDocx(documentName || currentKey);
        },
        secondaryLabel: '🖨️ Cetak / Simpan PDF Bersih',
        onSecondary: () => {
          setNoticeModal(null);
          executePrint(true);
        },
      });
    },
    [documentName, executePrint]
  );

  const openPendingAutoCheckModal = useCallback(
    (title = 'Menunggu Penyelesaian Pembayaran', explicitOrderId?: string) => {
      setNoticeModal({
        isOpen: true,
        type: 'pending',
        title,
        message:
          'Jika Anda baru saja scan QRIS atau berpindah ke aplikasi e-wallet/bank, sistem sedang mengecek status secara otomatis tiap beberapa detik dan akan langsung membuka akses begitu lunas.',
        actionLabel: '🔍 Periksa Sekarang',
        onAction: () => {
          handleRestorePayment(explicitOrderId);
        },
        secondaryLabel: 'Tutup',
        onSecondary: () => setNoticeModal(null),
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pendingOrderId]
  );

  // Auto-cek diam-diam saat modal cetak dibuka jika ada Order ID tertunda (langsung terbuka kalau ternyata sudah lunas)
  useEffect(() => {
    if (!isOpen || isPremium || !pendingOrderId) return;
    let cancelled = false;

    const silentCheckOnOpen = async () => {
      try {
        const res = await fetch(
          `/api/check-payment?order_id=${encodeURIComponent(pendingOrderId)}`,
          { cache: 'no-store' }
        );
        const data = await res.json();
        if (!cancelled && res.ok && data.status === 'success' && data.token) {
          activatePremiumSession(getDocKey(), data, true);
        }
      } catch {}
    };

    silentCheckOnOpen();
    return () => {
      cancelled = true;
    };
  }, [isOpen, isPremium, pendingOrderId, getDocKey, activatePremiumSession]);

  // Auto-polling tiap 4 detik + saat tab kembali aktif ketika modal Pending QRIS sedang tampil
  useEffect(() => {
    if (!noticeModal?.isOpen || noticeModal.type !== 'pending' || !pendingOrderId) {
      return;
    }

    let cancelled = false;
    let attempts = 0;
    const maxAttempts = 30; // ~2 menit pemantauan otomatis

    const pollStatus = async () => {
      if (cancelled || autoCheckLockRef.current || attempts >= maxAttempts) return;
      autoCheckLockRef.current = true;
      attempts += 1;

      try {
        const res = await fetch(
          `/api/check-payment?order_id=${encodeURIComponent(pendingOrderId)}`,
          { cache: 'no-store' }
        );
        const data = await res.json();
        if (cancelled) return;

        if (res.ok && data.status === 'success' && data.token) {
          activatePremiumSession(getDocKey(), data, false);
        } else if (res.ok && data.status === 'failed') {
          setNoticeModal({
            isOpen: true,
            type: 'error',
            title: 'Transaksi Belum Terselesaikan',
            message:
              'Sistem Midtrans melaporkan pembayaran kedaluwarsa atau dibatalkan. Anda dapat mencoba membuat pembayaran baru.',
            actionLabel: '🔄 Coba Bayar Lagi',
            onAction: () => {
              setNoticeModal(null);
              handleCetakBerbayar();
            },
            secondaryLabel: 'Tutup',
            onSecondary: () => setNoticeModal(null),
          });
        }
      } catch {
        // Biarkan interval berikutnya mencoba lagi dengan tenang
      } finally {
        autoCheckLockRef.current = false;
      }
    };

    const intervalId = setInterval(pollStatus, 4000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        pollStatus();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noticeModal?.isOpen, noticeModal?.type, pendingOrderId, getDocKey, activatePremiumSession]);

  const handleCetakGratis = () => {
    setIsPremium(false);
    executePrint(false);
  };

  const handleDownloadDocx = async () => {
    if (!isPremium) return;
    setIsExportingDocx(true);
    try {
      await exportPrintRootToDocx(documentName || getDocKey());
    } catch (err: any) {
      console.error('Export DOCX error:', err);
      setNoticeModal({
        isOpen: true,
        type: 'error',
        title: 'Gagal Membuat File Word (.docx)',
        message:
          'Terjadi kendala teknis saat menyusun file Word. Anda tetap dapat menggunakan opsi "Cetak / Simpan PDF Bersih" tanpa watermark.',
        actionLabel: '🖨️ Cetak / Simpan PDF Bersih',
        onAction: () => {
          setNoticeModal(null);
          executePrint(true);
        },
        secondaryLabel: 'Tutup',
        onSecondary: () => setNoticeModal(null),
      });
    } finally {
      setIsExportingDocx(false);
    }
  };

  const waitForSnapReady = async (): Promise<boolean> => {
    for (let i = 0; i < 15; i++) {
      if (typeof window !== 'undefined' && typeof window.snap?.pay === 'function') {
        return true;
      }
      await new Promise((r) => setTimeout(r, 200));
    }
    return false;
  };

  const handleCetakBerbayar = async () => {
    if (!clientKey) {
      setNoticeModal({
        isOpen: true,
        type: 'error',
        title: 'Gerbang Pembayaran Sedang Disiapkan',
        message:
          'Sistem pembayaran otomatis sedang dalam pemeliharaan berkala. Anda tetap dapat menggunakan opsi Cetak Draf Gratis ber-watermark sekarang juga.',
        actionLabel: '🖨️ Cetak Draf Gratis',
        onAction: () => {
          setNoticeModal(null);
          handleCetakGratis();
        },
        secondaryLabel: 'Tutup',
        onSecondary: () => setNoticeModal(null),
      });
      return;
    }

    if (isPremium) {
      executePrint(true);
      return;
    }

    setIsLoading(true);
    try {
      const currentKey = getDocKey();
      const res = await fetch('/api/get-snap-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentName,
          docKey: currentKey,
          price: effectivePrice,
        }),
      });

      const resData = await res.json();
      if (!res.ok) {
        throw new Error(
          resData.message || resData.error || 'Gerbang pembayaran sedang sibuk.'
        );
      }

      const snapReady = await waitForSnapReady();
      if (!snapReady) {
        throw new Error('Koneksi ke gerbang pembayaran belum siap, silakan klik sekali lagi.');
      }

      try {
        localStorage.setItem(
          'layanandokumen_pending_order_' + currentKey,
          resData.order_id
        );
        setPendingOrderId(resData.order_id);
      } catch {}

      window.snap.pay(resData.token, {
        onSuccess: async function (result: any) {
          console.log('Payment success:', result);
          const orderIdToVerify = result?.order_id || resData.order_id;

          for (let attempt = 0; attempt < 3; attempt++) {
            try {
              if (attempt > 0) {
                await new Promise((r) => setTimeout(r, 900));
              }
              const checkRes = await fetch(
                `/api/check-payment?order_id=${encodeURIComponent(orderIdToVerify)}`,
                { cache: 'no-store' }
              );
              const checkData = await checkRes.json();

              if (checkData.status === 'success' && checkData.token) {
                activatePremiumSession(currentKey, checkData, false);
                return;
              }
            } catch (e) {
              console.error('Verify token failed:', e);
            }
          }

          // Jika Midtrans belum selesai sinkronisasi saat callback, arahkan ke pemulihan terverifikasi server (dengan auto-polling)
          setPendingOrderId(orderIdToVerify);
          openPendingAutoCheckModal('Memverifikasi Pembayaran Anda...', orderIdToVerify);
        },
        onPending: function (result: any) {
          console.log('Payment pending:', result);
          const orderIdToCheck = result?.order_id || resData.order_id;
          setPendingOrderId(orderIdToCheck);
          openPendingAutoCheckModal('Menunggu Penyelesaian Pembayaran', orderIdToCheck);
        },
        onError: function (result: any) {
          console.log('Payment error:', result);
          setNoticeModal({
            isOpen: true,
            type: 'error',
            title: 'Pembayaran Belum Berhasil',
            message:
              'Transaksi belum terselesaikan atau dibatalkan. Anda dapat mencoba kembali dengan metode pembayaran instan seperti QRIS, GoPay, DANA, OVO, ShopeePay, atau Virtual Account.',
            actionLabel: '🔄 Coba Bayar Lagi',
            onAction: () => {
              setNoticeModal(null);
              handleCetakBerbayar();
            },
            secondaryLabel: 'Tutup',
            onSecondary: () => setNoticeModal(null),
          });
        },
        onClose: async function () {
          console.log('Payment popup closed');
          try {
            const checkRes = await fetch(
              `/api/check-payment?order_id=${encodeURIComponent(resData.order_id)}`,
              { cache: 'no-store' }
            );
            const checkData = await checkRes.json();
            if (checkRes.ok && checkData.status === 'success' && checkData.token) {
              activatePremiumSession(currentKey, checkData, false);
            } else if (checkRes.ok && checkData.status === 'pending') {
              setPendingOrderId(resData.order_id);
              openPendingAutoCheckModal('Memeriksa Pembayaran Anda...', resData.order_id);
            }
          } catch {}
        },
      });
    } catch (err: any) {
      console.error(err);
      setNoticeModal({
        isOpen: true,
        type: 'retry',
        title: 'Gerbang Pembayaran Sedang Antre',
        message:
          'Koneksi ke sistem transaksi sedang mengalami antrean sesaat. Silakan klik "Coba Bayar Lagi" atau gunakan opsi cetak draf gratis ber-watermark terlebih dahulu.',
        actionLabel: '🔄 Coba Bayar Lagi',
        onAction: () => {
          setNoticeModal(null);
          handleCetakBerbayar();
        },
        secondaryLabel: '🖨️ Cetak Draf Gratis Dulu',
        onSecondary: () => {
          setNoticeModal(null);
          handleCetakGratis();
        },
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRestorePayment = async (explicitOrderId?: string) => {
    const targetOrderId = explicitOrderId || pendingOrderId;
    if (!targetOrderId) return;
    setIsRecovering(true);
    try {
      const res = await fetch(
        `/api/check-payment?order_id=${encodeURIComponent(targetOrderId)}`,
        { cache: 'no-store' }
      );
      const data = await res.json();

      if (res.ok && data.status === 'success' && data.token) {
        activatePremiumSession(getDocKey(), data, true);
      } else if (data.status === 'pending') {
        openPendingAutoCheckModal('Pembayaran Masih Tertunda');
      } else {
        setNoticeModal({
          isOpen: true,
          type: 'error',
          title: 'Status Belum Terverifikasi',
          message:
            'Sistem Midtrans melaporkan transaksi belum selesai atau kedaluwarsa. Anda dapat membuat transaksi pembayaran baru.',
          actionLabel: '🔄 Buat Pembayaran Baru',
          onAction: () => {
            setNoticeModal(null);
            handleCetakBerbayar();
          },
          secondaryLabel: 'Tutup',
          onSecondary: () => setNoticeModal(null),
        });
      }
    } catch {
      setNoticeModal({
        isOpen: true,
        type: 'error',
        title: 'Gangguan Pemulihan',
        message:
          'Terjadi kendala saat memeriksa status pembayaran ke server. Silakan coba kembali dalam beberapa saat.',
        actionLabel: 'Coba Lagi',
        onAction: () => {
          handleRestorePayment();
        },
        secondaryLabel: 'Tutup',
        onSecondary: () => setNoticeModal(null),
      });
    } finally {
      setIsRecovering(false);
    }
  };

  const getSupportUrl = (issue?: string) => {
    const params = new URLSearchParams({ doc: getDocKey() });
    if (pendingOrderId) params.set('order_id', pendingOrderId);
    if (issue) params.set('issue', issue);
    return `/bantuan?${params.toString()}`;
  };

  return (
    <>
      {!isPremium && <ViralWatermark url={getViralUrl()} />}

      {/* Script Snap Midtrans */}
      <Script
        src={
          process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === 'true' ||
          (clientKey && !clientKey.startsWith('SB-'))
            ? 'https://app.midtrans.com/snap/snap.js'
            : 'https://app.sandbox.midtrans.com/snap/snap.js'
        }
        data-client-key={clientKey}
        strategy="afterInteractive"
      />

      {/* MODAL PILIHAN CETAK & DOWNLOAD WORD (Portal agar selalu tampil di mobile & desktop) */}
      {mounted &&
        isOpen &&
        createPortal(
          <div
            id="print-modal-overlay"
            className="no-print print:hidden fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto"
          >
          <div className="bg-white rounded-2xl shadow-2xl p-5 sm:p-6 w-full max-w-2xl relative animate-in zoom-in-95 duration-200 my-auto">
            <button
              onClick={() => setIsOpen(false)}
              aria-label="Tutup modal"
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-full w-8 h-8 flex items-center justify-center transition-colors"
            >
              ✕
            </button>

            <div className="text-center mb-5 mt-1">
              <h3 className="font-black text-slate-800 text-lg uppercase tracking-tight mb-1">
                Opsi Cetak &amp; Download Dokumen
              </h3>
              <p className="text-slate-500 text-xs sm:text-sm">
                Pilih draf gratis atau paket lengkap bersih siap pakai &amp; bisa diedit di Word.
              </p>
            </div>

            <div className="mb-5 p-3 bg-amber-50 border border-amber-200 rounded-xl text-left flex items-start gap-3">
              <div className="mt-0.5 text-amber-500 shrink-0">
                <Lightbulb size={18} />
              </div>
              <p className="text-xs text-amber-900 leading-relaxed">
                <strong>Tips Cetak PDF Rapi:</strong> Hilangkan centang{' '}
                <strong>&quot;Headers and footers&quot;</strong> di menu print browser agar tanggal/URL browser tidak tercetak di pinggir kertas.
              </p>
            </div>

            {isPremium ? (
              /* MODE SUDAH BAYAR (AKTIF 24 JAM) */
              <div className="border-2 border-emerald-500 rounded-2xl bg-emerald-50/60 p-5 sm:p-6 text-center space-y-4">
                <div className="inline-flex items-center gap-1.5 bg-emerald-600 text-white text-[11px] font-bold px-3 py-1 rounded-full">
                  <CheckCircle size={14} /> PAKET LENGKAP AKTIF (GARANSI REVISI 24 JAM)
                </div>
                <p className="text-xs sm:text-sm text-slate-700">
                  Anda bebas mengedit data, mencetak PDF bersih tanpa watermark, serta mengunduh file Microsoft Word (`.docx`) dokumen ini berkali-kali.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => executePrint(true)}
                    className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 transition active:scale-[0.98]"
                  >
                    <Printer size={18} />
                    <span>Cetak / Simpan PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadDocx}
                    disabled={isExportingDocx}
                    className="py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm shadow-lg shadow-slate-900/20 flex items-center justify-center gap-2 transition active:scale-[0.98] disabled:opacity-70"
                  >
                    {isExportingDocx ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        <span>Menyiapkan Word...</span>
                      </>
                    ) : (
                      <>
                        <FileText size={18} className="text-sky-400" />
                        <span>Download Word (.docx)</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              /* MODE PILIHAN GRATIS VS BERBAYAR */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                {/* Opsi 1: Gratis (Watermark Draf) */}
                <button
                  type="button"
                  onClick={handleCetakGratis}
                  className="group relative flex flex-col items-center p-5 border-2 border-slate-200 rounded-xl hover:border-slate-400 hover:bg-slate-50 transition-all text-left"
                >
                  <div className="w-11 h-11 bg-slate-100 text-slate-500 rounded-full flex items-center justify-center mb-3 group-hover:bg-slate-200 transition-colors">
                    <Printer size={22} />
                  </div>
                  <h4 className="font-bold text-slate-800 mb-1 text-center text-sm sm:text-base">
                    Cetak Draf Gratis
                  </h4>
                  <p className="text-xs text-slate-500 text-center mb-3 leading-relaxed">
                    Cetak PDF dengan watermark <strong>&quot;DRAF GRATIS&quot;</strong> di setiap halaman. Tidak termasuk file Word.
                  </p>
                  <ul className="text-[11px] text-slate-500 space-y-1 mb-4 w-full px-1">
                    <li>• PDF ber-watermark + QR draf</li>
                    <li className="text-slate-400 line-through">• File Microsoft Word (.docx)</li>
                  </ul>
                  <span className="mt-auto font-black text-slate-500 bg-slate-100 px-4 py-1.5 rounded-full text-xs">
                    Rp 0 (Gratis)
                  </span>
                </button>

                {/* Opsi 2: Paket Lengkap (PDF Bersih + Word .docx) */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => !isLoading && handleCetakBerbayar()}
                  onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && !isLoading) {
                      e.preventDefault();
                      handleCetakBerbayar();
                    }
                  }}
                  className={`group relative flex flex-col items-center p-5 border-2 border-emerald-500 rounded-xl bg-gradient-to-b from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-700 transition-all text-left cursor-pointer shadow-lg shadow-emerald-600/20 ${
                    isLoading ? 'opacity-80 cursor-wait' : ''
                  }`}
                >
                  <span className="absolute -top-2.5 right-3 bg-amber-400 text-slate-950 text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow flex items-center gap-1">
                    <Sparkles size={10} /> Paket Lengkap
                  </span>

                  <div className="w-11 h-11 bg-white text-emerald-600 rounded-full flex items-center justify-center mb-3 shadow-sm">
                    <FileCheck2 size={22} />
                  </div>
                  <h4 className="font-bold text-white mb-1 text-center text-sm sm:text-base">
                    PDF Bersih + Word (.docx)
                  </h4>
                  <ul className="text-[11px] text-emerald-50 space-y-1.5 mb-3 w-full px-1">
                    <li className="flex items-start gap-1.5">
                      <CheckCircle size={13} className="text-emerald-200 shrink-0 mt-0.5" />
                      <span>
                        <strong>PDF Siap Pakai</strong> (Tanpa Watermark &amp; QR)
                      </span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <CheckCircle size={13} className="text-emerald-200 shrink-0 mt-0.5" />
                      <span>
                        <strong>Bonus File Word (.docx)</strong> bebas edit di MS Word
                      </span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <CheckCircle size={13} className="text-emerald-200 shrink-0 mt-0.5" />
                      <span>
                        <strong>Garansi Revisi 24 Jam</strong> cetak/unduh ulang
                      </span>
                    </li>
                  </ul>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowTerms(!showTerms);
                    }}
                    className="text-[10px] text-emerald-200 underline hover:text-white mb-3 transition-colors"
                  >
                    {showTerms ? 'Tutup S&K Garansi' : 'Pelajari S&K Garansi'}
                  </button>

                  <div className="mt-auto w-full text-center">
                    <span className="inline-flex items-center justify-center gap-2 font-black text-emerald-950 bg-white group-hover:bg-amber-300 px-5 py-2 rounded-full text-sm shadow transition-colors">
                      {isLoading ? (
                        <>
                          <Loader2 size={16} className="animate-spin" /> Memproses...
                        </>
                      ) : (
                        `Bayar Rp ${effectivePrice.toLocaleString('id-ID')}`
                      )}
                    </span>
                    <p className="text-[9px] text-emerald-200 mt-1.5">
                      QRIS • GoPay • DANA • OVO • Virtual Account
                    </p>
                  </div>
                </div>
              </div>
            )}

            {pendingOrderId && !isPremium && (
              <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-xl text-center flex flex-col items-center gap-2 animate-in slide-in-from-top-2 duration-200">
                <span className="text-xs text-blue-700">
                  Sudah bayar tapi gagal cetak/unduh karena tab tertutup?
                </span>
                <button
                  type="button"
                  onClick={() => handleRestorePayment()}
                  disabled={isRecovering}
                  className="text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 rounded-full transition-colors flex items-center gap-2 disabled:opacity-70"
                >
                  {isRecovering ? <Loader2 size={14} className="animate-spin" /> : null}
                  Pulihkan Pembayaran
                </button>
              </div>
            )}

            {showTerms && (
              <div className="mt-4 p-4 bg-slate-50 rounded-xl border border-slate-200 text-left text-sm animate-in slide-in-from-top-2 duration-200">
                <h4 className="font-bold text-slate-800 mb-2 flex items-center gap-2 text-xs sm:text-sm">
                  <ShieldCheck size={16} className="text-emerald-500" /> Syarat &amp; Ketentuan Garansi Revisi 24 Jam
                </h4>
                <ul className="list-disc pl-5 space-y-1 text-slate-600 text-[11px] leading-relaxed">
                  <li>
                    Akses berlaku <strong>24 jam penuh</strong> sejak pembayaran berhasil terverifikasi.
                  </li>
                  <li>
                    Wajib menggunakan <strong>perangkat dan browser yang sama</strong> (jangan menghapus riwayat/cache).
                  </li>
                  <li>
                    Selama sesi aktif, Anda bebas mengedit isi formulir lalu mencetak PDF bersih maupun mengunduh ulang file Word (`.docx`) tanpa biaya tambahan.
                  </li>
                </ul>
              </div>
            )}

            <div className="mt-4 pt-3 border-t border-slate-100 text-center text-[11px] text-slate-500">
              Format surat bermasalah atau kendala pembayaran?{' '}
              <a
                href={getSupportUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-600 font-semibold hover:underline"
              >
                Lapor ke support@personahub.net
              </a>
            </div>
          </div>
        </div>,
          document.body
        )}

      {/* MODAL PEMBERITAHUAN MODERN (Portal) */}
      {mounted &&
        noticeModal &&
        noticeModal.isOpen &&
        createPortal(
          <div
            id="notice-modal-overlay"
            className="no-print print:hidden fixed inset-0 z-[100000] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-200"
          >
          <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-8 w-full max-w-md relative border border-slate-100 text-center animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setNoticeModal(null)}
              aria-label="Tutup pemberitahuan"
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-full w-8 h-8 flex items-center justify-center transition"
            >
              <X size={16} />
            </button>

            <div className="mx-auto mb-4 flex items-center justify-center">
              {noticeModal.type === 'retry' && (
                <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200/80 flex items-center justify-center shadow-lg shadow-amber-500/10 relative">
                  <RefreshCcw size={28} className="text-amber-500" />
                  <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-amber-500 rounded-full border-2 border-white animate-ping"></span>
                </div>
              )}
              {noticeModal.type === 'error' && (
                <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200/80 flex items-center justify-center shadow-lg shadow-rose-500/10">
                  <AlertTriangle size={28} />
                </div>
              )}
              {noticeModal.type === 'pending' && (
                <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 border border-blue-200/80 flex items-center justify-center shadow-lg shadow-blue-500/10">
                  <Loader2 size={28} className="animate-spin text-blue-500" />
                </div>
              )}
              {noticeModal.type === 'success' && (
                <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200/80 flex items-center justify-center shadow-lg shadow-emerald-500/10">
                  <CheckCircle size={28} className="text-emerald-500" />
                </div>
              )}
            </div>

            <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight mb-2">
              {noticeModal.title}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-6 whitespace-pre-line">
              {noticeModal.message}
            </p>

            <div className="space-y-2">
              {noticeModal.actionLabel && (
                <button
                  type="button"
                  onClick={noticeModal.onAction}
                  className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm shadow-lg shadow-emerald-600/25 transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
                >
                  {noticeModal.actionLabel}
                </button>
              )}
              {noticeModal.secondaryLabel && (
                <button
                  type="button"
                  onClick={noticeModal.onSecondary}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition active:scale-[0.98]"
                >
                  {noticeModal.secondaryLabel}
                </button>
              )}
              {noticeModal.type !== 'success' && (
                <div className="pt-2 text-[11px] text-slate-500">
                  Butuh bantuan?{' '}
                  <a
                    href={getSupportUrl('payment')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-600 font-semibold hover:underline"
                  >
                    Hubungi support@personahub.net
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>,
          document.body
        )}

      {/* GLOBAL PRINT STYLES UNTUK NATIVE WINDOW PRINT */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          html, body, main, #print-only-root {
            height: auto !important;
            min-height: 100% !important;
            overflow: visible !important;
            max-height: none !important;
          }
          #print-only-root {
            display: block !important;
          }

          #print-modal-overlay, #notice-modal-overlay {
            display: none !important;
          }
          
          .no-print { display: none !important; }
          .page-break { page-break-after: always !important; break-after: page !important; }
        }
      ` }} />
    </>
  );
}
