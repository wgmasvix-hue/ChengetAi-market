import { NextRequest, NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const allowedAreas = new Set(['Showground / Chirodzero', 'Mungate', 'Mverechena / Zimbiru', 'Other Domboshava']);
const allowedCategories = new Set([
  'Fresh produce', 'Poultry & livestock', 'Agriculture & farm inputs', 'Groceries & food',
  'Home & furniture', 'Clothing & accessories', 'Electronics', 'Home & building',
  'Transport & delivery', 'Professional services', 'Other',
]);

function configured() {
  return Boolean(supabaseUrl && anonKey);
}

export async function GET(request: NextRequest) {
  if (!configured()) {
    return NextResponse.json({ error: 'Marketplace database is not configured yet.' }, { status: 503 });
  }

  const params = new URLSearchParams({
    select: 'id,seller_name,listing_type,title,category,description,price_text,area,landmark,condition,quantity,image_urls,status,created_at,business_id',
    status: 'eq.published',
    order: 'created_at.desc',
    limit: '100',
  });
  const query = request.nextUrl.searchParams;
  const search = query.get('q')?.trim().slice(0, 100);
  const category = query.get('category');
  const area = query.get('area');
  const type = query.get('type');

  if (category && allowedCategories.has(category)) params.set('category', `eq.${category}`);
  if (area && allowedAreas.has(area)) params.set('area', `eq.${area}`);
  if (type === 'product' || type === 'service') params.set('listing_type', `eq.${type}`);
  if (search) params.set('or', `(title.ilike.*${search.replace(/[,*()]/g, ' ')}*,description.ilike.*${search.replace(/[,*()]/g, ' ')}*)`);

  const response = await fetch(`${supabaseUrl}/rest/v1/marketplace_listings?${params.toString()}`, {
    headers: { apikey: anonKey! },
    cache: 'no-store',
  });
  const rows = await response.json().catch(() => null);
  if (!response.ok) {
    return NextResponse.json({ error: 'Could not load marketplace listings.' }, { status: 502 });
  }
  return NextResponse.json({ listings: Array.isArray(rows) ? rows : [] }, {
    headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' },
  });
}

export async function POST(request: NextRequest) {
  if (!configured()) {
    return NextResponse.json({ error: 'Marketplace posting is not configured yet. Please try again later.' }, { status: 503 });
  }

  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Verify your phone and sign in before posting a listing.' }, { status: 401 });
  }
  const token = authorization.slice(7).trim();
  if (!token || token.length > 4096) {
    return NextResponse.json({ error: 'Your sign-in session is invalid. Please verify your phone again.' }, { status: 401 });
  }

  const authResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: anonKey!, authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!authResponse.ok) {
    return NextResponse.json({ error: 'Your session has expired. Please verify your phone again.' }, { status: 401 });
  }
  const user = await authResponse.json();
  if (!user?.id || !user?.phone_confirmed_at) {
    return NextResponse.json({ error: 'A verified phone number is required to post a listing.' }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const listingType = body?.listing_type;
  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  const category = typeof body?.category === 'string' ? body.category.trim() : '';
  const description = typeof body?.description === 'string' ? body.description.trim() : '';
  const priceText = typeof body?.price_text === 'string' ? body.price_text.trim() : '';
  const area = typeof body?.area === 'string' ? body.area.trim() : '';
  const sellerName = typeof body?.seller_name === 'string' ? body.seller_name.trim() : '';
  const sellerPhone = typeof body?.seller_phone === 'string' ? body.seller_phone.trim() : '';

  if (!['product', 'service'].includes(listingType)) {
    return NextResponse.json({ error: 'Choose whether this is a product or service.' }, { status: 400 });
  }
  if (title.length < 4 || title.length > 90 || description.length < 25 || description.length > 5000) {
    return NextResponse.json({ error: 'Use a title of 4–90 characters and a description of 25–5,000 characters.' }, { status: 400 });
  }
  if (!allowedCategories.has(category) || !allowedAreas.has(area)) {
    return NextResponse.json({ error: 'Choose a valid category and Domboshava neighbourhood.' }, { status: 400 });
  }
  if (!priceText || priceText.length > 80 || sellerName.length < 2 || sellerName.length > 120 ||
      !/^\+[1-9]\d{7,14}$/.test(sellerPhone)) {
    return NextResponse.json({ error: 'Enter a price or pricing method, seller name and phone number in international format.' }, { status: 400 });
  }

  const payload = {
    seller_id: user.id,
    seller_name: sellerName,
    seller_phone: sellerPhone,
    listing_type: listingType,
    title,
    category,
    description,
    price_text: priceText,
    area,
    landmark: typeof body.landmark === 'string' ? body.landmark.trim().slice(0, 180) : null,
    condition: typeof body.condition === 'string' ? body.condition.trim().slice(0, 120) : null,
    quantity: typeof body.quantity === 'string' ? body.quantity.trim().slice(0, 120) : null,
  };

  // seller_phone is not readable by clients, so name the fields to return.
  const insert = await fetch(`${supabaseUrl}/rest/v1/marketplace_listings?select=id,title,status,created_at`, {
    method: 'POST',
    headers: {
      apikey: anonKey!,
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
      prefer: 'return=representation',
    },
    body: JSON.stringify(payload),
    cache: 'no-store',
  });
  const result = await insert.json().catch(() => null);
  if (!insert.ok) {
    return NextResponse.json({ error: 'We could not submit your listing. Please check the details and try again.' }, { status: insert.status >= 400 && insert.status < 500 ? insert.status : 502 });
  }
  return NextResponse.json({ ok: true, listing: Array.isArray(result) ? result[0] : null, message: 'Your listing has been submitted for review. It will appear publicly only after approval.' }, { status: 201 });
}
