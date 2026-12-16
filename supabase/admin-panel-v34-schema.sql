-- Reading Club v34: admin authorization, statistics, editorial tools.
-- Existing member data and material contents are not modified by installation.
create table reading_private.club_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_at timestamptz not null default now()
);
alter table reading_private.club_admins enable row level security;
revoke all on reading_private.club_admins from public, anon, authenticated;
create table reading_private.admin_events (
  id bigint generated always as identity primary key,
  actor uuid references auth.users(id) on delete set null,
  action text not null,
  season_id text,
  stage_no smallint,
  occurred_at timestamptz not null default now(),
  previous jsonb
);
alter table reading_private.admin_events enable row level security;
revoke all on reading_private.admin_events from public, anon, authenticated;

-- Administrator enrollment was performed in the deployment migration after
-- verifying the unique existing preview account. The identity check and grant
-- are deliberately not included in this public source copy. On a new project,
-- provision a verified administrator separately through a trusted DB session.

alter table public.seasons add column registration_open boolean not null default true;
alter policy own_insert on public.memberships with check (
 user_id=(select auth.uid()) and exists(
  select 1 from public.seasons s where s.id=memberships.season_id and s.registration_open
 )
);

create function reading_private.admin_allowed() returns boolean
language sql stable security definer set search_path='' as $$
 select (select auth.uid()) is not null and exists(
   select 1 from reading_private.club_admins a where a.user_id=(select auth.uid())
 );
$$;
revoke all on function reading_private.admin_allowed() from public,anon,authenticated;
grant execute on function reading_private.admin_allowed() to authenticated;
create function public.rc_admin_status() returns boolean
language sql stable security invoker set search_path='' as $$
 select reading_private.admin_allowed();
$$;
revoke all on function public.rc_admin_status() from public,anon,authenticated;
grant execute on function public.rc_admin_status() to authenticated;

