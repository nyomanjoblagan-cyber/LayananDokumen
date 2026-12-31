import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import {
  consumeRateLimit,
  escapeHtml,
  stripHeaderControlChars,
} from '@/lib/security-utils';

export const dynamic = 'force-dynamic';

const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export async function POST(request: Request) {
  try {
    const clientIp =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip')?.trim() ||
      'unknown';

    const rate = consumeRateLimit(`contact:${clientIp}`, 5, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Terlalu banyak permintaan. Silakan coba lagi beberapa menit lagi.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const apiKey = (process.env.RESEND_API_KEY || '').trim();
    if (!apiKey) {
      console.warn('[ContactAPI] RESEND_API_KEY belum dikonfigurasi pada environment.');
      return NextResponse.json(
        {
          error:
            'Layanan kirim langsung sedang menunggu konfigurasi server (RESEND_API_KEY). Gunakan tombol kirim via Gmail / Email di bawah.',
          missingConfig: true,
        },
        { status: 503 }
      );
    }

    const resend = new Resend(apiKey);
    const body = await request.json().catch(() => ({}));
    const {
      firstName,
      lastName,
      email,
      docName,
      orderId,
      topic,
      message,
      deviceInfo,
    } = body ?? {};

    const cleanEmail = stripHeaderControlChars(email).slice(0, 160);
    if (!EMAIL_REGEX.test(cleanEmail)) {
      return NextResponse.json({ error: 'Alamat email tidak valid.' }, { status: 400 });
    }

    const cleanMessage = typeof message === 'string' ? message.trim().slice(0, 5000) : '';
    if (!cleanMessage) {
      return NextResponse.json({ error: 'Pesan kendala wajib diisi.' }, { status: 400 });
    }

    const rawFullName =
      stripHeaderControlChars(`${firstName || ''} ${lastName || ''}`).slice(0, 120) ||
      'Pengguna LayananDokumen';
    const rawDoc = stripHeaderControlChars(docName).slice(0, 160) || '-';
    const rawOrderId = stripHeaderControlChars(orderId).slice(0, 120) || '-';
    const rawTopic = stripHeaderControlChars(topic).slice(0, 100) || 'Bantuan Umum';
    const rawDevice = stripHeaderControlChars(deviceInfo).slice(0, 120) || '-';

    const safeFullName = escapeHtml(rawFullName);
    const safeEmail = escapeHtml(cleanEmail);
    const safeDoc = escapeHtml(rawDoc);
    const safeOrderId = escapeHtml(rawOrderId);
    const safeTopic = escapeHtml(rawTopic);
    const safeDevice = escapeHtml(rawDevice);
    const safeMessage = escapeHtml(cleanMessage);

    const subjectSuffix = rawDoc !== '-' ? rawDoc : rawFullName;

    const { data, error } = await resend.emails.send({
      from: 'LayananDokumen.com <no-reply@personahub.net>',
      to: 'support@personahub.net',
      replyTo: cleanEmail,
      subject: `[LayananDokumen] ${rawTopic} - ${subjectSuffix}`.slice(0, 200),
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 24px; color: #1e293b; max-width: 600px; line-height: 1.6;">
          <div style="border-bottom: 2px solid #6366f1; padding-bottom: 12px; margin-bottom: 20px;">
            <span style="background: #e0e7ff; color: #3730a3; padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px;">LayananDokumen Support</span>
            <h2 style="color: #0f172a; margin: 8px 0 0 0; font-size: 20px;">Laporan / Pesan Pengguna Baru</h2>
          </div>

          <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px;">
            <tr>
              <td style="padding: 8px 0; width: 140px; color: #64748b;"><strong>Website Asal</strong></td>
              <td style="padding: 8px 0;">: <span style="background: #dcfce7; color: #166534; padding: 3px 8px; border-radius: 4px; font-weight: 700; font-size: 12px;">layanandokumen.com</span></td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #64748b;"><strong>Nama Pengguna</strong></td>
              <td style="padding: 8px 0; font-weight: 600; color: #0f172a;">: ${safeFullName}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #64748b;"><strong>Email Kontak</strong></td>
              <td style="padding: 8px 0;">: <a href="mailto:${safeEmail}" style="color: #4f46e5; text-decoration: none; font-weight: 600;">${safeEmail}</a></td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #64748b;"><strong>Jenis Surat</strong></td>
              <td style="padding: 8px 0; font-weight: 600; color: #0f172a;">: ${safeDoc}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #64748b;"><strong>Order ID</strong></td>
              <td style="padding: 8px 0; font-family: monospace; color: #0f172a;">: ${safeOrderId}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #64748b;"><strong>Topik Laporan</strong></td>
              <td style="padding: 8px 0;">: <span style="background: #f1f5f9; color: #334155; padding: 3px 8px; border-radius: 4px; font-weight: 600;">${safeTopic}</span></td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #64748b;"><strong>Perangkat</strong></td>
              <td style="padding: 8px 0; color: #475569;">: ${safeDevice}</td>
            </tr>
          </table>

          <div style="background: #f8fafc; border-left: 4px solid #6366f1; border-radius: 6px; padding: 16px; margin-top: 10px;">
            <p style="margin: 0 0 8px 0; font-size: 12px; font-weight: 700; color: #475569; text-transform: uppercase; letter-spacing: 0.5px;">Isi Laporan / Pesan:</p>
            <div style="font-size: 13.5px; color: #1e293b; white-space: pre-wrap;">${safeMessage}</div>
          </div>

          <p style="font-size: 11px; color: #94a3b8; margin-top: 24px; border-top: 1px solid #e2e8f0; padding-top: 12px;">
            Email ini dikirim otomatis oleh formulir bantuan LayananDokumen.com. Klik Reply di Zoho Mail untuk membalas langsung ke pengguna.
          </p>
        </div>
      `,
    });

    if (error) {
      console.error('[ContactAPI Resend Error]', error);
      return NextResponse.json(
        { error: error.message || 'Gagal mengirim email melalui server.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, data });
  } catch (err: unknown) {
    console.error('[ContactAPI Error]', err);
    const message = err instanceof Error ? err.message : 'Gagal memproses pesan';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
