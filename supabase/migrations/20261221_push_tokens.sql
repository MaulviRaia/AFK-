-- Migrasi tabel public.push_tokens untuk menyimpan ExponentPushToken per perangkat pengguna
-- Disesuaikan dengan Supabase Postgres Best Practices (RLS initPlan caching + immutable search_path)

grant usage on schema public to authenticated;

create table if not exists public.push_tokens (
  id uuid not null default gen_random_uuid() primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  expo_push_token text not null unique,
  platform text not null default 'unknown',
  device_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Izin tabel untuk pengguna terautentikasi (Data API)
grant select, insert, update, delete on table public.push_tokens to authenticated;
alter table public.push_tokens enable row level security;

drop policy if exists "Pengguna dapat melihat token push milik sendiri" on public.push_tokens;
create policy "Pengguna dapat melihat token push milik sendiri"
  on public.push_tokens for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Pengguna dapat mendaftarkan token push milik sendiri" on public.push_tokens;
create policy "Pengguna dapat mendaftarkan token push milik sendiri"
  on public.push_tokens for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Pengguna dapat memperbarui token push milik sendiri" on public.push_tokens;
create policy "Pengguna dapat memperbarui token push milik sendiri"
  on public.push_tokens for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Pengguna dapat menghapus token push milik sendiri" on public.push_tokens;
create policy "Pengguna dapat menghapus token push milik sendiri"
  on public.push_tokens for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Index untuk mempercepat pembacaan dan pengurutan token milik pengguna
create index if not exists idx_push_tokens_user_id
  on public.push_tokens (user_id);

create index if not exists idx_push_tokens_updated_at
  on public.push_tokens (updated_at desc);

-- Trigger otomatis memperbarui kolom updated_at setiap baris diubah
create or replace function public.set_push_tokens_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_push_tokens_updated_at on public.push_tokens;
create trigger trg_push_tokens_updated_at
  before update on public.push_tokens
  for each row execute procedure public.set_push_tokens_updated_at();
