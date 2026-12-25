-- Makes item history append-only and stamps who/when on the server. Run once in Supabase Dashboard → SQL Editor.
begin;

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

commit;
