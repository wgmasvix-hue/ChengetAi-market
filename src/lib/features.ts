// Rides is a preview without a live backend. It stays hidden (no links, 404
// pages) unless this is set to "true" at build time.
export const showPreviews = process.env.NEXT_PUBLIC_SHOW_PREVIEWS === 'true';

// Phone sign-in and stored submissions need Supabase. Until it is configured at
// build time, claims and suggestions are sent to the team over WhatsApp.
export const onlineSubmissions = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

// Bids and adverts are shared between people, so the marketplace needs it too.
export const marketplace = onlineSubmissions;
