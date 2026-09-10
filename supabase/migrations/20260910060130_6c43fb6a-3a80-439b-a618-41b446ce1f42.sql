create type listing_status as enum ('posted', 'accepted', 'pickedup', 'delivered', 'expired');

create table public.profiles (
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

create sequence public.listing_token_seq;

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  token text unique not null default ('FC-' || lpad(nextval('public.listing_token_seq')::text, 3, '0')),
  donor_id uuid not null references public.profiles(id) on delete cascade,
  food_type text not null,
  quantity integer not null check (quantity > 0),
  pickup_location text not null,
  latitude double precision,
  longitude double precision,
  prep_time timestamptz not null default now(),
  safe_until timestamptz not null,
  status listing_status not null default 'posted',
  accepted_by_ngo_id uuid references public.profiles(id),
  accepted_at timestamptz,
  picked_up_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.ratings (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  rated_by text not null check (rated_by in ('donor', 'ngo')),
  score smallint not null check (score between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

grant select, insert, update, delete on public.profiles to authenticated;
grant all on public.profiles to service_role;
grant select, insert, update, delete on public.listings to authenticated;
grant all on public.listings to service_role;
grant usage on sequence public.listing_token_seq to authenticated;
grant all on sequence public.listing_token_seq to service_role;
grant select, insert, update, delete on public.ratings to authenticated;
grant all on public.ratings to service_role;

alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.ratings enable row level security;

create or replace function public.current_role_name()
returns text language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create policy "profiles readable by authenticated" on public.profiles
  for select to authenticated using (true);
create policy "insert own profile" on public.profiles
  for insert to authenticated with check (id = auth.uid());
create policy "update own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "donor manages own listings" on public.listings
  for all to authenticated using (donor_id = auth.uid()) with check (donor_id = auth.uid());
create policy "ngo reads open and own listings" on public.listings
  for select to authenticated
  using (public.current_role_name() = 'ngo' and (status = 'posted' or accepted_by_ngo_id = auth.uid()));
create policy "ngo updates open and own listings" on public.listings
  for update to authenticated
  using (public.current_role_name() = 'ngo' and (status = 'posted' or accepted_by_ngo_id = auth.uid()))
  with check (public.current_role_name() = 'ngo' and accepted_by_ngo_id = auth.uid());

create policy "ratings readable by authenticated" on public.ratings
  for select to authenticated using (true);
create policy "participants can rate" on public.ratings
  for insert to authenticated with check (
    exists (select 1 from public.listings l where l.id = listing_id
      and (l.donor_id = auth.uid() or l.accepted_by_ngo_id = auth.uid()))
  );

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, role, name, phone, organisation_type)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'role', 'donor'),
    coalesce(new.raw_user_meta_data ->> 'name', 'Unnamed organisation'),
    new.raw_user_meta_data ->> 'phone',
    new.raw_user_meta_data ->> 'organisation_type'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create index listings_status_idx on public.listings (status, safe_until);
create index listings_donor_idx on public.listings (donor_id, created_at desc);

alter table public.listings replica identity full;
alter publication supabase_realtime add table public.listings;