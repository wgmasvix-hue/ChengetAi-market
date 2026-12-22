import { NextRequest, NextResponse } from 'next/server';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function POST(request: NextRequest) {
  if (!url || !anonKey) return NextResponse.json({ error: 'Business claiming is not configured yet.' }, { status: 503 });
  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) return NextResponse.json({ error: 'Sign in with your verified phone number first.' }, { status: 401 });
  const token = authorization.slice(7);
  const auth = await fetch(\`\${url}/auth/v1/user\`, { headers: { apikey: anonKey, authorization: \`Bearer \${token}\` }, cache: 'no-store' });
  if (!auth.ok) return NextResponse.json({ error: 'Your session is invalid or expired. Please verify your phone again.' }, { status: 401 });
  const user = await auth.json();
  const body = await request.json().catch(() => null);
  if (
    !body ||
    typeof body.business_name !== 'string' || body.business_name.trim().length < 2 || body.business_name.trim().length > 120 ||
    typeof body.area !== 'string' || body.area.trim().length < 2 ||
    typeof body.claimant_name !== 'string' || body.claimant_name.trim().length < 2 || body.claimant_name.trim().length > 120 ||
    typeof body.claimant_phone !== 'string' || !/^\+[1-9]\d{7,14}$/.test(body.claimant_phone.trim()) ||
    !['owner', 'manager', 'authorized_representative'].includes(body.claimant_role)
  ) {
    return NextResponse.json({ error: 'Please provide the business and all required claimant details.' }, { status: 400 });
  }

  const businessName = body.business_name.trim();
  const area = body.area.trim();
  const lookupUrl = new URL(\`\${url}/rest/v1/business_profiles\`);
  lookupUrl.searchParams.set('select', 'id');
  lookupUrl.searchParams.set('name', \`eq.\${businessName}\`);
  lookupUrl.searchParams.set('area', \`eq.\${area}\`);
  lookupUrl.searchParams.set('listing_status', 'eq.published');
  const lookup = await fetch(lookupUrl, { headers: { apikey: anonKey, authorization: \`Bearer \${token}\` }, cache: 'no-store' });
  const matches = await lookup.json().catch(() => []);
  if (!lookup.ok || !Array.isArray(matches) || matches.length > 1) {
    return NextResponse.json({ error: 'We could not identify one unique business profile. Please contact support so the listing can be checked without creating a duplicate.' }, { status: 409 });
  }

  let businessId = matches[0]?.id as string | undefined;
  if (!businessId) {
    const pendingUrl = new URL(\`\${url}/rest/v1/business_profiles\`);
    pendingUrl.searchParams.set('select', 'id');
    pendingUrl.searchParams.set('name', \`eq.\${businessName}\`);
    pendingUrl.searchParams.set('area', \`eq.\${area}\`);
    pendingUrl.searchParams.set('listing_status', 'eq.pending');
    pendingUrl.searchParams.set('created_by', \`eq.\${user.id}\`);
    const pendingResponse = await fetch(pendingUrl, { headers: { apikey: anonKey, authorization: \`Bearer \${token}\` }, cache: 'no-store' });
    const pendingRows = await pendingResponse.json().catch(() => []);
    if (pendingResponse.ok && Array.isArray(pendingRows) && pendingRows.length === 1) businessId = pendingRows[0].id;
  }

  if (!businessId) {
    const slug = businessName.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) + '-' + crypto.randomUUID().slice(0, 8);
    const created = await fetch(\`\${url}/rest/v1/business_profiles\`, {
      method: 'POST',
      headers: { apikey: anonKey, authorization: \`Bearer \${token}\`, 'content-type': 'application/json', prefer: 'return=representation' },
      body: JSON.stringify({ slug, name: businessName, category: typeof body.category === 'string' ? body.category : 'Other', area, listing_status: 'pending', verification_status: 'unverified', created_by: user.id }),
      cache: 'no-store',
    });
    const createdRows = await created.json().catch(() => []);
    if (!created.ok || !Array.isArray(createdRows) || !createdRows[0]?.id) {
      const duplicate = created.status === 409 || created.status === 400;
      return NextResponse.json({ error: duplicate ? 'A matching business record may already exist. Please contact support so we can link your claim without creating a duplicate.' : 'We could not create a review record for this listing. Please try again or contact support.' }, { status: duplicate ? 409 : created.status || 500 });
    }
    businessId = createdRows[0].id;
  }

  const result = await fetch(\`\${url}/rest/v1/business_claims\`, {
    method: 'POST',
    headers: { apikey: anonKey, authorization: \`Bearer \${token}\`, 'content-type': 'application/json', prefer: 'return=representation' },
    body: JSON.stringify({
      business_id: businessId,
      claimant_id: user.id,
      claimant_name: body.claimant_name.trim(),
      claimant_phone: body.claimant_phone.trim(),
      claimant_role: body.claimant_role,
      evidence_note: typeof body.evidence_note === 'string' ? body.evidence_note.trim().slice(0, 2000) : null,
      phone_verified_at: user.phone_confirmed_at ?? null,
      status: 'pending',
    }),
    cache: 'no-store',
  });
  const data = await result.json().catch(() => ({}));
  if (!result.ok) {
    const duplicate = data.code === '23505';
    return NextResponse.json({
      error: duplicate
        ? 'A claim for this business is already awaiting review. Please wait for the review or contact support.'
        : data.message || data.details || 'We could not submit this claim. Check whether this business has a published profile.',
    }, { status: duplicate ? 409 : result.status });
  }
  return NextResponse.json({ ok: true, claim: data[0] ?? null });
}
