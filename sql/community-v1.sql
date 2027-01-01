-- Additive migration: private discussion and future-book voting, no changes to existing records.
begin;
create table reading_private.club_messages (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  channel text not null check(channel in ('lounge','recommendations','stage')),
  season_id text,
  stage_no integer,
  body text not null check(char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  foreign key(season_id,stage_no) references public.stages(season_id,stage_no) on delete cascade,
  check((channel='stage' and season_id is not null and stage_no is not null) or (channel<>'stage' and season_id is null and stage_no is null))
);
create index club_messages_thread_idx on reading_private.club_messages(channel,season_id,stage_no,id desc);
create index club_messages_user_idx on reading_private.club_messages(user_id,created_at desc);
create table reading_private.club_polls (
  id bigint generated always as identity primary key,
  question text not null check(char_length(btrim(question)) between 1 and 180),
  options jsonb not null check(jsonb_typeof(options)='array' and jsonb_array_length(options) between 2 and 8),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
create unique index club_polls_one_open on reading_private.club_polls ((true)) where closed_at is null;
create table reading_private.club_poll_votes (
  poll_id bigint not null references reading_private.club_polls(id) on delete cascade,
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  choice integer not null check(choice between 0 and 7),
  primary key(poll_id,user_id)
);
create index club_poll_votes_user_idx on reading_private.club_poll_votes(user_id);
alter table reading_private.club_messages enable row level security;
alter table reading_private.club_polls enable row level security;
alter table reading_private.club_poll_votes enable row level security;
revoke all on reading_private.club_messages,reading_private.club_polls,reading_private.club_poll_votes from public,anon,authenticated;

create function reading_private.club_discussion(p_action text,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 uid uuid:=auth.uid(); admin boolean; ch text:=coalesce(p_data->>'channel','lounge');
 sid text:=p_data->>'season'; st integer; msg text; mid bigint; cursor_id bigint;
begin
 if uid is null or not exists(select 1 from public.profiles where user_id=uid) then raise exception 'Profile required' using errcode='42501'; end if;
 admin:=exists(select 1 from reading_private.club_admins where user_id=uid);
 if ch not in ('lounge','recommendations','stage') then raise exception 'Invalid channel' using errcode='22023'; end if;
 if ch='stage' then
  st:=(p_data->>'stage')::integer;
  if not exists(select 1 from public.stage_progress p join public.seasons s on s.id=p.season_id where p.user_id=uid and p.season_id=sid and p.stage_no=st and (s.published or exists(select 1 from reading_private.season_preview_access a where a.user_id=uid and a.season_id=sid))) then raise exception 'Finish this stage first' using errcode='42501'; end if;
 else sid:=null;st:=null;
 end if;
 if p_action='post' then
  msg:=btrim(coalesce(p_data->>'body',''));
  if char_length(msg) not between 1 and 2000 or msg !~ '[^[:space:]]' then raise exception 'Invalid message' using errcode='22023'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text,2045));
  if (select count(*) from reading_private.club_messages where user_id=uid and created_at>now()-interval '30 seconds') >= 5 then raise exception 'Please wait before posting' using errcode='22023'; end if;
  insert into reading_private.club_messages(user_id,channel,season_id,stage_no,body) values(uid,ch,sid,st,msg) returning id into mid;
  return jsonb_build_object('id',mid);
 elsif p_action='delete' then
  mid:=(p_data->>'id')::bigint;
  delete from reading_private.club_messages where id=mid and channel=ch and season_id is not distinct from sid and stage_no is not distinct from st and (user_id=uid or admin);
  if not found then raise exception 'Message not found or access denied' using errcode='42501'; end if;
  return jsonb_build_object('deleted',true);
 elsif p_action='list' then
  cursor_id:=(p_data->>'before')::bigint;
  return jsonb_build_object('admin',admin,'messages',coalesce((select jsonb_agg(to_jsonb(m) order by m.id desc) from (
   select x.id,x.body,x.created_at,p.display_name as author,(x.user_id=uid) as mine
   from reading_private.club_messages x join public.profiles p on p.user_id=x.user_id
   where x.channel=ch and x.season_id is not distinct from sid and x.stage_no is not distinct from st and (cursor_id is null or x.id<cursor_id)
   order by x.id desc limit 40
  ) m),'[]'::jsonb));
 else raise exception 'Invalid action' using errcode='22023';
 end if;
end $$;

create function reading_private.club_ballot(p_action text,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 uid uuid:=auth.uid(); admin boolean; pid bigint; pick integer; poll reading_private.club_polls%rowtype;
 question_text text; choices jsonb; opt text;
begin
 if uid is null or not exists(select 1 from public.profiles where user_id=uid) then raise exception 'Profile required' using errcode='42501'; end if;
 admin:=exists(select 1 from reading_private.club_admins where user_id=uid);
 if p_action='create' then
  if not admin then raise exception 'Admin required' using errcode='42501'; end if;
  question_text:=btrim(coalesce(p_data->>'question',''));choices:=p_data->'options';
  if char_length(question_text) not between 1 and 180 or question_text !~ '[^[:space:]]' or choices is null or jsonb_typeof(choices)<>'array' then raise exception 'Invalid poll' using errcode='22023'; end if;
  if jsonb_array_length(choices) not between 2 and 8 or exists(select 1 from jsonb_array_elements(choices) v where jsonb_typeof(v)<>'string') then raise exception 'Invalid options' using errcode='22023'; end if;
  select jsonb_agg(btrim(value) order by ord) into choices from jsonb_array_elements_text(choices) with ordinality t(value,ord);
  if exists(select 1 from jsonb_array_elements_text(choices) v where char_length(v) not between 1 and 120 or v !~ '[^[:space:]]') or (select count(distinct lower(v)) from jsonb_array_elements_text(choices) v)<>jsonb_array_length(choices) then raise exception 'Invalid or duplicate options' using errcode='22023'; end if;
  insert into reading_private.club_polls(question,options) values(question_text,choices) returning id into pid;
  return jsonb_build_object('id',pid);
 elsif p_action in ('close','vote') then
  pid:=(p_data->>'id')::bigint;
  select * into poll from reading_private.club_polls where id=pid for update;
  if not found or poll.closed_at is not null then raise exception 'Poll is closed or unavailable' using errcode='22023'; end if;
  if p_action='close' then
   if not admin then raise exception 'Admin required' using errcode='42501'; end if;
   update reading_private.club_polls set closed_at=now() where id=pid;
  else
   pick:=(p_data->>'choice')::integer;
   if pick is null or pick<0 or pick>=jsonb_array_length(poll.options) then raise exception 'Invalid choice' using errcode='22023'; end if;
   insert into reading_private.club_poll_votes(poll_id,user_id,choice) values(pid,uid,pick) on conflict(poll_id,user_id) do update set choice=excluded.choice;
  end if;
  return jsonb_build_object('saved',true);
 elsif p_action='list' then
  return jsonb_build_object('admin',admin,'polls',coalesce((select jsonb_agg(jsonb_build_object(
   'id',p.id,'question',p.question,'options',p.options,'created_at',p.created_at,'closed_at',p.closed_at,
   'my_vote',v.choice,'total',case when admin or ((v.choice is not null or p.closed_at is not null) and t.total>=5) then t.total else null end,
   'counts',case when admin or ((v.choice is not null or p.closed_at is not null) and t.total>=5) then (select jsonb_agg((select count(*) from reading_private.club_poll_votes w where w.poll_id=p.id and w.choice=o.idx) order by o.idx) from generate_series(0,jsonb_array_length(p.options)-1) o(idx)) else null end
   ) order by (p.closed_at is null) desc,p.id desc)
   from (select * from reading_private.club_polls order by (closed_at is null) desc,id desc limit 12) p
   left join reading_private.club_poll_votes v on v.poll_id=p.id and v.user_id=uid
   cross join lateral(select count(*) as total from reading_private.club_poll_votes w where w.poll_id=p.id) t
  ),'[]'::jsonb));
 else raise exception 'Invalid action' using errcode='22023';
 end if;
end $$;

-- Private definer routines are called through narrow public invoker wrappers; no client table privileges.
grant usage on schema reading_private to authenticated;
revoke all on function reading_private.club_discussion(text,jsonb),reading_private.club_ballot(text,jsonb) from public,anon,authenticated;
grant execute on function reading_private.club_discussion(text,jsonb),reading_private.club_ballot(text,jsonb) to authenticated;
create function public.rc_club_discussion(p_action text,p_data jsonb default '{}'::jsonb)
returns jsonb language sql security invoker set search_path='' as $$select reading_private.club_discussion(p_action,p_data)$$;
create function public.rc_club_ballot(p_action text,p_data jsonb default '{}'::jsonb)
returns jsonb language sql security invoker set search_path='' as $$select reading_private.club_ballot(p_action,p_data)$$;
revoke all on function public.rc_club_discussion(text,jsonb),public.rc_club_ballot(text,jsonb) from public,anon,authenticated;
grant execute on function public.rc_club_discussion(text,jsonb),public.rc_club_ballot(text,jsonb) to authenticated;
commit;
