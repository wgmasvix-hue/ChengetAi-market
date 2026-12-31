// Rides is a preview without a live backend. It stays hidden (no links, 404
// pages) unless this is set to "true" at build time.
export const showPreviews = process.env.NEXT_PUBLIC_SHOW_PREVIEWS === 'true';

// Phone sign-in and stored submissions need Supabase. Until it is configured at
// build time, claims, suggestions and items for sale are sent to the team over
// WhatsApp, and the marketplace shows lib/items.ts without bidding.
export const onlineSubmissions = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

// Sign-in codes go by SMS unless this is set to "whatsapp" (Twilio only).
export const codesByWhatsapp = process.env.NEXT_PUBLIC_CODE_CHANNEL === 'whatsapp';
