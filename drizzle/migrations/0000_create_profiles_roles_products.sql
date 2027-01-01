create type public.app_role as enum ('team', 'customer');
create type public.competition_level as enum ('low', 'medium', 'high');

-- Profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  store_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "People read their own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "People create their own profile" on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));
create policy "People update their own profile" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Roles
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "People read their own roles" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles where user_id = _user_id and role = _role
  )
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- New sign-ups get a profile and start as customers
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')
  )
  on conflict (id) do nothing;
  insert into public.user_roles (user_id, role)
  values (new.id, 'customer')
  on conflict (user_id, role) do nothing;
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Products
create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  description text not null default '',
  cost_cents integer not null,
  price_cents integer not null,
  trend_score integer not null default 50,
  monthly_orders integer not null default 0,
  competition public.competition_level not null default 'medium',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products (category);
create index products_trend_score_idx on public.products (trend_score desc, id);
grant select, insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "Signed-in people read products" on public.products
  for select to authenticated using (true);
create policy "Team adds products" on public.products
  for insert to authenticated with check ((select public.has_role((select auth.uid()), 'team')));
create policy "Team edits products" on public.products
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'team')))
  with check ((select public.has_role((select auth.uid()), 'team')));
create policy "Team removes products" on public.products
  for delete to authenticated using ((select public.has_role((select auth.uid()), 'team')));
create trigger products_set_updated_at before update on public.products
  for each row execute function public.set_updated_at();

-- Saved products (each person's shortlist)
create table public.saved_products (
  user_id uuid not null,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);
create index saved_products_product_id_idx on public.saved_products (product_id);
grant select, insert, delete on public.saved_products to authenticated;
grant all on public.saved_products to service_role;
alter table public.saved_products enable row level security;
create policy "People read their own saved products" on public.saved_products
  for select to authenticated using (user_id = (select auth.uid()));
create policy "People save products for themselves" on public.saved_products
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "People remove their own saved products" on public.saved_products
  for delete to authenticated using (user_id = (select auth.uid()));

insert into public.products (name, category, description, cost_cents, price_cents, trend_score, monthly_orders, competition) values
  ('Magnetic Phone Grip Stand', 'Phone accessories', 'Slim snap-on grip that doubles as a desk stand. Light, cheap to ship and easy to bundle.', 320, 1499, 92, 18400, 'medium'),
  ('Portable Blender Bottle', 'Kitchen', 'USB-rechargeable single-serve blender. Strong short-video appeal for smoothies on the go.', 890, 2999, 88, 12750, 'high'),
  ('Posture Corrector Strap', 'Health & wellness', 'Adjustable back brace aimed at desk workers. Steady year-round demand.', 410, 2499, 74, 9300, 'medium'),
  ('Sunset Projection Lamp', 'Home decor', 'Small lamp that throws a warm sunset glow on the wall. Popular for bedroom and content backdrops.', 560, 2299, 81, 11200, 'high'),
  ('Pet Hair Remover Roller', 'Pets', 'Reusable lint roller for sofas and car seats. No refills, so margins stay healthy.', 380, 1999, 86, 15600, 'low'),
  ('Cloud Slide Sandals', 'Fashion', 'Thick cushioned slides in soft colours. Seasonal peak in spring and summer.', 620, 2799, 69, 8700, 'high'),
  ('Reusable Silicone Food Bags', 'Kitchen', 'Leak-proof freezer-safe bags sold in sets of four. Appeals to eco-minded shoppers.', 450, 1899, 77, 6900, 'low'),
  ('Mini Thermal Label Printer', 'Office', 'Pocket-size inkless printer for labels and notes. Repeat paper sales add lifetime value.', 1450, 3999, 83, 5400, 'medium'),
  ('Dog Paw Cleaner Cup', 'Pets', 'Soft-bristle cup that rinses muddy paws after walks. Clear before-and-after demo.', 340, 1699, 79, 7800, 'low'),
  ('LED Motion Sensor Closet Light', 'Home decor', 'Stick-on rechargeable light strip for wardrobes and stairs. Often bought in multiples.', 480, 1999, 90, 14100, 'medium'),
  ('Scalp Massager Shampoo Brush', 'Beauty', 'Silicone brush for washing and massaging the scalp. Very low cost and tiny parcel size.', 110, 999, 72, 21300, 'high'),
  ('Car Seat Gap Organizer', 'Automotive', 'Fills the gap between seat and console with a phone and cup pocket. Broad audience.', 390, 1799, 66, 6100, 'low');