-- StockPilot schema. Run once in Supabase Dashboard → SQL Editor, then run seed.sql.

-- Profiles: display name/role for each auth user (created automatically on sign-up).
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  role text not null default 'Staff',
  is_admin boolean not null default false,
  phone text not null default '',
  address text not null default '',
  created_at timestamptz not null default now()
);

-- The very first account becomes admin; later ones default to staff.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  first_user boolean := not exists (select 1 from public.profiles);
begin
  insert into public.profiles (id, full_name, role, is_admin)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    case when first_user then 'Administrator' else 'Staff' end,
    first_user
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Inventory items. Status is derived from quantity/min_threshold in the app.
create sequence if not exists public.item_number_seq start 1001;

create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  item_number text not null unique default ('ITM-' || nextval('public.item_number_seq')),
  name text not null,
  sku text not null,
  batch_number text not null default '',
  category text not null,
  location text not null,
  quantity integer not null default 0 check (quantity >= 0),
  unit text not null default 'pcs',
  min_threshold integer not null default 0 check (min_threshold >= 0),
  unit_cost numeric(12,2) not null default 0 check (unit_cost >= 0),
  supplier text not null default '',
  last_updated date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.item_history (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.inventory_items (id) on delete cascade,
  type text not null check (type in ('Received', 'Moved', 'Adjusted', 'Restocked', 'Note')),
  description text not null,
  date date not null default current_date,
  user_name text not null,
  created_at timestamptz not null default now()
);

create index if not exists item_history_item_id_idx on public.item_history (item_id);

-- Row Level Security: only signed-in users can read or change data.
alter table public.profiles enable row level security;
alter table public.inventory_items enable row level security;
alter table public.item_history enable row level security;

drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

-- No update policy: roles are changed only by admins via the server (service role).
drop policy if exists "Users can update own profile" on public.profiles;

-- History is append-only.
drop policy if exists "Signed-in users manage history" on public.item_history;
drop policy if exists "Signed-in users read history" on public.item_history;
create policy "Signed-in users read history" on public.item_history
  for select to authenticated using (true);
drop policy if exists "Signed-in users add history" on public.item_history;
create policy "Signed-in users add history" on public.item_history
  for insert to authenticated with check (true);

-- No delete policy on items: deleting an item cascades to its history.
drop policy if exists "Signed-in users manage items" on public.inventory_items;
drop policy if exists "Signed-in users read items" on public.inventory_items;
create policy "Signed-in users read items" on public.inventory_items
  for select to authenticated using (true);
drop policy if exists "Signed-in users add items" on public.inventory_items;
create policy "Signed-in users add items" on public.inventory_items
  for insert to authenticated with check (true);
drop policy if exists "Signed-in users update items" on public.inventory_items;
create policy "Signed-in users update items" on public.inventory_items
  for update to authenticated using (true) with check (true);

-- Never trust the name or timestamp sent by the browser. No auth.uid() means seed.sql or the SQL Editor.
create or replace function public.stamp_history_author()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is not null then
    new.user_name := coalesce(
      (select full_name from public.profiles where id = auth.uid()),
      auth.jwt() ->> 'email'
    );
    new.created_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists stamp_history_author on public.item_history;
create trigger stamp_history_author
  before insert on public.item_history
  for each row execute function public.stamp_history_author();

grant usage on sequence public.item_number_seq to authenticated;
