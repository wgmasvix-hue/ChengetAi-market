import { NextRequest, NextResponse } from 'next/server';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function POST(request: NextRequest) {
  if (!url || !anonKey) return NextResponse.json({ error: 'Phone sign-in is not configured yet.' }, { status: 503 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.phone !== 'string' || !/^\+[1-9]\d{7,14}$/.test(body.phone.trim())) return NextResponse.json({ error: 'Enter your phone number in international format, for example +263…' }, { status: 400 });
  const isVerify = typeof body.token === 'string' && body.token.trim().length > 0;
  const endpoint = isVerify ? `${url}/auth/v1/verify` : `${url}/auth/v1/otp`;
  const payload = isVerify ? { phone: body.phone.trim(), token: body.token.trim(), type: 'sms' } : { phone: body.phone.trim(), channel: 'sms', create_user: true };
  const response = await fetch(endpoint, { method: 'POST', headers: { apikey: anonKey, 'content-type': 'application/json' }, body: JSON.stringify(payload), cache: 'no-store' });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) return NextResponse.json({ error: data.msg || data.message || data.error_description || 'Phone verification failed. Check the number and try again.' }, { status: response.status });
  return NextResponse.json(isVerify ? { access_token: data.access_token, refresh_token: data.refresh_token, user: data.user } : { sent: true });
}
