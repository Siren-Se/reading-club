create schema reading_private;
revoke all on schema reading_private from public, anon, authenticated;
grant usage on schema reading_private to authenticated;
create function reading_private.capsule_status(p_season text)
returns boolean language sql stable security definer set search_path = ''
as $$
 select exists (
 select 1 from public.time_capsules c
 join public.seasons s on s.id=c.season_id
 where c.user_id=(select auth.uid()) and c.season_id=p_season and s.published
 );
$$;
revoke all on function reading_private.capsule_status(text) from public, anon, authenticated;
grant execute on function reading_private.capsule_status(text) to authenticated;
create function public.my_capsule_status(p_season text)
returns boolean language sql stable security invoker set search_path = ''
as $$ select reading_private.capsule_status(p_season); $$;
revoke all on function public.my_capsule_status(text) from public, anon, authenticated;
grant execute on function public.my_capsule_status(text) to authenticated;

create function reading_private.poll_summary(p_season text,p_stage integer)
returns jsonb language sql stable security definer set search_path = ''
as $$
 with eligible as (
 select m.content from public.stage_materials m
 join public.seasons s on s.id=m.season_id and s.published
 where m.season_id=p_season and m.stage_no=p_stage and m.phase='after'
 and exists (select 1 from public.stage_progress p where p.user_id=(select auth.uid()) and p.season_id=p_season and p.stage_no=p_stage)
 and exists (select 1 from public.reader_votes v where v.user_id=(select auth.uid()) and v.season_id=p_season and v.stage_no=p_stage)
 ), opts as (
 select distinct x.choice from eligible e cross join lateral jsonb_array_elements_text(
 case when jsonb_typeof(e.content->'poll_options')='array' then e.content->'poll_options' else '[]'::jsonb end) as x(choice)
 ), valid_votes as (
 select v.choice from public.reader_votes v join opts o on o.choice=v.choice
 join public.stage_progress p on p.user_id=v.user_id and p.season_id=v.season_id and p.stage_no=v.stage_no
 where v.season_id=p_season and v.stage_no=p_stage
 ), counts as (
 select o.choice,count(v.choice) as n from opts o left join valid_votes v on v.choice=o.choice group by o.choice
 )
 select case when not exists(select 1 from eligible) or (select count(*) from valid_votes)<5 then jsonb_build_object('ready',false)
 else jsonb_build_object('ready',true,'total',(select count(*) from valid_votes),'options',(select jsonb_agg(jsonb_build_object('choice',choice,'count',n) order by choice) from counts)) end;
$$;
revoke all on function reading_private.poll_summary(text,integer) from public, anon, authenticated;
grant execute on function reading_private.poll_summary(text,integer) to authenticated;
create function public.reading_poll_summary(p_season text,p_stage integer)
returns jsonb language sql stable security invoker set search_path = ''
as $$ select reading_private.poll_summary(p_season,p_stage); $$;
revoke all on function public.reading_poll_summary(text,integer) from public, anon, authenticated;
grant execute on function public.reading_poll_summary(text,integer) to authenticated;