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
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Units measured by weight, volume or length. Keep in step with DECIMAL_UNITS in lib/units.ts.
create or replace function public.allows_decimals(p_unit text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select lower(btrim(p_unit)) = any (array[
    'mg', 'g', 'gram', 'grams', 'kg', 'kgs', 'kilogram', 'kilograms', 'oz', 'ounce', 'ounces',
    'lb', 'lbs', 'pound', 'pounds', 'ton', 'tons', 'tonne', 'tonnes',
    'ml', 'milliliter', 'milliliters', 'l', 'liter', 'liters', 'litre', 'litres', 'fl oz',
    'pt', 'pint', 'pints', 'qt', 'quart', 'quarts', 'gal', 'gallon', 'gallons',
    'mm', 'cm', 'm', 'meter', 'meters', 'metre', 'metres',
    'in', 'inch', 'inches', 'ft', 'foot', 'feet', 'yd', 'yard', 'yards'
  ]);
$$;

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
  quantity numeric(12,3) not null default 0 check (quantity >= 0),
  unit text not null default 'pcs',
  min_threshold numeric(12,3) not null default 0 check (min_threshold >= 0),
  unit_cost numeric(12,2) not null default 0 check (unit_cost >= 0),
  supplier text not null default '',
  last_updated date not null default (now() at time zone 'America/Los_Angeles')::date,
  created_at timestamptz not null default now(),
  constraint inventory_items_whole_units check (
    public.allows_decimals(unit) or (quantity = trunc(quantity) and min_threshold = trunc(min_threshold))
  )
);

-- user_id has no foreign key on purpose: history must keep it after the account is deleted.
create table if not exists public.item_history (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.inventory_items (id) on delete cascade,
  type text not null check (type in ('Received', 'Moved', 'Adjusted', 'Restocked', 'Note', 'Stock Out')),
  description text not null,
  date date not null default (now() at time zone 'America/Los_Angeles')::date,
  user_name text not null,
  created_at timestamptz not null default now(),
  units_moved numeric(12,3),
  reason text,
  note text,
  user_id uuid,
  entry_id uuid,
  constraint item_history_stock_out_check check (
    case when type = 'Stock Out' then
      units_moved is not null and units_moved < 0
      and reason is not null
      and reason in ('Sold or shipped', 'Used internally', 'Damaged or lost', 'Returned to supplier', 'Other')
      and (reason <> 'Other' or note is not null)
    else reason is null end
  )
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

drop policy if exists "Signed-in users manage items" on public.inventory_items;
drop policy if exists "Signed-in users read items" on public.inventory_items;
create policy "Signed-in users read items" on public.inventory_items
  for select to authenticated using (true);

-- One line per item in an entry; also what stops a retried save from being recorded twice.
create unique index if not exists item_history_entry_item_idx
  on public.item_history (entry_id, item_id) where entry_id is not null;

-- Never trust the name, account or timestamp sent by the browser. No auth.uid() means seed.sql or the SQL Editor.
create or replace function public.stamp_history_author()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is not null then
    new.user_id := auth.uid();
    new.user_name := coalesce(
      (select full_name from public.profiles where id = auth.uid()),
      auth.jwt() ->> 'email'
    );
    new.created_at := now();
  end if;
  return new;
end;
$$;

-- Internal check used by the functions below. Errors with code P0001 are written for the user to read.
create or replace function public.assert_quantity(p_value numeric, p_unit text, p_label text)
returns void
language plpgsql
set search_path = ''
as $$
begin
  -- The upper bound also refuses NaN, which Postgres sorts above every number.
  if p_value is null or p_value < 0 or p_value > 999999999.999 then
    raise exception '%: enter a number from 0 to 999,999,999.', p_label;
  end if;
  if p_value <> trunc(p_value) and not public.allows_decimals(p_unit) then
    raise exception '% is counted in whole %.', p_label, p_unit;
  end if;
  if p_value <> trunc(p_value, 3) then
    raise exception '%: use up to 3 decimal places.', p_label;
  end if;
end;
$$;

-- Receive stock or take stock out for one or more items. All lines save or none do.
-- p_lines: [{"item_id": "...", "units": 2.5}, ...]
create or replace function public.record_movement(
  p_entry_id uuid,
  p_type text,
  p_lines jsonb,
  p_date date default null,
  p_reason text default null,
  p_note text default null
)
returns setof public.item_history
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'America/Los_Angeles')::date;
  v_date date := coalesce(p_date, v_today);
  v_note text := nullif(btrim(p_note), '');
  v_out boolean := p_type = 'Stock Out';
  v_line record;
