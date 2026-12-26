-- 0001_book_init.sql — BookFast schema (shared shipfast-ai Supabase project)
--
-- Every object is prefixed `book_` so it can live next to the shipfast-ai /
-- music_ / drama_ / club_ tables in project oxmahiukcsptjjrufuaz.
--
-- Tables
--   book_wallets         — one row per user: paid_coins, bonus_coins, pass_expires_at
--   book_credit_ledger   — append-only coin movements (paid / bonus), idempotent by (user_id, ref)
--   book_passes          — 30/365-day all-access pass grants (idempotent by (user_id, ref))
--   book_unlocks         — books unlocked with coins or an active pass
--   book_downloads       — download log (license use record: book, lang, format)
--   book_polar_events    — Polar webhook idempotency (service role only)
--   book_bookmarks       — reader bookmarks (owner CRUD via RLS)
--
-- All tables have RLS enabled:
--   * wallet tables      → SELECT own rows only, no write policies
--     (writes happen exclusively through SECURITY DEFINER RPCs granted to service_role)
--   * book_polar_events  → no policies at all (service role only)
--   * book_bookmarks     → owner-only CRUD for authenticated users

-- ---------------------------------------------------------------------------
-- Wallet, ledger, pass, unlocks, downloads, bookmarks
-- ---------------------------------------------------------------------------
create table if not exists public.book_wallets (
  user_id uuid primary key references auth.users (id) on delete cascade,
  paid_coins integer not null default 0 check (paid_coins >= 0),
  bonus_coins integer not null default 0 check (bonus_coins >= 0),
  pass_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.book_credit_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  bucket text not null check (bucket in ('paid', 'bonus')),
  amount integer not null check (amount <> 0),
  reason text not null,
  ref text,
  created_at timestamptz not null default now()
);

create index if not exists book_credit_ledger_user_created_idx
  on public.book_credit_ledger (user_id, created_at desc);

create unique index if not exists book_credit_ledger_user_ref_uidx
  on public.book_credit_ledger (user_id, ref)
  where ref is not null;

create table if not exists public.book_passes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  days integer not null check (days > 0),
  reason text not null,
  ref text not null,
  created_at timestamptz not null default now()
);

create unique index if not exists book_passes_user_ref_uidx
  on public.book_passes (user_id, ref);

create table if not exists public.book_unlocks (
  user_id uuid not null references auth.users (id) on delete cascade,
  book_id text not null,
  unlocked_via text not null default 'coins' check (unlocked_via in ('coins', 'pass', 'free', 'promo')),
  cost integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (user_id, book_id)
);

create index if not exists book_unlocks_user_idx
  on public.book_unlocks (user_id, created_at desc);

create table if not exists public.book_downloads (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  book_id text not null,
  lang text not null default 'ko' check (lang in ('ko', 'en')),
  format text not null default 'epub' check (format in ('epub', 'pdf')),
  created_at timestamptz not null default now()
);

