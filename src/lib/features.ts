// Marketplace and Rides are previews without a live backend. They stay hidden
// (no links, 404 pages) unless this is set to "true" at build time.
export const showPreviews = process.env.NEXT_PUBLIC_SHOW_PREVIEWS === 'true';