begin
  if auth.uid() is null then
    raise exception 'Please sign in again.' using errcode = '42501';
  end if;
  if p_entry_id is null then
    raise exception 'This entry has no ID. Refresh the page and try again.';
  end if;

  -- A retry waits for the first attempt, then gets its result back.
  perform pg_advisory_xact_lock(hashtextextended(p_entry_id::text, 0));
  if exists (select 1 from public.item_history h where h.entry_id = p_entry_id) then
    if exists (
      select 1 from public.item_history h
      where h.entry_id = p_entry_id and h.user_id is distinct from auth.uid()
    ) then
      raise exception 'This entry ID is already used. Refresh the page and try again.';
    end if;
    return query select h.* from public.item_history h where h.entry_id = p_entry_id order by h.item_id;
    return;
  end if;

  if p_type is null or p_type not in ('Received', 'Stock Out') then
    raise exception 'Choose Receive stock or Stock out.';
  end if;
  if v_date > v_today then
    raise exception 'The date can''t be in the future.';
  end if;
  if v_date < date '2000-01-01' then
    raise exception 'Check the year in the date.';
  end if;
  if v_out and (p_reason is null or p_reason not in
    ('Sold or shipped', 'Used internally', 'Damaged or lost', 'Returned to supplier', 'Other')) then
    raise exception 'Choose a reason for the stock out.';
  end if;
  if v_out and p_reason = 'Other' and v_note is null then
    raise exception 'Add a note to explain the reason "Other".';
  end if;
  if length(v_note) > 200 then
    raise exception 'Keep the note to 200 characters.';
  end if;
  if p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) not between 1 and 100 then
    raise exception 'Add between 1 and 100 items.';
  end if;
  if (select count(distinct x.item_id) <> count(*) from jsonb_to_recordset(p_lines) as x(item_id uuid)) then
    raise exception 'Each item can appear only once in an entry.';
  end if;

  -- Always lock in item ID order, so two entries sharing items queue instead of deadlocking.
  perform 1 from public.inventory_items i
  where i.id in (select x.item_id from jsonb_to_recordset(p_lines) as x(item_id uuid))
  order by i.id
  for update;

  for v_line in
    select i.id, i.name, i.unit, i.quantity, x.units
    from jsonb_to_recordset(p_lines) as x(item_id uuid, units numeric)
    left join public.inventory_items i on i.id = x.item_id
    order by i.id
  loop
    if v_line.id is null then
      raise exception 'One of these items no longer exists. Refresh the page and try again.';
    end if;
    perform public.assert_quantity(v_line.units, v_line.unit, v_line.name);
    if v_line.units = 0 then
      raise exception '%: enter more than 0.', v_line.name;
    end if;
    if v_out and v_line.units > v_line.quantity then
      raise exception 'Only % % of % on hand.', trim_scale(v_line.quantity), v_line.unit, v_line.name;
    end if;

    update public.inventory_items
    set quantity = quantity + case when v_out then -v_line.units else v_line.units end,
        last_updated = v_today
    where id = v_line.id;

    insert into public.item_history
      (item_id, type, description, date, user_name, units_moved, reason, note, entry_id)
    values (
      v_line.id,
      p_type,
      case when v_out then p_reason || ': ' else 'Received ' end || trim_scale(v_line.units) || ' ' || v_line.unit,
      v_date,
      '', -- set by stamp_history_author
      case when v_out then -v_line.units else v_line.units end,
      case when v_out then p_reason end,
      v_note,
      p_entry_id
    );
  end loop;

  return query select h.* from public.item_history h where h.entry_id = p_entry_id order by h.item_id;
end;
$$;

-- Add an item with its starting stock.
create or replace function public.add_item(
  p_entry_id uuid,
  p_name text,
  p_sku text,
  p_batch_number text,
  p_category text,
  p_location text,
  p_quantity numeric,
  p_unit text,
  p_min_threshold numeric,
  p_unit_cost numeric,
  p_supplier text
)
returns setof public.item_history
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item public.inventory_items;
begin
  if auth.uid() is null then
    raise exception 'Please sign in again.' using errcode = '42501';
  end if;
  if p_entry_id is null then
    raise exception 'This entry has no ID. Refresh the page and try again.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_entry_id::text, 0));
  if exists (select 1 from public.item_history h where h.entry_id = p_entry_id) then
    if exists (
      select 1 from public.item_history h
      where h.entry_id = p_entry_id and h.user_id is distinct from auth.uid()
    ) then
      raise exception 'This entry ID is already used. Refresh the page and try again.';
    end if;
    return query select h.* from public.item_history h where h.entry_id = p_entry_id;
    return;
  end if;

  if exists (
    select 1 from unnest(array[p_name, p_sku, p_category, p_location, p_unit, p_supplier]) as t(value)
    where nullif(btrim(t.value), '') is null
  ) then
    raise exception 'Please fill in all required fields.';
  end if;
  perform public.assert_quantity(p_quantity, btrim(p_unit), 'Quantity');
  perform public.assert_quantity(p_min_threshold, btrim(p_unit), 'Min. threshold');
  if p_unit_cost is null or p_unit_cost < 0 or p_unit_cost > 9999999999.99 then
    raise exception 'Unit cost must be a number of 0 or more.';
  end if;

  insert into public.inventory_items
    (name, sku, batch_number, category, location, quantity, unit, min_threshold, unit_cost, supplier)
  values (
    btrim(p_name), btrim(p_sku), coalesce(btrim(p_batch_number), ''), btrim(p_category), btrim(p_location),
    p_quantity, btrim(p_unit), p_min_threshold, p_unit_cost, btrim(p_supplier)
  )
  returning * into v_item;

  return query
  insert into public.item_history (item_id, type, description, user_name, units_moved, entry_id)
  values (
    v_item.id, 'Received',
    'Item added with initial stock of ' || trim_scale(v_item.quantity) || ' ' || v_item.unit,
    '', v_item.quantity, p_entry_id
  )
  returning *;