create index if not exists book_downloads_user_created_idx
  on public.book_downloads (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Polar webhook idempotency
-- ---------------------------------------------------------------------------
create table if not exists public.book_polar_events (
  event_id text primary key,
  type text not null,
  status text not null default 'received',
  processed_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Reader bookmarks (찜한 책)
-- ---------------------------------------------------------------------------
create table if not exists public.book_bookmarks (
  user_id uuid not null references auth.users (id) on delete cascade,
  book_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, book_id)
);

create index if not exists book_bookmarks_user_idx
  on public.book_bookmarks (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.book_wallets enable row level security;
alter table public.book_credit_ledger enable row level security;
alter table public.book_passes enable row level security;
alter table public.book_unlocks enable row level security;
alter table public.book_downloads enable row level security;
alter table public.book_polar_events enable row level security;
alter table public.book_bookmarks enable row level security;

drop policy if exists "book_wallets_select_own" on public.book_wallets;
create policy "book_wallets_select_own"
  on public.book_wallets for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "book_credit_ledger_select_own" on public.book_credit_ledger;
create policy "book_credit_ledger_select_own"
  on public.book_credit_ledger for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "book_passes_select_own" on public.book_passes;
create policy "book_passes_select_own"
  on public.book_passes for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "book_unlocks_select_own" on public.book_unlocks;
create policy "book_unlocks_select_own"
  on public.book_unlocks for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "book_downloads_select_own" on public.book_downloads;
create policy "book_downloads_select_own"
  on public.book_downloads for select
  to authenticated
  using (auth.uid() = user_id);

-- No write policies on wallet tables: a signed-in user can never grant
-- themselves coins, pass days or unlocks. Writes go through the SECURITY
-- DEFINER functions below (execute granted to service_role only).

revoke insert, update, delete, truncate on
  public.book_wallets,
  public.book_credit_ledger,
  public.book_passes,
  public.book_unlocks,
  public.book_downloads,
  public.book_polar_events
from anon, authenticated;

-- Bookmarks: owner-only CRUD through RLS
drop policy if exists "book_bookmarks_select_own" on public.book_bookmarks;
create policy "book_bookmarks_select_own"
  on public.book_bookmarks for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "book_bookmarks_insert_own" on public.book_bookmarks;
create policy "book_bookmarks_insert_own"
  on public.book_bookmarks for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "book_bookmarks_delete_own" on public.book_bookmarks;
create policy "book_bookmarks_delete_own"
  on public.book_bookmarks for delete
  to authenticated
  using (auth.uid() = user_id);

revoke all on public.book_bookmarks from anon;
grant select, insert, delete on public.book_bookmarks to authenticated;

-- ---------------------------------------------------------------------------
-- Trigger: every new auth user gets an empty wallet
-- ---------------------------------------------------------------------------
create or replace function public.book_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.book_wallets (user_id)
  values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists book_on_auth_user_created on auth.users;
create trigger book_on_auth_user_created
  after insert on auth.users
  for each row execute function public.book_handle_new_user();

-- ---------------------------------------------------------------------------
-- book_find_user_by_email — resolve a Polar customer email to a user id
-- ---------------------------------------------------------------------------
create or replace function public.book_find_user_by_email(p_email text)
returns uuid
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select id
    from auth.users
   where lower(email) = lower(p_email)
   order by created_at
   limit 1;
$$;

revoke all on function public.book_find_user_by_email(text) from public;
revoke all on function public.book_find_user_by_email(text) from anon;
revoke all on function public.book_find_user_by_email(text) from authenticated;
grant execute on function public.book_find_user_by_email(text) to service_role;

-- ---------------------------------------------------------------------------
-- book_grant_coins — add paid and/or bonus coins (idempotent on p_ref)
-- ---------------------------------------------------------------------------
create or replace function public.book_grant_coins(
  p_user_id uuid,
  p_paid integer,
  p_bonus integer,
  p_reason text,
  p_ref text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_paid integer := coalesce(p_paid, 0);
  v_bonus integer := coalesce(p_bonus, 0);
  v_wallet record;
begin
  if p_user_id is null then
    raise exception 'p_user_id is required' using errcode = '22004';
  end if;
  if v_paid < 0 or v_bonus < 0 then
    raise exception 'coin amounts must be >= 0' using errcode = '22023';
  end if;
  if p_ref is null or length(btrim(p_ref)) = 0 then
    raise exception 'p_ref is required' using errcode = '22023';
  end if;
  if v_paid = 0 and v_bonus = 0 then
    return jsonb_build_object('ok', true, 'status', 'noop');
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 8));

  if exists (
    select 1 from public.book_credit_ledger
     where user_id = p_user_id and ref in (p_ref || ':paid', p_ref || ':bonus')
  ) then
    select paid_coins, bonus_coins, pass_expires_at into v_wallet
      from public.book_wallets where user_id = p_user_id;
    return jsonb_build_object(
      'ok', true,
      'status', 'duplicate',
      'wallet', jsonb_build_object(
        'paid', coalesce(v_wallet.paid_coins, 0),
        'bonus', coalesce(v_wallet.bonus_coins, 0),
        'passExpiresAt', v_wallet.pass_expires_at
      )
    );
  end if;

  insert into public.book_wallets (user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;

  if v_paid > 0 then
    insert into public.book_credit_ledger (user_id, bucket, amount, reason, ref)
    values (p_user_id, 'paid', v_paid, p_reason, p_ref || ':paid');
  end if;
  if v_bonus > 0 then
    insert into public.book_credit_ledger (user_id, bucket, amount, reason, ref)
    values (p_user_id, 'bonus', v_bonus, p_reason, p_ref || ':bonus');
  end if;

  update public.book_wallets
     set paid_coins = paid_coins + v_paid,
         bonus_coins = bonus_coins + v_bonus,
         updated_at = now()
   where user_id = p_user_id
  returning paid_coins, bonus_coins, pass_expires_at into v_wallet;

  return jsonb_build_object(
    'ok', true,
    'status', 'granted',
    'wallet', jsonb_build_object(
      'paid', v_wallet.paid_coins,
      'bonus', v_wallet.bonus_coins,
      'passExpiresAt', v_wallet.pass_expires_at
    )
  );
end;
$$;

revoke all on function public.book_grant_coins(uuid, integer, integer, text, text) from public;
revoke all on function public.book_grant_coins(uuid, integer, integer, text, text) from anon;
revoke all on function public.book_grant_coins(uuid, integer, integer, text, text) from authenticated;
grant execute on function public.book_grant_coins(uuid, integer, integer, text, text) to service_role;

-- ---------------------------------------------------------------------------
-- book_grant_pass — extend the all-access pass by p_days (idempotent on p_ref)
-- ---------------------------------------------------------------------------
create or replace function public.book_grant_pass(
  p_user_id uuid,
  p_days integer,
  p_reason text,
  p_ref text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_expires timestamptz;
begin
  if p_user_id is null then
    raise exception 'p_user_id is required' using errcode = '22004';
  end if;
  if p_days is null or p_days <= 0 then
    raise exception 'p_days must be > 0' using errcode = '22023';
  end if;
  if p_ref is null or length(btrim(p_ref)) = 0 then
    raise exception 'p_ref is required' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 8));

  if exists (
    select 1 from public.book_passes
     where user_id = p_user_id and ref = p_ref
  ) then
    select pass_expires_at into v_expires from public.book_wallets where user_id = p_user_id;
    return jsonb_build_object('ok', true, 'status', 'duplicate', 'passExpiresAt', v_expires);
  end if;

  insert into public.book_wallets (user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;

  update public.book_wallets
     set pass_expires_at = greatest(coalesce(pass_expires_at, now()), now()) + make_interval(days => p_days),
         updated_at = now()
   where user_id = p_user_id
  returning pass_expires_at into v_expires;

  insert into public.book_passes (user_id, days, reason, ref)
  values (p_user_id, p_days, p_reason, p_ref);

  return jsonb_build_object('ok', true, 'status', 'granted', 'passExpiresAt', v_expires);
end;
$$;

revoke all on function public.book_grant_pass(uuid, integer, text, text) from public;
revoke all on function public.book_grant_pass(uuid, integer, text, text) from anon;
revoke all on function public.book_grant_pass(uuid, integer, text, text) from authenticated;
grant execute on function public.book_grant_pass(uuid, integer, text, text) to service_role;

-- ---------------------------------------------------------------------------
-- book_unlock — unlock one book: free → already → active pass → coins
-- (bonus coins are spent first, then paid coins)
--
-- A book unlocked through a pass keeps unlocked_via = 'pass' while the pass is
-- active. Once the pass has expired that row no longer grants access, and a
-- later coin unlock upgrades the same row to 'coins' (it is NOT reported as
-- "already"). Books unlocked with coins stay unlocked for good.
-- ---------------------------------------------------------------------------
create or replace function public.book_unlock(
  p_user_id uuid,
  p_book_id text,
  p_cost integer,
  p_free boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_wallet record;
  v_cost integer := greatest(coalesce(p_cost, 0), 0);
  v_existing record;
  v_bonus_use integer;
  v_paid_use integer;
  v_pass boolean;
begin
  if p_user_id is null then
    raise exception 'p_user_id is required' using errcode = '22004';
  end if;
  if p_book_id is null or length(btrim(p_book_id)) = 0 then
    raise exception 'p_book_id is required' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 8));

  insert into public.book_wallets (user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;

  select paid_coins, bonus_coins, pass_expires_at
    into v_wallet
    from public.book_wallets
   where user_id = p_user_id
     for update;

  if coalesce(p_free, false) then
    insert into public.book_unlocks (user_id, book_id, unlocked_via, cost)
    values (p_user_id, p_book_id, 'free', 0)
    on conflict (user_id, book_id) do update
      set unlocked_via = 'free', cost = 0, created_at = now()
      where public.book_unlocks.unlocked_via = 'pass';
    return jsonb_build_object(
      'ok', true, 'status', 'free', 'cost', 0,
      'wallet', jsonb_build_object('paid', v_wallet.paid_coins, 'bonus', v_wallet.bonus_coins, 'passExpiresAt', v_wallet.pass_expires_at)
    );
  end if;

  select unlocked_via, cost into v_existing
    from public.book_unlocks
   where user_id = p_user_id and book_id = p_book_id
     for update;

  if found and v_existing.unlocked_via <> 'pass' then
    return jsonb_build_object(
      'ok', true, 'status', 'already', 'cost', 0,
      'wallet', jsonb_build_object('paid', v_wallet.paid_coins, 'bonus', v_wallet.bonus_coins, 'passExpiresAt', v_wallet.pass_expires_at)
    );
  end if;

  v_pass := v_wallet.pass_expires_at is not null and v_wallet.pass_expires_at > now();
  if v_pass then
    insert into public.book_unlocks (user_id, book_id, unlocked_via, cost)
    values (p_user_id, p_book_id, 'pass', 0)
    on conflict (user_id, book_id) do update
      set unlocked_via = 'pass', cost = 0, created_at = now()
      where public.book_unlocks.unlocked_via = 'pass';
    return jsonb_build_object(
      'ok', true, 'status', 'pass', 'cost', 0,
      'wallet', jsonb_build_object('paid', v_wallet.paid_coins, 'bonus', v_wallet.bonus_coins, 'passExpiresAt', v_wallet.pass_expires_at)
    );
  end if;

  if v_cost < 1 then
    return jsonb_build_object('ok', false, 'status', 'invalid_cost', 'cost', v_cost);
  end if;

  if (v_wallet.paid_coins + v_wallet.bonus_coins) < v_cost then
    return jsonb_build_object(
      'ok', false, 'status', 'insufficient_coins', 'cost', v_cost,
      'wallet', jsonb_build_object('paid', v_wallet.paid_coins, 'bonus', v_wallet.bonus_coins, 'passExpiresAt', v_wallet.pass_expires_at)
    );
  end if;

  v_bonus_use := least(v_wallet.bonus_coins, v_cost);
  v_paid_use := v_cost - v_bonus_use;

  if v_bonus_use > 0 then
    insert into public.book_credit_ledger (user_id, bucket, amount, reason, ref)
    values (p_user_id, 'bonus', -v_bonus_use, 'unlock:' || p_book_id, 'unlock:' || p_book_id || ':bonus');
  end if;
  if v_paid_use > 0 then
    insert into public.book_credit_ledger (user_id, bucket, amount, reason, ref)
    values (p_user_id, 'paid', -v_paid_use, 'unlock:' || p_book_id, 'unlock:' || p_book_id || ':paid');
  end if;

  update public.book_wallets
     set bonus_coins = bonus_coins - v_bonus_use,
         paid_coins = paid_coins - v_paid_use,
         updated_at = now()
   where user_id = p_user_id
  returning paid_coins, bonus_coins, pass_expires_at into v_wallet;

  insert into public.book_unlocks (user_id, book_id, unlocked_via, cost)
  values (p_user_id, p_book_id, 'coins', v_cost)
  on conflict (user_id, book_id) do update
    set unlocked_via = 'coins', cost = excluded.cost, created_at = now();

  return jsonb_build_object(
    'ok', true, 'status', 'unlocked', 'cost', v_cost,
    'wallet', jsonb_build_object('paid', v_wallet.paid_coins, 'bonus', v_wallet.bonus_coins, 'passExpiresAt', v_wallet.pass_expires_at)
  );
end;
$$;

revoke all on function public.book_unlock(uuid, text, integer, boolean) from public;
revoke all on function public.book_unlock(uuid, text, integer, boolean) from anon;
revoke all on function public.book_unlock(uuid, text, integer, boolean) from authenticated;
grant execute on function public.book_unlock(uuid, text, integer, boolean) to service_role;

-- ---------------------------------------------------------------------------
-- book_log_download — append one download row (license use record)
-- ---------------------------------------------------------------------------
create or replace function public.book_log_download(
  p_user_id uuid,
  p_book_id text,
  p_lang text default 'ko',
  p_format text default 'epub'
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_lang text := coalesce(nullif(btrim(p_lang), ''), 'ko');
  v_format text := coalesce(nullif(btrim(p_format), ''), 'epub');
begin
  if p_user_id is null or p_book_id is null then
    raise exception 'p_user_id and p_book_id are required' using errcode = '22004';
  end if;
  if v_lang not in ('ko', 'en') then
    raise exception 'p_lang must be ko or en' using errcode = '22023';
  end if;
  if v_format not in ('epub', 'pdf') then
    raise exception 'p_format must be epub or pdf' using errcode = '22023';
  end if;
  insert into public.book_downloads (user_id, book_id, lang, format)
  values (p_user_id, p_book_id, v_lang, v_format);
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.book_log_download(uuid, text, text, text) from public;
revoke all on function public.book_log_download(uuid, text, text, text) from anon;
revoke all on function public.book_log_download(uuid, text, text, text) from authenticated;
grant execute on function public.book_log_download(uuid, text, text, text) to service_role;
