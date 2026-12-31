import { NextResponse } from 'next/server';
import crypto from 'crypto';

export async function POST(request: Request) {
  try {
    const serverKey = process.env.MIDTRANS_SERVER_KEY;
    if (!serverKey) {
      return NextResponse.json({ error: 'Server key is missing' }, { status: 500 });
    }

    const data = await request.json();
    const orderId = typeof data?.order_id === 'string' ? data.order_id : '';
    const statusCode = typeof data?.status_code === 'string' ? data.status_code : String(data?.status_code ?? '');
    const grossAmount = typeof data?.gross_amount === 'string' ? data.gross_amount : String(data?.gross_amount ?? '');
    const signatureKey = typeof data?.signature_key === 'string' ? data.signature_key : '';

    if (!orderId || !statusCode || !grossAmount || !signatureKey) {
      return NextResponse.json({ error: 'Invalid notification payload' }, { status: 400 });
    }

    const expectedSignature = crypto
      .createHash('sha512')
      .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
      .digest('hex');

    if (
      signatureKey.length !== expectedSignature.length ||
      !crypto.timingSafeEqual(Buffer.from(signatureKey), Buffer.from(expectedSignature))
    ) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    // Pastikan ini adalah transaksi dari LayananDokumen (awalan LD-)
    if (orderId.startsWith('LD-')) {
      console.log('✅ Webhook Midtrans (LayananDokumen):', orderId, 'Status:', data.transaction_status);
      return NextResponse.json({ status: 'success', message: 'Notification acknowledged' }, { status: 200 });
    }

    // Jika masuk transaksi dari web lain (karena dicampur di dashboard Midtrans)
    return NextResponse.json({ status: 'ignored', message: 'Order ID is not for LayananDokumen' }, { status: 200 });
  } catch (error: any) {
    console.error('❌ Webhook Error:', error?.message || error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
