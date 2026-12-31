import { codesByWhatsapp } from './features';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const serviceCategories = ['Services', 'Transport & delivery'];
export const marketCategories = ['Fresh produce', 'Poultry & livestock', 'Farm inputs', 'Groceries & food', 'Home & furniture', 'Clothing', 'Electronics',
  'Building materials', 'Vehicles & parts', ...serviceCategories, 'Other'];

// Shapes returned by the market_* functions in supabase/migrations.
export type Item = {
  id: string; title: string; listing_type: 'product' | 'service'; category: string; area: string; landmark: string | null; condition: string | null;
  photos: string[]; sale_type: 'fixed' | 'auction'; price: number; current_bid: number | null; bid_count: number; seller_name: string;
  status: 'pending' | 'published' | 'rejected' | 'sold' | 'removed'; duration_days: number; open: boolean; seconds_left: number | null;
  offers?: boolean; from?: boolean; // only on items from lib/items.ts
};
export type Person = { name: string; phone: string };
export type ItemDetails = Item & {
  description: string; minimum_bid: number; review_note: string | null; is_seller: boolean; is_leading: boolean; has_bid: boolean;
  winner: (Person & { amount: number }) | null;
  bids: { amount: number; at: string; bidder: number; you: boolean }[];
};
export type MyItems = { selling: (Item & { review_note: string | null })[]; bidding: (Item & { is_leading: boolean })[] };
export type MyBusiness = { kind: 'claim' | 'suggestion'; name: string; status: string; note: string | null; slug: string | null };
export type ManagedBusiness = { slug: string; name: string; area: string; landmark: string | null; address: string | null; hours: string | null; phone: string | null; description: string | null };
export type Product = { id: string; name: string; description: string; price: number; photo: string | null; available: boolean };
export type ShopPage = { cover: string | null; delivers: boolean; products: Product[] };
export type Order = { id: string; number: number; delivery: boolean; address: string; note: string; items: { name: string; price: number; quantity: number }[]; total: number;
  status: 'new' | 'accepted' | 'ready' | 'completed' | 'cancelled'; at: string };
export type ShopOrder = Order & Person;
export type MyOrder = Order & { business: string; slug: string; business_phone: string | null };
export type ManagedShop = ShopPage & { name: string; orders: ShopOrder[] };
export type ReviewItem = Item & { description: string; seller_phone: string; reports: string[] };

export class MarketError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

// Sign-in ---------------------------------------------------------------------

type Session = { access_token: string; refresh_token: string; expires_at: number; user_id: string };
const SESSION = 'chengetai-market:session';
const listeners = new Set<() => void>();
let session: Session | null = null;
let loaded = false;

function read() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(SESSION) ?? 'null');
    session = raw?.access_token && raw.refresh_token && raw.user_id ? raw : null;
  } catch { /* storage is blocked: keep the session for this visit */ }
}

function current() {
  if (!loaded) { read(); loaded = true; }
  return session;
}

function setSession(next: Session | null) {
  session = next;
  loaded = true;
  try {
    if (next) window.localStorage.setItem(SESSION, JSON.stringify(next));
    else window.localStorage.removeItem(SESSION);
  } catch { /* kept for this visit */ }
  listeners.forEach(notify => notify());
}

function onStorage(event: StorageEvent) {
  if (event.key === SESSION || event.key === null) { read(); listeners.forEach(notify => notify()); }
}

export function subscribeSession(notify: () => void) {
  if (listeners.size === 0) window.addEventListener('storage', onStorage);
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
    if (listeners.size === 0) window.removeEventListener('storage', onStorage);
  };
}

export const sessionUserId = () => current()?.user_id ?? null;
export const signOut = () => setSession(null);

async function send(path: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url + path, { ...init, headers: { apikey: key, ...init.headers } });
  } catch {
    throw new MarketError('No connection. Check your internet and try again.', 0);
  }
}

