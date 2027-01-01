-- Additive staging migration. Existing winter rows/policies remain effective.
begin;
insert into public.seasons(id,title,book_title,author,published,registration_open)
values ('marsiyas','Марсіяс','Дім у волошковому морі','Т. Дж. Клюн',false,false);
create table public.ms2_pages (
 progress smallint not null check(progress between 0 and 12),
 path text not null check(char_length(path) <= 80),
 html text not null, primary key(progress,path)
);
create table public.ms2_config (
 progress smallint primary key check(progress between 0 and 12),
 content jsonb not null
);
create table public.ms2_assets (
 slug text primary key check(slug ~ '^[a-z0-9-]+$'),
 gate smallint not null check(gate between 0 and 12),
 payload text not null check(payload ~ '^data:image/webp;base64,')
);
create table public.ms2_letter (
 user_id uuid primary key default auth.uid() references public.profiles(user_id) on delete cascade,
 body text not null check(char_length(btrim(body)) between 1 and 12000)
);
create table public.ms2_keepsake (
 user_id uuid primary key default auth.uid() references public.profiles(user_id) on delete cascade,
 name text not null default '' check(char_length(name)<=60),
 place text not null default '' check(char_length(place)<=100),
 note text not null default '' check(char_length(note)<=1200)
);
-- Return -1 unless the caller can actually enter this season. Contiguous progress, not count.
create function reading_private.ms2_gate() returns integer language sql stable security definer set search_path='' as $$
 select case when auth.uid() is null or not exists(
   select 1 from public.memberships m join public.seasons s on s.id=m.season_id
   where m.user_id=auth.uid() and m.season_id='marsiyas' and
   (s.published or exists(select 1 from reading_private.season_preview_access a where a.user_id=auth.uid() and a.season_id='marsiyas'))
 ) then -1 else coalesce((
 select min(x)-1 from generate_series(1,12) x
 where not exists(select 1 from public.stage_progress p where p.user_id=auth.uid() and p.season_id='marsiyas' and p.stage_no=x)
 ),12) end
$$;
revoke all on function reading_private.ms2_gate() from public,anon,authenticated;
grant execute on function reading_private.ms2_gate() to authenticated;
create function reading_private.ms2_status() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('progress',reading_private.ms2_gate(),
 'sealed',case when reading_private.ms2_gate()>=0 then exists(select 1 from public.ms2_letter l where l.user_id=auth.uid()) else false end)
$$;
revoke all on function reading_private.ms2_status() from public,anon,authenticated;
grant execute on function reading_private.ms2_status() to authenticated;
create function public.rc_ms2_status() returns jsonb language sql stable security invoker set search_path='' as $$
 select reading_private.ms2_status()
$$;
revoke all on function public.rc_ms2_status() from public,anon,authenticated;
grant execute on function public.rc_ms2_status() to authenticated;
alter table public.ms2_pages enable row level security;
alter table public.ms2_config enable row level security;
alter table public.ms2_assets enable row level security;
alter table public.ms2_letter enable row level security;
alter table public.ms2_keepsake enable row level security;
revoke all on public.ms2_pages,public.ms2_config,public.ms2_assets,public.ms2_letter,public.ms2_keepsake from public,anon,authenticated;
grant select on public.ms2_pages,public.ms2_config,public.ms2_assets to authenticated;
grant select,insert on public.ms2_letter to authenticated;
grant select,insert,update on public.ms2_keepsake to authenticated;
create policy ms2_pages_read on public.ms2_pages for select to authenticated using(progress=(select reading_private.ms2_gate()));
create policy ms2_config_read on public.ms2_config for select to authenticated using(progress=(select reading_private.ms2_gate()));
create policy ms2_assets_read on public.ms2_assets for select to authenticated using(gate<=(select reading_private.ms2_gate()));
create policy ms2_letter_read on public.ms2_letter for select to authenticated using(user_id=(select auth.uid()) and (select reading_private.ms2_gate())=12);
create policy ms2_letter_seal on public.ms2_letter for insert to authenticated with check(user_id=(select auth.uid()) and (select reading_private.ms2_gate()) between 0 and 11);
create policy ms2_keepsake_read on public.ms2_keepsake for select to authenticated using(user_id=(select auth.uid()) and (select reading_private.ms2_gate())=12);
create policy ms2_keepsake_insert on public.ms2_keepsake for insert to authenticated with check(user_id=(select auth.uid()) and (select reading_private.ms2_gate())=12);
create policy ms2_keepsake_update on public.ms2_keepsake for update to authenticated using(user_id=(select auth.uid()) and (select reading_private.ms2_gate())=12) with check(user_id=(select auth.uid()) and (select reading_private.ms2_gate())=12);
-- Restrictive policies only constrain marsiyas; all other season IDs pass unchanged.
create policy ms2_sequential_progress on public.stage_progress as restrictive for insert to authenticated with check(
 season_id <> 'marsiyas' or ((select reading_private.ms2_gate())>=0 and stage_no=(select reading_private.ms2_gate())+1)
);
create policy ms2_journal_insert on public.journal_entries as restrictive for insert to authenticated with check(season_id <> 'marsiyas' or stage_no<=(select reading_private.ms2_gate()));
create policy ms2_journal_update on public.journal_entries as restrictive for update to authenticated using(season_id <> 'marsiyas' or stage_no<=(select reading_private.ms2_gate())) with check(season_id <> 'marsiyas' or stage_no<=(select reading_private.ms2_gate()));
create policy ms2_vote_insert on public.reader_votes as restrictive for insert to authenticated with check(season_id <> 'marsiyas' or stage_no<=(select reading_private.ms2_gate()));
create policy ms2_vote_update on public.reader_votes as restrictive for update to authenticated using(season_id <> 'marsiyas' or stage_no<=(select reading_private.ms2_gate())) with check(season_id <> 'marsiyas' or stage_no<=(select reading_private.ms2_gate()));
commit;
