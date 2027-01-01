begin;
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
  if not exists(select 1 from public.memberships m where m.user_id=uid and m.season_id=sid) or not exists(select 1 from public.stage_progress p join public.seasons s on s.id=p.season_id where p.user_id=uid and p.season_id=sid and p.stage_no=st and (s.published or exists(select 1 from reading_private.season_preview_access a where a.user_id=uid and a.season_id=sid))) then raise exception 'Finish this stage first' using errcode='42501'; end if;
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

commit;