create function reading_private.admin_panel(p_action text,p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 sid text := p_data->>'season';
 st smallint;
 se public.seasons%rowtype;
 stage public.stages%rowtype;
 bef jsonb; aft jsonb; new_bef jsonb; new_aft jsonb;
 version text; ret jsonb; v jsonb; k text;
 days int; offs int; lim int; needle text; filter_state text;
 stage_count int; main_count int;
 has_votes boolean; is_draft boolean; wanted_final boolean;
 title_text text; range_text text; book_text text; author_text text;
begin
 if not reading_private.admin_allowed() then raise exception 'Admin access required' using errcode='42501'; end if;
 if p_data is null or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>150000 then raise exception 'Invalid request'; end if;
 if p_action='list' then
  return jsonb_build_object('profiles',(select count(*) from public.profiles),
    'seasons',coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'title',s.title,'book_title',s.book_title,'author',s.author,'published',s.published,'registration_open',s.registration_open,'created_at',s.created_at,'implemented',s.id='christmas-flight','stages',(select count(*) from public.stages x where x.season_id=s.id),'members',(select count(*) from public.memberships m where m.season_id=s.id),'preview',(select exists(select 1 from reading_private.season_preview_access a where a.season_id=s.id))) order by s.created_at,s.id) from public.seasons s),'[]'::jsonb));
 end if;
 if p_action='audit' then
  return coalesce((select jsonb_agg(to_jsonb(e) order by e.id desc) from (select id,action,season_id,stage_no,occurred_at from reading_private.admin_events order by id desc limit 30) e),'[]'::jsonb);
 end if;
 if p_action='create_season' then
  sid:=p_data->>'id'; title_text:=btrim(p_data->>'title');book_text:=btrim(p_data->>'book_title');author_text:=btrim(p_data->>'author');
  if sid is null or sid !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(sid)>80 or length(sid)<3
    or coalesce(length(title_text),0) not between 1 and 180 or coalesce(length(book_text),0) not between 1 and 180 or coalesce(length(author_text),0) not between 1 and 180 then raise exception 'Invalid season fields'; end if;
  insert into public.seasons(id,title,book_title,author,published,registration_open) values(sid,title_text,book_text,author_text,false,false);
  insert into reading_private.admin_events(actor,action,season_id) values(auth.uid(),'create_season',sid);
  return jsonb_build_object('id',sid);
 end if;
 select * into se from public.seasons where id=sid for update;
 if not found then raise exception 'Unknown season'; end if;
 select count(*),count(*) filter(where stage_no<=(select min(stage_no) from public.stages where season_id=sid and is_final))
 into stage_count,main_count from public.stages where season_id=sid;
 is_draft:=not se.published and sid<>'christmas-flight' and not exists(select 1 from public.memberships where season_id=sid);
 if p_action='overview' or p_action='participants' then
  days:=coalesce((p_data->>'days')::int,30); if days not in (7,30,90) then raise exception 'Invalid period'; end if;
  if p_action='overview' then
   with members as (select m.user_id,m.joined_at from public.memberships m where m.season_id=sid),
   prog as (select p.user_id,p.stage_no,p.completed_at from public.stage_progress p join members m on m.user_id=p.user_id where p.season_id=sid),
   each_member as (select m.user_id,m.joined_at,count(p.stage_no) as completed,
     count(p.stage_no) filter(where p.stage_no<=(select min(stage_no) from public.stages where season_id=sid and is_final)) as main_done,
     greatest(m.joined_at,max(p.completed_at)) as last_action from members m left join prog p on p.user_id=m.user_id group by m.user_id,m.joined_at),
   daily as (select (now() at time zone 'Europe/Kyiv')::date-i as day from generate_series(0,days-1) g(i))
   select jsonb_build_object(
    'members',(select count(*) from members),'started',(select count(*) from each_member where completed>0),
    'main_finished',(select count(*) from each_member where main_count>0 and main_done=main_count),
    'all_finished',(select count(*) from each_member where stage_count>0 and completed=stage_count),
    'active7',(select count(*) from each_member where last_action>=now()-interval '7 days'),
    'active30',(select count(*) from each_member where last_action>=now()-interval '30 days'),
    'new_period',(select count(*) from members where (joined_at at time zone 'Europe/Kyiv')::date>=(now() at time zone 'Europe/Kyiv')::date-(days-1)),
    'completions_period',(select count(*) from prog where (completed_at at time zone 'Europe/Kyiv')::date>=(now() at time zone 'Europe/Kyiv')::date-(days-1)),
    'completions_total',(select count(*) from prog),
    'votes',(select count(*) from public.reader_votes v join members m on m.user_id=v.user_id where v.season_id=sid),
    'voters',(select count(distinct v.user_id) from public.reader_votes v join members m on m.user_id=v.user_id where v.season_id=sid),
    'journals',(select count(*) from public.journal_entries j join members m on m.user_id=j.user_id where j.season_id=sid),
    'capsules',(select count(*) from public.time_capsules c join members m on m.user_id=c.user_id where c.season_id=sid),
    'reviews',(select count(*) from public.reviews r join members m on m.user_id=r.user_id where r.season_id=sid),
    'stage_count',stage_count,
    'days',(select jsonb_agg(jsonb_build_object('date',d.day,'joined',(select count(*) from members where (joined_at at time zone 'Europe/Kyiv')::date=d.day),'done',(select count(*) from prog where (completed_at at time zone 'Europe/Kyiv')::date=d.day)) order by d.day) from daily d),
    'stages',coalesce((select jsonb_agg(jsonb_build_object('stage_no',s.stage_no,'title',s.title,'range',s.reading_range,'completed',(select count(*) from prog p where p.stage_no=s.stage_no),'votes',(select count(*) from public.reader_votes v join members m on m.user_id=v.user_id where v.season_id=sid and v.stage_no=s.stage_no)) order by s.stage_no) from public.stages s where s.season_id=sid),'[]'::jsonb)
   ) into ret;
   return ret;
  end if;
  offs:=greatest(0,least(coalesce((p_data->>'offset')::int,0),1000000));lim:=greatest(1,least(coalesce((p_data->>'limit')::int,25),100));needle:=lower(left(btrim(coalesce(p_data->>'search','')),80));filter_state:=coalesce(p_data->>'status','all');
  if filter_state not in ('all','new','reading','main','full','active7','active30') then raise exception 'Invalid filter'; end if;
  with people as (
   select m.user_id,coalesce(p.display_name,'Без читацького імені') as name,m.joined_at,
     count(g.stage_no) as completed,
     count(g.stage_no) filter(where g.stage_no<=(select min(stage_no) from public.stages where season_id=sid and is_final)) as main_done,
     max(g.completed_at) as last_read,
     greatest(m.joined_at,max(g.completed_at)) as last_action
   from public.memberships m left join public.profiles p on p.user_id=m.user_id left join public.stage_progress g on g.user_id=m.user_id and g.season_id=m.season_id
   where m.season_id=sid group by m.user_id,p.display_name,m.joined_at),
  states as (select *,case when stage_count>0 and completed=stage_count then 'full' when main_count>0 and main_done=main_count then 'main' when completed>0 then 'reading' else 'new' end as state from people),
  filtered as (select * from states where strpos(lower(name),needle)>0 and (filter_state='all' or state=filter_state or filter_state='active7' and last_action>=now()-interval '7 days' or filter_state='active30' and last_action>=now()-interval '30 days')),
  paged as (select * from filtered order by last_action desc,name,user_id limit lim offset offs)
  select jsonb_build_object('total',(select count(*) from filtered),'stage_count',stage_count,
    'rows',coalesce((select jsonb_agg(jsonb_build_object('name',name,'joined_at',joined_at,'completed',completed,'last_read',last_read,'last_action',last_action,'state',state) order by last_action desc,name,user_id) from paged),'[]'::jsonb)) into ret;
  return ret;
 end if;
 if p_action='season' then
  return jsonb_build_object('id',se.id,'title',se.title,'book_title',se.book_title,'author',se.author,'published',se.published,'registration_open',se.registration_open,'implemented',sid='christmas-flight','draft_editable',is_draft,'stages',coalesce((select jsonb_agg(jsonb_build_object('stage_no',s.stage_no,'title',s.title,'reading_range',s.reading_range,'is_final',s.is_final,'before_ready',exists(select 1 from public.stage_materials m where m.season_id=sid and m.stage_no=s.stage_no and m.phase='before'),'after_ready',exists(select 1 from public.stage_materials m where m.season_id=sid and m.stage_no=s.stage_no and m.phase='after')) order by s.stage_no) from public.stages s where s.season_id=sid),'[]'::jsonb));
 end if;
 if p_action='save_season' then
  if not is_draft then raise exception 'Only draft metadata can be changed here'; end if;
  title_text:=btrim(p_data->>'title');book_text:=btrim(p_data->>'book_title');author_text:=btrim(p_data->>'author');
  if coalesce(length(title_text),0) not between 1 and 180 or coalesce(length(book_text),0) not between 1 and 180 or coalesce(length(author_text),0) not between 1 and 180 then raise exception 'Invalid metadata'; end if;
  update public.seasons set title=title_text, book_title=book_text, author=author_text where id=sid;
  insert into reading_private.admin_events(actor,action,season_id,previous) values(auth.uid(),p_action,sid,to_jsonb(se)); return jsonb_build_object('ok',true);
 end if;
 if p_action='registration' then
  if not se.published or sid<>'christmas-flight' or jsonb_typeof(p_data->'open') is distinct from 'boolean' then raise exception 'Registration control requires a published supported season'; end if;
  update public.seasons set registration_open=(p_data->>'open')::boolean where id=sid;
  insert into reading_private.admin_events(actor,action,season_id,previous) values(auth.uid(),case when (p_data->>'open')::boolean then 'registration_open' else 'registration_closed' end,sid,jsonb_build_object('registration_open',se.registration_open));return jsonb_build_object('ok',true);
 end if;
 if p_action='publish' then
  if sid<>'christmas-flight' or se.published or p_data->>'confirm' is distinct from 'ПУБЛІКУВАТИ' then raise exception 'Publication not authorized'; end if;
  if stage_count<>11 or (select count(*) from public.stages where season_id=sid and is_final)<>1 or exists(select 1 from generate_series(0,10) n where not exists(select 1 from public.stages s where s.season_id=sid and s.stage_no=n)) or exists(select 1 from public.stages s cross join (values('before'),('after')) ph(phase) where s.season_id=sid and not exists(select 1 from public.stage_materials m where m.season_id=sid and m.stage_no=s.stage_no and m.phase=ph.phase)) then raise exception 'Season materials are incomplete'; end if;
  update public.seasons set published=true,registration_open=true where id=sid;
  insert into reading_private.admin_events(actor,action,season_id,previous) values(auth.uid(),p_action,sid,jsonb_build_object('published',false,'registration_open',se.registration_open));return jsonb_build_object('ok',true);
 end if;
 if p_action='add_stage' then
  if not is_draft then raise exception 'Only unpublished empty draft seasons allow new stages'; end if;
  select coalesce(max(stage_no),-1)+1 into st from public.stages where season_id=sid;
  title_text:=btrim(p_data->>'title');range_text:=btrim(p_data->>'reading_range');
  if st>100 or coalesce(length(title_text),0) not between 1 and 180 or coalesce(length(range_text),0) not between 1 and 180 then raise exception 'Invalid stage'; end if;
  insert into public.stages(season_id,stage_no,title,reading_range) values(sid,st,title_text,range_text);
  -- Material rows are created on the first validated save.
  insert into reading_private.admin_events(actor,action,season_id,stage_no) values(auth.uid(),p_action,sid,st);
  return jsonb_build_object('stage_no',st);
 end if;
 if p_action not in ('editor','save_stage') then raise exception 'Unknown admin action'; end if;
 st:=(p_data->>'stage_no')::smallint;
 select * into stage from public.stages where season_id=sid and stage_no=st for update;
 if not found then raise exception 'Unknown stage'; end if;
 select content into bef from public.stage_materials where season_id=sid and stage_no=st and phase='before' for update;
 select content into aft from public.stage_materials where season_id=sid and stage_no=st and phase='after' for update;
 version:=md5(to_jsonb(stage)::text||coalesce(bef::text,'null')||coalesce(aft::text,'null'));
 has_votes:=se.published or exists(select 1 from public.reader_votes where season_id=sid and stage_no=st);
 if p_action='editor' then
  return jsonb_build_object('stage_no',stage.stage_no,'title',stage.title,'reading_range',stage.reading_range,'is_final',stage.is_final,'stage_editable',is_draft,'poll_locked',has_votes,'version',version,
   'before',jsonb_build_object('intro',coalesce(bef->>'intro',''),'focus',coalesce(bef->>'focus','')),
   'after',jsonb_build_object('analysis',coalesce(aft->>'analysis',''),'discussion',coalesce(aft->'discussion','[]'::jsonb),'editorial',coalesce(aft->>'editorial',''),'journal_prompt',coalesce(aft->>'journal_prompt',''),'poll_question',coalesce(aft->>'poll_question',''),'poll_options',coalesce(aft->'poll_options','[]'::jsonb),'discovery',coalesce(aft->>'discovery','')),
   'extras',coalesce((select jsonb_agg(key order by key) from jsonb_object_keys(coalesce(aft,'{}'::jsonb)) key where key not in ('analysis','discussion','editorial','journal_prompt','poll_question','poll_options','discovery')),'[]'::jsonb));
 end if;
 if p_data->>'version' is distinct from version then raise exception 'Material changed since loading; reload' using errcode='40001'; end if;
 new_bef:=p_data->'before';new_aft:=p_data->'after';
 if jsonb_typeof(new_bef) is distinct from 'object' or jsonb_typeof(new_aft) is distinct from 'object'
 or exists(select 1 from jsonb_object_keys(new_bef) as x(key) where key not in ('intro','focus'))
 or exists(select 1 from jsonb_object_keys(new_aft) as x(key) where key not in ('analysis','discussion','editorial','journal_prompt','poll_question','poll_options','discovery')) then raise exception 'Invalid material fields';end if;
 foreach k in array array['intro','focus'] loop
  if jsonb_typeof(new_bef->k) is distinct from 'string' or length(btrim(new_bef->>k)) not between 1 and 20000 then raise exception 'Invalid before material';end if;
 end loop;
 foreach k in array array['analysis','editorial','journal_prompt','poll_question','discovery'] loop
  if jsonb_typeof(new_aft->k) is distinct from 'string' or length(new_aft->>k)>20000 or (k in ('analysis','poll_question','journal_prompt') and length(btrim(new_aft->>k))=0) then raise exception 'Invalid after material';end if;
 end loop;
 foreach k in array array['discussion','poll_options'] loop
  if jsonb_typeof(new_aft->k) is distinct from 'array' then raise exception 'Invalid list';end if;
  if jsonb_array_length(new_aft->k)<(case when k='poll_options' then 2 else 1 end) or jsonb_array_length(new_aft->k)>30
  or exists(select 1 from jsonb_array_elements(new_aft->k) x where jsonb_typeof(x)<>'string' or length(btrim(x#>>'{}')) not between 1 and 2000)
  or (select count(distinct x) from jsonb_array_elements_text(new_aft->k) x)<>jsonb_array_length(new_aft->k) then raise exception 'Invalid list values';end if;
 end loop;
 if has_votes and (new_aft->'poll_question' is distinct from aft->'poll_question' or new_aft->'poll_options' is distinct from aft->'poll_options') then raise exception 'Poll with answers or published poll is immutable'; end if;
 if is_draft then
  title_text:=btrim(p_data->>'title');range_text:=btrim(p_data->>'reading_range');wanted_final:=(p_data->>'is_final')::boolean;
  if wanted_final is null or coalesce(length(title_text),0) not between 1 and 180 or coalesce(length(range_text),0) not between 1 and 180 then raise exception 'Invalid stage metadata';end if;
  if wanted_final and exists(select 1 from public.stages where season_id=sid and is_final and stage_no<>st) then raise exception 'Draft already has a final stage';end if;
  update public.stages set title=title_text,reading_range=range_text,is_final=wanted_final where season_id=sid and stage_no=st;
 end if;
 insert into reading_private.admin_events(actor,action,season_id,stage_no,previous) values(auth.uid(),p_action,sid,st,jsonb_build_object('stage',to_jsonb(stage),'before',bef,'after',aft));
 insert into public.stage_materials(season_id,stage_no,phase,content) values(sid,st,'before',coalesce(bef,'{}'::jsonb)||new_bef),(sid,st,'after',coalesce(aft,'{}'::jsonb)||new_aft)
 on conflict(season_id,stage_no,phase) do update set content=excluded.content;
 return jsonb_build_object('ok',true);
end;
$$;
revoke all on function reading_private.admin_panel(text,jsonb) from public,anon,authenticated;
grant execute on function reading_private.admin_panel(text,jsonb) to authenticated;
create function public.rc_admin_panel(p_action text,p_data jsonb default '{}'::jsonb) returns jsonb
language sql security invoker set search_path='' as $$
 select reading_private.admin_panel(p_action,p_data);
$$;
revoke all on function public.rc_admin_panel(text,jsonb) from public,anon,authenticated;
grant execute on function public.rc_admin_panel(text,jsonb) to authenticated;
