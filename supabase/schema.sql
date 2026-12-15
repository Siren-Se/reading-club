create table public.seasons (
 id text primary key check (id ~ '^[a-z0-9-]+$'),
 title text not null, book_title text not null, author text not null,
 published boolean not null default false,
 created_at timestamptz not null default now()
);
create table public.stages (
 season_id text not null references public.seasons(id) on delete cascade,
 stage_no smallint not null check(stage_no between 0 and 100),
 title text not null, reading_range text not null,
 is_final boolean not null default false,
 primary key(season_id,stage_no)
);
create unique index one_final_stage on public.stages(season_id) where is_final;
create table public.profiles (
 user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
 display_name text not null check(char_length(trim(display_name)) between 1 and 80),
 created_at timestamptz not null default now()
);
create table public.memberships (
 user_id uuid not null references public.profiles(user_id) on delete cascade default auth.uid(),
 season_id text not null references public.seasons(id) on delete cascade,
 joined_at timestamptz not null default now(),
 primary key(user_id,season_id)
);
create index memberships_season_idx on public.memberships(season_id);
create table public.stage_progress (
 user_id uuid not null default auth.uid(),
 season_id text not null,
 stage_no smallint not null,
 completed_at timestamptz not null default now(),
 primary key(user_id,season_id,stage_no),
 foreign key(user_id,season_id) references public.memberships(user_id,season_id) on delete cascade,
 foreign key(season_id,stage_no) references public.stages(season_id,stage_no) on delete cascade
);
create index stage_progress_stage_idx on public.stage_progress(season_id,stage_no);
create table public.stage_materials (
 season_id text not null, stage_no smallint not null,
 phase text not null check(phase in ('before','after')),
 content jsonb not null check(jsonb_typeof(content)='object'),
 primary key(season_id,stage_no,phase),
 foreign key(season_id,stage_no) references public.stages(season_id,stage_no) on delete cascade
);
create table public.journal_entries (
 user_id uuid not null default auth.uid(),
 season_id text not null, stage_no smallint not null,
 notes text not null default '' check(char_length(notes)<=20000),
 favorite_quote text not null default '' check(char_length(favorite_quote)<=2000),
 emotion text check(emotion in ('sad','anxious','calm','tender','happy','delighted','other')),
 primary key(user_id,season_id,stage_no),
 foreign key(user_id,season_id) references public.memberships(user_id,season_id) on delete cascade,
 foreign key(season_id,stage_no) references public.stages(season_id,stage_no) on delete cascade
);
create index journal_entries_stage_idx on public.journal_entries(season_id,stage_no);
create table public.time_capsules (
 user_id uuid not null default auth.uid(), season_id text not null,
 answers jsonb not null check(jsonb_typeof(answers)='object' and octet_length(answers::text)<=20000),
 sealed_at timestamptz not null default now(),
 primary key(user_id,season_id),
 foreign key(user_id,season_id) references public.memberships(user_id,season_id) on delete cascade
);
create table public.reviews (
 user_id uuid not null default auth.uid(), season_id text not null,
 rating smallint check(rating between 1 and 5),
 body text not null default '' check(char_length(body)<=20000),
 primary key(user_id,season_id),
 foreign key(user_id,season_id) references public.memberships(user_id,season_id) on delete cascade
);
create table public.reader_votes (
 user_id uuid not null default auth.uid(), season_id text not null, stage_no smallint not null,
 choice text not null check(char_length(trim(choice)) between 1 and 120),
 primary key(user_id,season_id,stage_no),
 foreign key(user_id,season_id) references public.memberships(user_id,season_id) on delete cascade,
 foreign key(season_id,stage_no) references public.stages(season_id,stage_no) on delete cascade
);
create index reader_votes_stage_idx on public.reader_votes(season_id,stage_no);
alter table public.seasons enable row level security;
revoke all on public.seasons from public, anon, authenticated;
grant all on public.seasons to service_role;
alter table public.stages enable row level security;
revoke all on public.stages from public, anon, authenticated;
grant all on public.stages to service_role;
alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
grant all on public.profiles to service_role;
alter table public.memberships enable row level security;
revoke all on public.memberships from public, anon, authenticated;
grant all on public.memberships to service_role;
alter table public.stage_progress enable row level security;
revoke all on public.stage_progress from public, anon, authenticated;
grant all on public.stage_progress to service_role;
alter table public.stage_materials enable row level security;
revoke all on public.stage_materials from public, anon, authenticated;
grant all on public.stage_materials to service_role;
alter table public.journal_entries enable row level security;
revoke all on public.journal_entries from public, anon, authenticated;
grant all on public.journal_entries to service_role;
alter table public.time_capsules enable row level security;
revoke all on public.time_capsules from public, anon, authenticated;
grant all on public.time_capsules to service_role;
alter table public.reviews enable row level security;
revoke all on public.reviews from public, anon, authenticated;
grant all on public.reviews to service_role;
alter table public.reader_votes enable row level security;
revoke all on public.reader_votes from public, anon, authenticated;
grant all on public.reader_votes to service_role;
grant select on public.seasons, public.stages to anon, authenticated;
create policy published_seasons on public.seasons for select to anon, authenticated using (published);
create policy published_stages on public.stages for select to anon, authenticated using (exists(select 1 from public.seasons s where s.id=season_id and s.published));
grant select on public.stage_materials to authenticated;
create policy readable_materials on public.stage_materials for select to authenticated using (
 exists(select 1 from public.memberships m where m.user_id=(select auth.uid()) and m.season_id=stage_materials.season_id)
 and exists(select 1 from public.seasons s where s.id=stage_materials.season_id and s.published)
 and (phase='before' or exists(select 1 from public.stage_progress p where p.user_id=(select auth.uid()) and p.season_id=stage_materials.season_id and p.stage_no=stage_materials.stage_no))
);
grant select, insert on public.profiles to authenticated;
create policy own_select on public.profiles for select to authenticated using ((select auth.uid())=user_id);
create policy own_insert on public.profiles for insert to authenticated with check ((select auth.uid())=user_id);
grant update(display_name) on public.profiles to authenticated;
create policy own_update on public.profiles for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
grant select, insert on public.memberships to authenticated;
create policy own_select on public.memberships for select to authenticated using ((select auth.uid())=user_id);
create policy own_insert on public.memberships for insert to authenticated with check ((select auth.uid())=user_id and exists(select 1 from public.seasons s where s.id=season_id and s.published));
grant select, insert on public.stage_progress to authenticated;
create policy own_select on public.stage_progress for select to authenticated using ((select auth.uid())=user_id);
create policy own_insert on public.stage_progress for insert to authenticated with check ((select auth.uid())=user_id);
grant select, insert on public.journal_entries to authenticated;
create policy own_select on public.journal_entries for select to authenticated using ((select auth.uid())=user_id);
create policy own_insert on public.journal_entries for insert to authenticated with check ((select auth.uid())=user_id);
grant update(notes,favorite_quote,emotion) on public.journal_entries to authenticated;
create policy own_update on public.journal_entries for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
grant delete on public.journal_entries to authenticated;
create policy own_delete on public.journal_entries for delete to authenticated using ((select auth.uid())=user_id);
grant select, insert on public.reviews to authenticated;
create policy own_select on public.reviews for select to authenticated using ((select auth.uid())=user_id);
create policy own_insert on public.reviews for insert to authenticated with check ((select auth.uid())=user_id);
grant update(rating,body) on public.reviews to authenticated;
create policy own_update on public.reviews for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
grant delete on public.reviews to authenticated;
create policy own_delete on public.reviews for delete to authenticated using ((select auth.uid())=user_id);
grant select, insert on public.reader_votes to authenticated;
create policy own_select on public.reader_votes for select to authenticated using ((select auth.uid())=user_id);
create policy own_insert on public.reader_votes for insert to authenticated with check ((select auth.uid())=user_id);
grant update(choice) on public.reader_votes to authenticated;
create policy own_update on public.reader_votes for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
grant delete on public.reader_votes to authenticated;
create policy own_delete on public.reader_votes for delete to authenticated using ((select auth.uid())=user_id);
grant select, insert on public.time_capsules to authenticated;
create policy capsule_read_after_final on public.time_capsules for select to authenticated using ((select auth.uid())=user_id and exists(select 1 from public.stages s join public.stage_progress p on p.season_id=s.season_id and p.stage_no=s.stage_no where s.season_id=time_capsules.season_id and s.is_final and p.user_id=(select auth.uid())));
create policy capsule_seal_before_final on public.time_capsules for insert to authenticated with check ((select auth.uid())=user_id and not exists(select 1 from public.stages s join public.stage_progress p on p.season_id=s.season_id and p.stage_no=s.stage_no where s.season_id=time_capsules.season_id and s.is_final and p.user_id=(select auth.uid())));
insert into public.seasons(id,title,book_title,author) values ('christmas-flight','Рейс до Різдва','Святковий роман','Кетрін Волш');
insert into public.stages(season_id,stage_no,title,reading_range,is_final) values
('christmas-flight',0,'Оголошено посадку','Знайомство',false),
('christmas-flight',1,'Привіт, незнайомцю!','Пролог + 1–2',false),
('christmas-flight',2,'Рейс скасовано','3–5',false),
('christmas-flight',3,'За межами маршруту','6–9',false),
('christmas-flight',4,'Нездійснені плани','10–12',false),
('christmas-flight',5,'Різдво в Лондоні','13–16',false),
('christmas-flight',6,'Ближче до дому','17–20',false),
('christmas-flight',7,'Маленькі дива','21–23',false),
('christmas-flight',8,'Там, де тебе чекають','24–26',false),
('christmas-flight',9,'Пункт призначення','27–28 + епілог',true),
('christmas-flight',10,'Поцілунок під омелою','Бонус',false);
