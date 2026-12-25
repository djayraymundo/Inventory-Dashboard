-- Closes direct writes: stock, cost and new items can only be saved through the functions from 006.
-- Run once in Supabase Dashboard → SQL Editor AFTER the app version that uses those functions is live.
-- Running it earlier breaks Add Item, Update Qty and Edit cost in the previous app version.
begin;

-- >>> shared with schema.sql: direct access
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
-- <<< shared

revoke execute on function public.allows_decimals(text) from authenticated;

commit;
