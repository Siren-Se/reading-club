begin;
-- Additive extensions to chat, preserving all existing messages and reading records.
alter table reading_private.club_messages
 add column reply_to bigint references reading_private.club_messages(id) on delete set null,
 add column edited_at timestamptz,
 add column pinned boolean not null default false;
create table reading_private.club_reactions (
 message_id bigint not null references reading_private.club_messages(id) on delete cascade,
 user_id uuid not null references public.profiles(user_id) on delete cascade,
 reaction text not null check (reaction in ('❤️','😂','🔥','👍','🥹')),
 primary key (message_id,user_id)
);
create index club_reactions_user_idx on reading_private.club_reactions(user_id);
create table reading_private.club_read_state (
 user_id uuid not null references public.profiles(user_id) on delete cascade,
 scope text not null,
 last_id bigint not null default 0 check(last_id>=0),
 primary key(user_id,scope)
);
create table reading_private.club_announcements (
 id bigint generated always as identity primary key,
 title text not null check(char_length(btrim(title)) between 1 and 160),
 body text not null check(char_length(btrim(body)) between 1 and 3000),
 created_at timestamptz not null default now(),
 archived_at timestamptz
);
alter table reading_private.club_reactions enable row level security;
alter table reading_private.club_read_state enable row level security;
alter table reading_private.club_announcements enable row level security;
revoke all on reading_private.club_reactions,reading_private.club_read_state,reading_private.club_announcements from public,anon,authenticated;

create or replace function reading_private.club_discussion(p_action text,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 uid uuid:=auth.uid(); admin boolean; ch text:=coalesce(p_data->>'channel','lounge');
 sid text:=p_data->>'season'; st integer; msg text; mid bigint; cursor_id bigint; reply_id bigint; emoji text; scope_key text; latest bigint; seen bigint;
begin
 if uid is null or not exists(select 1 from public.profiles where user_id=uid) then raise exception 'Profile required' using errcode='42501'; end if;
 admin:=exists(select 1 from reading_private.club_admins where user_id=uid);
 if ch not in ('lounge','recommendations','stage') then raise exception 'Invalid channel' using errcode='22023'; end if;
 if ch='stage' then
  st:=(p_data->>'stage')::integer;
  if not exists(select 1 from public.stage_progress p join public.seasons s on s.id=p.season_id where p.user_id=uid and p.season_id=sid and p.stage_no=st and (s.published or exists(select 1 from reading_private.season_preview_access a where a.user_id=uid and a.season_id=sid))) then raise exception 'Finish this stage first' using errcode='42501'; end if;
 else sid:=null;st:=null;
 end if;
 scope_key:=case when ch='stage' then 'stage:'||sid||':'||st else ch end;
 if p_action='post' then
  msg:=btrim(coalesce(p_data->>'body',''));
  if char_length(msg) not between 1 and 2000 or msg !~ '[^[:space:]]' then raise exception 'Invalid message' using errcode='22023'; end if;
  reply_id:=(p_data->>'reply_to')::bigint;
  if reply_id is not null and not exists(select 1 from reading_private.club_messages x where x.id=reply_id and x.channel=ch and x.season_id is not distinct from sid and x.stage_no is not distinct from st) then raise exception 'Reply unavailable' using errcode='42501'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text,2045));
  if (select count(*) from reading_private.club_messages where user_id=uid and created_at>now()-interval '30 seconds') >= 5 then raise exception 'Please wait before posting' using errcode='22023'; end if;
  insert into reading_private.club_messages(user_id,channel,season_id,stage_no,body,reply_to) values(uid,ch,sid,st,msg,reply_id) returning id into mid;
  return jsonb_build_object('id',mid);
 elsif p_action in ('delete','edit','react','pin') then
  mid:=(p_data->>'id')::bigint;
  if not exists(select 1 from reading_private.club_messages x where x.id=mid and x.channel=ch and x.season_id is not distinct from sid and x.stage_no is not distinct from st) then raise exception 'Message unavailable' using errcode='42501'; end if;
  if p_action='delete' then
   delete from reading_private.club_messages where id=mid and (user_id=uid or admin);
   if not found then raise exception 'Access denied' using errcode='42501'; end if;
  elsif p_action='edit' then
   msg:=btrim(coalesce(p_data->>'body',''));
   if char_length(msg) not between 1 and 2000 or msg !~ '[^[:space:]]' then raise exception 'Invalid message' using errcode='22023'; end if;
   update reading_private.club_messages set body=msg,edited_at=now() where id=mid and user_id=uid;
   if not found then raise exception 'Access denied' using errcode='42501'; end if;
  elsif p_action='pin' then
   if not admin then raise exception 'Admin required' using errcode='42501'; end if;
   update reading_private.club_messages set pinned=coalesce((p_data->>'pinned')::boolean,false) where id=mid;
  else
   emoji:=p_data->>'reaction';
   if emoji is null or emoji not in ('❤️','😂','🔥','👍','🥹') then raise exception 'Invalid reaction' using errcode='22023'; end if;
   perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text||':'||mid,2046));
   if exists(select 1 from reading_private.club_reactions where message_id=mid and user_id=uid and reaction=emoji) then
    delete from reading_private.club_reactions where message_id=mid and user_id=uid;
   else insert into reading_private.club_reactions(message_id,user_id,reaction) values(mid,uid,emoji) on conflict(message_id,user_id) do update set reaction=excluded.reaction;
   end if;
  end if;
  return jsonb_build_object('saved',true);
 elsif p_action='mark_read' then
  select coalesce(max(x.id),0) into latest from reading_private.club_messages x where x.channel=ch and x.season_id is not distinct from sid and x.stage_no is not distinct from st;
  seen:=least(latest,greatest(0,coalesce((p_data->>'id')::bigint,0)));
  insert into reading_private.club_read_state(user_id,scope,last_id) values(uid,scope_key,seen) on conflict(user_id,scope) do update set last_id=greatest(reading_private.club_read_state.last_id,excluded.last_id);
  return jsonb_build_object('saved',true);
 elsif p_action='list' then
  cursor_id:=(p_data->>'before')::bigint;
  select coalesce((select last_id from reading_private.club_read_state where user_id=uid and scope=scope_key),0) into seen;
  return jsonb_build_object('admin',admin,'read_id',seen,
   'pinned',(select jsonb_build_object('id',x.id,'body',left(x.body,160),'author',p.display_name) from reading_private.club_messages x join public.profiles p on p.user_id=x.user_id where x.channel=ch and x.season_id is not distinct from sid and x.stage_no is not distinct from st and x.pinned order by x.id desc limit 1),
   'messages',coalesce((select jsonb_agg(to_jsonb(m) order by m.id desc) from (
   select x.id,x.body,x.created_at,x.edited_at,x.pinned,p.display_name as author,(x.user_id=uid) as mine,
    case when q.id is not null then jsonb_build_object('id',q.id,'body',left(q.body,160),'author',qp.display_name) else null end as reply,
    coalesce((select jsonb_agg(jsonb_build_object('emoji',z.reaction,'count',z.n,'mine',z.mine) order by z.reaction) from (select r.reaction,count(*) n,bool_or(r.user_id=uid) mine from reading_private.club_reactions r where r.message_id=x.id group by r.reaction) z),'[]'::jsonb) reactions
   from reading_private.club_messages x join public.profiles p on p.user_id=x.user_id
   left join reading_private.club_messages q on q.id=x.reply_to and q.channel=x.channel and q.season_id is not distinct from x.season_id and q.stage_no is not distinct from x.stage_no
   left join public.profiles qp on qp.user_id=q.user_id
   where x.channel=ch and x.season_id is not distinct from sid and x.stage_no is not distinct from st and (cursor_id is null or x.id<cursor_id)
   order by x.id desc limit 40
  ) m),'[]'::jsonb));
 else raise exception 'Invalid action' using errcode='22023';
 end if;
