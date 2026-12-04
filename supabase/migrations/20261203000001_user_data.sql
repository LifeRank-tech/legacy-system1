-- LEGACY SYSTEM — مخطط Supabase (آمن لإعادة التشغيل: لا DROP للبيانات ولا TRUNCATE)
-- نفّذه في: Supabase Dashboard → SQL Editor → New query → Run

create table if not exists public.user_data (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  version    integer not null default 1 check (version >= 1),
  updated_at timestamptz not null default now()
);

alter table public.user_data enable row level security;

-- صلاحيات الجدول: anon بلا أي وصول، authenticated على صفوفه فقط (RLS تفرض ذلك)
revoke all on public.user_data from anon;
grant select, insert, update, delete on public.user_data to authenticated;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='user_data' and policyname='user_data_select_own') then
    create policy user_data_select_own on public.user_data for select to authenticated
      using (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='user_data' and policyname='user_data_insert_own') then
    create policy user_data_insert_own on public.user_data for insert to authenticated
      with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='user_data' and policyname='user_data_update_own') then
    create policy user_data_update_own on public.user_data for update to authenticated
      using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='user_data' and policyname='user_data_delete_own') then
    create policy user_data_delete_own on public.user_data for delete to authenticated
      using (auth.uid() = user_id);
  end if;
end $$;

create or replace function public.touch_user_data()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end $$;

create or replace trigger user_data_touch
  before update on public.user_data
  for each row execute function public.touch_user_data();

-- تحقق سريع بعد التنفيذ (يجب أن يظهر rowsecurity = true و4 سياسات):
-- select tablename, rowsecurity from pg_tables where tablename = 'user_data';
-- select policyname, cmd from pg_policies where tablename = 'user_data';
