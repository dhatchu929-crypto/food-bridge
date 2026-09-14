# Food Bridge-Deployment Test

Build FoodConnect: a two-sided web app that connects surplus food donors (hotels, restaurants, marriage halls, event organisers) with NGOs and volunteers who redistribute it before it goes to waste.

Accounts and auth

Use Supabase Auth with email/password. Two account types, chosen at signup:

Donor — fields: organisation name, organisation type (hotel / restaurant / marriage hall / event organiser / canteen), phone, home latitude/longitude (captured via browser geolocation on first login, editable later).

NGO — fields: organisation name, phone, verified (boolean, defaults to false until an admin approves it), current_latitude, current_longitude, location_updated_at.

Route donors and NGOs to different dashboards after login based on their account type.

Database schema (Supabase/Postgres)

Create these tables:

create type listing_status as enum ('posted', 'accepted', 'pickedup', 'delivered', 'expired');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('donor', 'ngo')),
  name text not null,
  phone text,
  organisation_type text,
  verified boolean not null default false,
  latitude double precision,
  longitude double precision,
  location_updated_at timestamptz,
  created_at timestamptz not null default now()
);

create table listings (
  id uuid primary key default gen_random_uuid(),
  token text unique not null,
  donor_id uuid not null references profiles(id) on delete cascade,
  food_type text not null,
  quantity integer not null check (quantity > 0),
  pickup_location text not null,
  latitude double precision,
  longitude double precision,
  prep_time timestamptz not null default now(),
  safe_until timestamptz not null,
  status listing_status not null default 'posted',
  accepted_by_ngo_id uuid references profiles(id),
  accepted_at timestamptz,
  picked_up_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now()
);

create table ratings (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id) on delete cascade,
  rated_by text not null check (rated_by in ('donor', 'ngo')),
  score smallint not null check (score between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);


Enable row-level security. Donors can read/write only their own listings; NGOs can read all posted listings and read/write listings they've accepted; both roles can read their own profile row.

Set up a Supabase Realtime subscription on listings so the NGO feed updates live the instant a donor posts, with no manual refresh.

Donor dashboard

A form to post surplus food: food type, servings available (number), pickup location (text), and "safe to eat for" (dropdown: 1 / 2 / 3 / 4 / 6 hours). Include a "use my current location" button that captures geolocation and saves it with the listing.

Below the form, a grid of the donor's own listings as cards, newest first, each showing: a short token like FC-014, food type, servings, pickup location, a live countdown to the safe-eat deadline, and a status badge (Awaiting pickup / Pickup accepted / Picked up / Delivered / Window closed).

If an NGO has accepted a listing, show the NGO's name on the card.

Empty state when there are no listings yet, inviting them to post their first one.

NGO dashboard

A live feed of listings with status "posted", sorted by soonest safe-eat deadline by default.

A "share my location" button (browser geolocation) that, once granted, adds a toggle to sort the feed by nearest distance instead, showing "X.X km away" on each card (calculate with the Haversine formula).

An "Accept pickup" button on each feed card.

A separate section, "Your accepted pickups," showing listings this NGO has accepted, with a "Mark picked up" button (moves to pickedup) and then "Mark delivered" button (moves to delivered).

A "Recently delivered" section showing the last few completed pickups.

Empty states for each section.

Status and urgency logic

A listing's safe-eat window runs from prep_time to safe_until. Compute remaining time client-side and color-code cards: green when more than half the window remains, amber when 22-50% remains, red/urgent below 22%, and grey "window closed" once time runs out (only for listings still posted or accepted — a listing already pickedup or delivered never shows as expired).

Design direction

Avoid generic SaaS/AI-template styling (no cream-and-terracotta, no dark-mode-with-neon-accent, no identical rounded shadow cards). Instead:

Palette: warm unbleached-paper background (#F2EFDE), deep forest green for the sidebar/nav and primary dark UI (#1F3A2E), marigold/saffron as the single accent color for primary actions (#E8A33D), brick red only for urgent/expiring states (#C1442D), off-white card surface (#FBF9F1).

Type: pair a serif display face (Fraunces or similar, for headings and the wordmark) with a clean sans-serif for body/UI text (IBM Plex Sans or similar).

Signature visual device: style each listing as a ticket/token stub — a narrow dark-green stub on the left edge showing the token number vertically, with two small circular "punch hole" cutouts where it joins the card body, next to the main card content.

Sidebar navigation with a donor/NGO view switcher and a few live stats (active listings, servings delivered, donors on the network).

Keep the whole thing calm and functional, like an operations tool a hall coordinator or NGO volunteer would actually use — not a marketing landing page.

Extras if time allows

Admin view to verify NGO accounts before they can accept pickups.

A ratings/feedback prompt shown to both sides after a listing is marked delivered.

A simple donation history/CSV export for donors (ties to the CSR-reporting angle of the product).

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/73c2dfd1-350e-48c2-836b-942892b46a59).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).
Food Bridge-Deployment Test

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