end $$;

-- One narrow authenticated endpoint: private per-member dashboard, announcement management.
create function reading_private.club_hub(p_action text,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); admin boolean; aid bigint; t text; b text; seen bigint;
begin
 if uid is null or not exists(select 1 from public.profiles where user_id=uid) then raise exception 'Profile required' using errcode='42501'; end if;
 admin:=exists(select 1 from reading_private.club_admins where user_id=uid);
 if p_action='create_announcement' then
  if not admin then raise exception 'Admin required' using errcode='42501'; end if;
  t:=btrim(coalesce(p_data->>'title',''));b:=btrim(coalesce(p_data->>'body',''));
  if char_length(t) not between 1 and 160 or char_length(b) not between 1 and 3000 or t !~ '[^[:space:]]' or b !~ '[^[:space:]]' then raise exception 'Invalid announcement' using errcode='22023'; end if;
  insert into reading_private.club_announcements(title,body) values(t,b) returning id into aid;
  return jsonb_build_object('id',aid);
 elsif p_action='archive_announcement' then
  if not admin then raise exception 'Admin required' using errcode='42501'; end if;
  update reading_private.club_announcements set archived_at=now() where id=(p_data->>'id')::bigint and archived_at is null;
  return jsonb_build_object('saved',true);
 elsif p_action='read_announcements' then
  select coalesce(max(id),0) into seen from reading_private.club_announcements where archived_at is null;
  seen:=least(seen,greatest(0,coalesce((p_data->>'id')::bigint,0)));
  insert into reading_private.club_read_state(user_id,scope,last_id) values(uid,'announcements',seen) on conflict(user_id,scope) do update set last_id=greatest(reading_private.club_read_state.last_id,excluded.last_id);
  return jsonb_build_object('saved',true);
 elsif p_action='journal' then
  return jsonb_build_object('entries',coalesce((select jsonb_agg(to_jsonb(j)) from (select s.book_title,j.stage_no,j.favorite_quote,j.notes,j.emotion from public.journal_entries j join public.seasons s on s.id=j.season_id where j.user_id=uid and (s.published or exists(select 1 from reading_private.season_preview_access a where a.user_id=uid and a.season_id=s.id)) order by s.created_at desc,j.stage_no limit 100) j),'[]'::jsonb),
   'reviews',coalesce((select jsonb_agg(to_jsonb(r)) from (select s.book_title,r.rating,r.body from public.reviews r join public.seasons s on s.id=r.season_id where r.user_id=uid and (s.published or exists(select 1 from reading_private.season_preview_access a where a.user_id=uid and a.season_id=s.id)) order by s.created_at desc limit 100) r),'[]'::jsonb));
 elsif p_action='list' then
  return jsonb_build_object('admin',admin,
   'announcements',coalesce((select jsonb_agg(to_jsonb(a) order by a.id desc) from (select id,title,body,created_at from reading_private.club_announcements where archived_at is null order by id desc limit 30) a),'[]'::jsonb),
   'unread',jsonb_build_object('announcements',(select count(*) from reading_private.club_announcements a where a.archived_at is null and a.id>coalesce((select last_id from reading_private.club_read_state where user_id=uid and scope='announcements'),0)),
   'lounge',(select count(*) from reading_private.club_messages x where x.channel='lounge' and x.user_id<>uid and x.id>coalesce((select last_id from reading_private.club_read_state where user_id=uid and scope='lounge'),0)),
   'recommendations',(select count(*) from reading_private.club_messages x where x.channel='recommendations' and x.user_id<>uid and x.id>coalesce((select last_id from reading_private.club_read_state where user_id=uid and scope='recommendations'),0))),
   'poll',(select jsonb_build_object('id',p.id,'question',p.question,'voted',exists(select 1 from reading_private.club_poll_votes v where v.poll_id=p.id and v.user_id=uid)) from reading_private.club_polls p where p.closed_at is null limit 1),
   'seasons',coalesce((select jsonb_agg(to_jsonb(s) order by s.created_at desc) from (
     select s.id,s.title,s.book_title,s.author,s.published,s.registration_open,s.created_at,
      exists(select 1 from public.memberships m where m.user_id=uid and m.season_id=s.id) joined,
      (select count(*) from public.stages t where t.season_id=s.id) total,
      (select count(*) from public.stage_progress p where p.user_id=uid and p.season_id=s.id) completed,
      (select t.stage_no from public.stages t where t.season_id=s.id and not exists(select 1 from public.stage_progress p where p.user_id=uid and p.season_id=s.id and p.stage_no=t.stage_no) order by t.stage_no limit 1) next_stage,
      exists(select 1 from public.stages t where t.season_id=s.id and t.is_final and not exists(select 1 from public.stages y where y.season_id=s.id and y.stage_no<=t.stage_no and not exists(select 1 from public.stage_progress p where p.user_id=uid and p.season_id=s.id and p.stage_no=y.stage_no))) main_complete,
      (select count(*) from public.journal_entries j where j.user_id=uid and j.season_id=s.id) journal_count,
      (select r.rating from public.reviews r where r.user_id=uid and r.season_id=s.id) rating
     from public.seasons s where s.published or exists(select 1 from reading_private.season_preview_access a where a.user_id=uid and a.season_id=s.id)
    ) s),'[]'::jsonb),
   'moderation',case when admin then jsonb_build_object('messages',(select count(*) from reading_private.club_messages),'last7',(select count(*) from reading_private.club_messages where created_at>now()-interval '7 days'),'active_authors',(select count(distinct user_id) from reading_private.club_messages where created_at>now()-interval '7 days')) else null end);
 else raise exception 'Invalid action' using errcode='22023';
 end if;
end $$;
revoke all on function reading_private.club_hub(text,jsonb) from public,anon,authenticated;
grant execute on function reading_private.club_hub(text,jsonb) to authenticated;
create function public.rc_club_hub(p_action text,p_data jsonb default '{}'::jsonb)
returns jsonb language sql security invoker set search_path='' as $$select reading_private.club_hub(p_action,p_data)$$;
revoke all on function public.rc_club_hub(text,jsonb) from public,anon,authenticated;
grant execute on function public.rc_club_hub(text,jsonb) to authenticated;
commit;