async function auth(path: string, body: object) {
  const response = await send(`/auth/v1/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new MarketError(data.msg || data.message || 'Sign-in failed. Please try again.', response.status);
  return data;
}

const store = (data: { access_token: string; refresh_token: string; expires_in: number; user: { id: string } }) =>
  setSession({ access_token: data.access_token, refresh_token: data.refresh_token, expires_at: Date.now() + data.expires_in * 1000, user_id: data.user.id });

export const sendCode = (phone: string) => auth('otp', { phone, channel: codesByWhatsapp ? 'whatsapp' : 'sms', create_user: true });
export const verifyCode = async (phone: string, token: string) => store(await auth('verify', { phone, token, type: 'sms' }));

let refreshing: Promise<void> | null = null;
async function accessToken() {
  const active = current();
  if (!active || active.expires_at - Date.now() > 60_000) return active?.access_token;
  refreshing ??= auth('token?grant_type=refresh_token', { refresh_token: active.refresh_token }).then(store).catch(error => {
    // Another tab may have refreshed first; otherwise the session is over.
    read();
    if (error.status >= 400 && error.status < 500 && session?.refresh_token === active.refresh_token) setSession(null);
    else if (session?.refresh_token === active.refresh_token) throw error;
  }).finally(() => { refreshing = null; });
  await refreshing;
  return current()?.access_token;
}

// Data ------------------------------------------------------------------------

// Calls a market_* function, a directory_* one for listings or a shop_* one for orders.
export async function market<T = void>(name: string, args: object = {}, group: 'market' | 'directory' | 'shop' = 'market'): Promise<T> {
  const token = await accessToken();
  const response = await send(`/rest/v1/rpc/${group}_${name}`, {
    method: 'POST', cache: 'no-store', body: JSON.stringify(args),
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
  });
  const data = await response.json().catch(() => null);
  if (response.ok) return data as T;
  if (response.status === 401) setSession(null);
  // Only messages written for people are shown.
  const readable = data?.code === 'P0001' || /^PT4/.test(data?.code ?? '');
  throw new MarketError(readable ? data.message : response.status === 401 ? 'Please sign in again.' : response.status === 400 ? 'Please check the details and try again.' : 'Something went wrong. Please try again.', response.status);
}

export async function submitBusiness(path: 'business-claims' | 'business-suggestions', body: object) {
  const token = await accessToken();
  if (!token) throw new MarketError('Please sign in again.', 401);
  let response: Response;
  try {
    response = await fetch(`/api/${path}`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
  } catch {
    throw new MarketError('No connection. Check your internet and try again.', 0);
  }
  const data = await response.json().catch(() => null);
  if (response.status === 401) setSession(null);
  if (!response.ok) throw new MarketError(data?.error ?? 'Something went wrong. Please try again.', response.status);
}

export const photoUrl = (path: string, small = false) => {
  const file = small ? path.replace(/\.jpg$/, '-s.jpg') : path;
  return file.startsWith('/items/') ? file : `${url}/storage/v1/object/public/listing-photos/${file}`;
};

// Redrawing the picture shrinks it and drops hidden data such as GPS location.
async function resize(file: Blob, side: number, limit: number): Promise<Blob> {
  const image = new Image();
  image.src = URL.createObjectURL(file);
  try {
    await image.decode();
    const scale = Math.min(1, side / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (let quality = 0.8; ; quality -= 0.15) {
      const blob = await new Promise<Blob | null>(done => canvas.toBlob(done, 'image/jpeg', quality));
      if (!blob) throw new Error();
      if (blob.size <= limit || quality < 0.4) return blob;
    }
  } catch {
    throw new MarketError('One of the photos could not be read. Try a different one.', 400);
  } finally {
    URL.revokeObjectURL(image.src);
  }
}

export async function uploadPhoto(file: Blob): Promise<string> {
  const [large, small] = await Promise.all([resize(file, 1280, 300_000), resize(file, 400, 40_000)]);
  const token = await accessToken();
  if (!token) throw new MarketError('Please sign in again.', 401);
  const path = `${current()!.user_id}/${crypto.randomUUID()}.jpg`;
  await Promise.all([[path, large], [path.replace('.jpg', '-s.jpg'), small]].map(async ([name, body]) => {
    const response = await send(`/storage/v1/object/listing-photos/${name}`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'image/jpeg', 'cache-control': 'max-age=31536000' }, body });
    if (!response.ok) throw new MarketError('A photo could not be uploaded. Please try again.', response.status);
  }));
  return path;
}

// Text ------------------------------------------------------------------------

export const money = (amount: number) => `US$${amount.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2 })}`;

export function timeLeft(seconds: number) {
  const days = Math.floor(seconds / 86400), hours = Math.floor(seconds / 3600) % 24, minutes = Math.floor(seconds / 60) % 60;
  if (days) return `${days} d ${hours} h`;
  if (hours) return `${hours} h ${minutes} min`;
  return minutes ? `${minutes} min ${seconds % 60} s` : `${seconds} s`;
}

export const errorText = (error: unknown) => error instanceof MarketError ? error.message : 'Something went wrong. Please try again.';
