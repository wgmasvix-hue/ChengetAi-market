import { NextRequest, NextResponse } from 'next/server';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function POST(request: NextRequest) {
  if (!url || !anonKey) return NextResponse.json({ error: 'Business submissions are not configured yet.' }, { status: 503 });
  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) return NextResponse.json({ error: 'Sign in with your verified phone number first.' }, { status: 401 });
  const token = authorization.slice(7);
  const auth = await fetch(`${url}/auth/v1/user`, { headers: { apikey: anonKey, authorization: `Bearer ${token}` }, cache: 'no-store' });
  if (!auth.ok) return NextResponse.json({ error: 'Your session is invalid or expired. Please verify your phone again.' }, { status: 401 });
  const user = await auth.json();
  const body = await request.json().catch(() => null);
  if (!body || typeof body.name !== 'string' || body.name.trim().length < 2 || typeof body.category !== 'string' || typeof body.area !== 'string') {
    return NextResponse.json({ error: 'Business name, category and neighbourhood are required.' }, { status: 400 });
  }
  if (!user?.phone_confirmed_at) return NextResponse.json({ error: 'Sign in with your verified phone number first.' }, { status: 401 });
  const optional = (value: unknown, limit: number) => typeof value === 'string' && value.trim() ? value.trim().slice(0, limit) : null;
  const phone = optional(body.phone, 30);
  if (phone && !/^\+[1-9]\d{7,14}$/.test(phone)) return NextResponse.json({ error: 'Check the business phone number, for example 0771234567.' }, { status: 400 });
  const slug = body.name.trim().toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0,80) + '-' + crypto.randomUUID().slice(0,8);
  const result = await fetch(`${url}/rest/v1/business_profiles`, {
    method: 'POST',
    headers: { apikey: anonKey, authorization: `Bearer ${token}`, 'content-type': 'application/json', prefer: 'return=representation' },
    body: JSON.stringify({ slug, name: body.name.trim(), category: body.category, description: optional(body.description, 3000), phone, area: body.area, landmark: optional(body.landmark, 180), created_by: user.id }),
    cache: 'no-store',
  });
  const data = await result.json().catch(() => ({}));
  if (data.code === '23505') return NextResponse.json({ error: 'You have already suggested this business. It is waiting for review.' }, { status: 409 });
  if (!result.ok) return NextResponse.json({ error: data.message || data.details || 'We could not submit this business. Please try again.' }, { status: result.status });
  return NextResponse.json({ ok: true, business: data[0] ?? null });
}
