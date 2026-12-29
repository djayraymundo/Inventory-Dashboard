-- Stops anyone calling the new-account trigger function directly. The trigger itself keeps working.
-- Run once in Supabase Dashboard → SQL Editor.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
