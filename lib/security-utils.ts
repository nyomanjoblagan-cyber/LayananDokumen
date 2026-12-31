const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/**
 * Meng-escape karakter khusus HTML agar input user tidak dapat menyisipkan markup/script ke email.
 */
export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch] || ch);
}

/**
 * Menghapus karakter kontrol CR/LF untuk mencegah email header/subject injection.
 */
export function stripHeaderControlChars(value: unknown): string {
  return String(value ?? '')
    .replace(/[\r\n\u0000-\u001f\u007f]+/g, ' ')
    .trim();
}

const rateLimitStore = new Map<string, number[]>();

/**
 * Pembatas laju (sliding window) sederhana di memori server untuk mencegah spam formulir kontak.
 */
export function consumeRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  now = Date.now()
): { allowed: boolean; retryAfterSeconds: number } {
  if (rateLimitStore.size > 2000) {
    for (const [k, stamps] of rateLimitStore.entries()) {
      const fresh = stamps.filter((t) => now - t < windowMs);
      if (fresh.length === 0) rateLimitStore.delete(k);
      else rateLimitStore.set(k, fresh);
    }
  }

  const prev = rateLimitStore.get(key) || [];
  const active = prev.filter((t) => now - t < windowMs);

  if (active.length >= maxRequests) {
    const oldest = active[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    rateLimitStore.set(key, active);
    return { allowed: false, retryAfterSeconds };
  }

  active.push(now);
  rateLimitStore.set(key, active);
  return { allowed: true, retryAfterSeconds: 0 };
}
