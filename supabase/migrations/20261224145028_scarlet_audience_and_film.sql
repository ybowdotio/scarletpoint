-- A visit or a playback is one row. Do not retain URLs, IPs, contact data or user agents.
create schema scarlet_metrics;
revoke all on schema scarlet_metrics from public, anon, authenticated;
grant usage on schema scarlet_metrics to service_role;

create table scarlet_metrics.activity (
  id uuid primary key,
  browser uuid not null,
  kind text not null check (kind in ('visit','play')),
  started timestamptz not null default clock_timestamp(),
  watched smallint not null check (watched between 0 and 920),
  furthest smallint not null check (furthest between watched and 920),
  ended boolean not null,
  check (kind='play' or (watched=0 and furthest=0 and not ended))
);
alter table scarlet_metrics.activity enable row level security;
revoke all on scarlet_metrics.activity from public, anon, authenticated;
grant select,insert,update on scarlet_metrics.activity to service_role;
create index scarlet_browser_history on scarlet_metrics.activity (kind, browser, started, id);
create index scarlet_activity_date on scarlet_metrics.activity (started);

create function public.scarlet_record(p_id uuid, p_browser uuid, p_kind text,
  p_watched integer, p_furthest integer, p_ended boolean)
returns void language sql security invoker set search_path = '' as $$
  insert into scarlet_metrics.activity as a (id,browser,kind,watched,furthest,ended)
  values (p_id,p_browser,p_kind,p_watched,p_furthest,p_ended)
  on conflict (id) do update set
    watched=greatest(a.watched,excluded.watched),
    furthest=greatest(a.furthest,excluded.furthest),
    ended=a.ended or excluded.ended
  where a.kind='play' and excluded.kind=a.kind and a.browser=excluded.browser
    and (a.watched<excluded.watched or a.furthest<excluded.furthest or (not a.ended and excluded.ended));
$$;
revoke all on function public.scarlet_record from public, anon, authenticated;
grant execute on function public.scarlet_record to service_role;

-- All durations are tenths of a second. Classify firsts over the complete history,
-- even when the first visit or playback was outside the selected date range.
create function public.scarlet_report(p_days integer)
returns jsonb language sql stable security invoker set search_path = '' as $$
with period as (
  select (now() at time zone 'America/Chicago')::date today
), selected as materialized (
  select a.kind,a.started,a.browser,a.watched,a.furthest,
    a.ended and a.watched>=902 as finished,
    (a.started at time zone 'America/Chicago')::date as day,
    exists(select 1 from scarlet_metrics.activity b where b.kind=a.kind and b.browser=a.browser
      and (b.started,b.id)<(a.started,a.id)) as repeated
  from scarlet_metrics.activity a cross join period
  where p_days=0 or a.started>=((today-(p_days-1))::timestamp at time zone 'America/Chicago')
), totals as (
  select kind, count(*) as total, count(distinct browser) as unique_count,
    count(*) filter(where repeated) as repeats,
    count(distinct browser) filter(where repeated) as returning_count
  from selected group by kind
), film as (
  select coalesce(round(avg(watched)/10,1),0) as average_seconds,
    coalesce(round(avg(furthest)/10,1),0) as average_position,
    count(*) filter(where watched>=230) as quarter,
    count(*) filter(where watched>=460) as half,
    count(*) filter(where watched>=690) as three_quarters,
    count(*) filter(where watched>=828) as ninety,
    count(*) filter(where finished) as finishes
  from selected where kind='play'
), daily as (
  select day,count(*) filter(where kind='visit') as visits,
    count(*) filter(where kind='play') as plays
  from selected group by day
), recent as (
  select started, to_char(started at time zone 'America/Chicago','Mon DD, HH24:MI') as moment,
    repeated, watched, furthest, finished
  from selected where kind='play' order by started desc limit 20
)
select jsonb_build_object(
  'today',(select today from period),
  'visit',(select to_jsonb(t) from totals t where kind='visit'),
  'play',(select to_jsonb(t) from totals t where kind='play'),
  'film',(select to_jsonb(f) from film f),
  'daily',coalesce((select jsonb_agg(to_jsonb(d) order by day) from daily d),'[]'::jsonb),
  'recent',coalesce((select jsonb_agg(to_jsonb(r)-'started' order by started desc) from recent r),'[]'::jsonb)
);
$$;
revoke all on function public.scarlet_report from public, anon, authenticated;
grant execute on function public.scarlet_report to service_role;
