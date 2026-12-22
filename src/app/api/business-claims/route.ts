import { NextRequest, NextResponse } from 'next/server';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function POST(request: NextRequest) {
  if (!url || !anonKey) return NextResponse.json({ error: 'Business claiming is not configured yet.' }, { status: 503 });
  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) return NextResponse.json({ error: 'Sign in with your verified phone number first.' }, { status: 401 });
  const token = authorization.slice(7);
  const auth = await fetch(`${url}/auth/v1/user`, { headers: { apikey: anonKey, authorization: `Bearer ${token}` }, cache: 'no-store' });
  if (!auth.ok) return NextResponse.json({ error: 'Your session is invalid or expired. Please verify your phone again.' }, { status: 401 });
  const user = await auth.json();
  const body = await request.json().catch(() => null);
  if (!body || typeof body.business_name !== 'string' || typeof body.area !== 'string' || typeof body.claimant_name !== 'string' || typeof body.claimant_phone !== 'string' || !['owner','manager','authorized_representative'].includes(body.claimant_role)) {
    return NextResponse.json({ error: 'Please provide the business and all required claimant details.' }, { status: 400 });
  }
  const lookupUrl = new URL(`${url}/rest/v1/business_profiles`);
  lookupUrl.searchParams.set('select', 'id');
  lookupUrl.searchParams.set('name', `eq.${body.business_name.trim()}`);
  lookupUrl.searchParams.set('area', `eq.${body.area.trim()}`);
  lookupUrl.searchParams.set('listing_status', 'eq.published');
  const lookup = await fetch(lookupUrl, { headers: { apikey: anonKey, authorization: `Bearer ${token}` }, cache: 'no-store' });
  const matches = await lookup.json().catch(() => []);
  if (!lookup.ok || !Array.isArray(matches) || matches.length !== 1) return NextResponse.json({ error: matches?.length > 1 ? 'More than one matching business was found. Please contact support to avoid claiming the wrong listing.' : 'This directory listing has not yet been registered as a published business profile. Submit a business suggestion or contact support.' }, { status: 404 });
  const result = await fetch(`${url}/rest/v1/business_claims`, {
    method: 'POST',
    headers: { apikey: anonKey, authorization: `Bearer ${token}`, 'content-type': 'application/json', prefer: 'return=representation' },
    body: JSON.stringify({ business_id: matches[0].id, claimant_id: user.id, claimant_name: body.claimant_name.trim(), claimant_phone: body.claimant_phone.trim(), claimant_role: body.claimant_role, evidence_note: typeof body.evidence_note === 'string' ? body.evidence_note.trim().slice(0,2000) : null, phone_verified_at: user.phone_confirmed_at ?? null, status: 'pending' }),
    cache: 'no-store',
  });
  const data = await result.json().catch(() => ({}));
  if (!result.ok) return NextResponse.json({ error: data.message || data.details || 'We could not submit this claim. Check whether this business has a published profile.' }, { status: result.status });
  return NextResponse.json({ ok: true, claim: data[0] ?? null });
}