end;
$$;

-- Correct a count. p_expected is the quantity the user was looking at when they made the correction.
create or replace function public.set_item_quantity(p_item_id uuid, p_quantity numeric, p_expected numeric)
returns setof public.item_history
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item public.inventory_items;
begin
  if auth.uid() is null then
    raise exception 'Please sign in again.' using errcode = '42501';
  end if;
  select * into v_item from public.inventory_items i where i.id = p_item_id for update;
  if not found then
    raise exception 'This item no longer exists. Refresh the page.';
  end if;
  perform public.assert_quantity(p_quantity, v_item.unit, v_item.name);
  if v_item.quantity is distinct from p_expected then
    raise exception 'The quantity of % is now % %. Check it, then save again.',
      v_item.name, trim_scale(v_item.quantity), v_item.unit;
  end if;

  update public.inventory_items
  set quantity = p_quantity, last_updated = (now() at time zone 'America/Los_Angeles')::date
  where id = p_item_id;

  return query
  insert into public.item_history (item_id, type, description, user_name, units_moved)
  values (
    p_item_id, 'Adjusted',
    'Quantity corrected from ' || trim_scale(v_item.quantity) || ' to ' || trim_scale(p_quantity) || ' ' || v_item.unit,
    '', p_quantity - v_item.quantity
  )
  returning *;
end;
$$;

create or replace function public.set_item_unit_cost(p_item_id uuid, p_unit_cost numeric)
returns setof public.item_history
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Please sign in again.' using errcode = '42501';
  end if;
  if p_unit_cost is null or p_unit_cost < 0 or p_unit_cost > 9999999999.99 then
    raise exception 'Unit cost must be a number of 0 or more.';
  end if;

  update public.inventory_items
  set unit_cost = p_unit_cost, last_updated = (now() at time zone 'America/Los_Angeles')::date
  where id = p_item_id;
  if not found then
    raise exception 'This item no longer exists. Refresh the page.';
  end if;

  return query
  insert into public.item_history (item_id, type, description, user_name)
  values (p_item_id, 'Adjusted', 'Unit cost updated to $' || to_char(p_unit_cost, 'FM9999999990.00'), '')
  returning *;
end;
$$;

-- Supabase grants new functions to anon directly as well as through public, so revoke both.
revoke execute on function
  public.allows_decimals(text),
  public.assert_quantity(numeric, text, text),
  public.record_movement(uuid, text, jsonb, date, text, text),
  public.add_item(uuid, text, text, text, text, text, numeric, text, numeric, numeric, text),
  public.set_item_quantity(uuid, numeric, numeric),
  public.set_item_unit_cost(uuid, numeric)
from public, anon, authenticated;

grant execute on function
  public.record_movement(uuid, text, jsonb, date, text, text),
  public.add_item(uuid, text, text, text, text, text, numeric, text, numeric, numeric, text),
  public.set_item_quantity(uuid, numeric, numeric),
  public.set_item_unit_cost(uuid, numeric)
to authenticated;

drop trigger if exists stamp_history_author on public.item_history;
create trigger stamp_history_author
  before insert on public.item_history
  for each row execute function public.stamp_history_author();

drop policy if exists "Signed-in users add items" on public.inventory_items;
drop policy if exists "Signed-in users update items" on public.inventory_items;
revoke insert, update, delete, truncate on public.inventory_items from anon, authenticated;
revoke all on sequence public.item_number_seq from anon, authenticated;

-- The browser may add plain notes and nothing else.
drop policy if exists "Signed-in users add history" on public.item_history;
drop policy if exists "Signed-in users add notes" on public.item_history;
create policy "Signed-in users add notes" on public.item_history
  for insert to authenticated with check (
    type = 'Note' and units_moved is null and reason is null and note is null and entry_id is null
  );
revoke update, delete, truncate on public.item_history from anon, authenticated;
