# ChengetAi Market

Map-first discovery of local businesses across Harare and Domboshava, Zimbabwe.

## Product direction

ChengetAi Market helps residents discover local businesses and helps small businesses become visible online without needing their own website.

### Domboshava pilot hubs

- Showground / Chirodzero
- Mungate
- Mverechena / Zimbiru

Harare suburbs and nearby towns are in `src/lib/areas.ts`. A suburb appears in the directory filter once it has a listing.

## Core principles

- Map-first discovery with search, categories, and hub filters.
- Business locations must be owner-dropped or reliably geocoded; never invent merchant pins.
- Clearly distinguish community-submitted, claimed, owner-verified, and platform-verified listings.
- Claiming an existing listing must not create a duplicate.
- Pending claims do not grant editing rights.
- Phone and WhatsApp are primary contact channels.
- Delivery and collection options are shown only when confirmed by the business.
- Mobile-first, low-bandwidth friendly experience.

## Planned platform capabilities

1. Public business directory and map.
2. Business submissions and correction reports.
3. Existing-listing claim workflow with phone verification and moderation.
4. Owner and staff listing management.
5. Persistent data store with spatial search and duplicate detection.

## Development status

The current map-first preview is deployed separately on Vercel. This repository is being established as the source of truth. Do not deploy until the complete current application source and correct build configuration have been committed.

## Design direction

- Forest green, warm cream, white, and restrained gold accents.
- Clear typography, generous spacing, rounded cards, and accessible contrast.
- Prominent search and location controls.
- Large map with clear hub filters and distinctive pins.
- Mobile map/list toggle and thumb-friendly navigation.
