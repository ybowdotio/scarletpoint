-- Store categories on new visits only. Old records deliberately remain unknown.
alter table scarlet_metrics.activity
  add column landing text check (landing in ('Home','Film','Hypothesis','Blog','Essay','Book','Author','Other')),
  add column referral text check (referral in ('Search','AI assistant','Other referral','Direct or unknown')),
  add constraint only_visits_have_sources check (
    (landing is null and referral is null) or
    (kind='visit' and landing is not null and referral is not null)
  );

create function public.scarlet_visit(p_id uuid, p_browser uuid, p_landing text, p_referral text)
returns void language sql security invoker set search_path = '' as $$
  insert into scarlet_metrics.activity(id,browser,kind,watched,furthest,ended,landing,referral)
    values (p_id,p_browser,'visit',0,0,false,p_landing,p_referral)
  on conflict (id) do nothing;
$$;
revoke all on function public.scarlet_visit from public, anon, authenticated;
grant execute on function public.scarlet_visit to service_role;

-- Retain the existing calculations and ranges without copying the report query.
alter function public.scarlet_report(integer) set schema scarlet_metrics;
create function public.scarlet_report(p_days integer)
returns jsonb language sql stable security invoker set search_path = '' as $$
  with breakdown as (
    select coalesce(landing,'Unrecorded') as landing, coalesce(referral,'Unrecorded') as referral,
      count(*) as visits
    from scarlet_metrics.activity
    where kind='visit' and (p_days=0 or started>=(
       ((now() at time zone 'America/Chicago')::date-(p_days-1))::timestamp at time zone 'America/Chicago'
    ))
    group by 1,2
  )
  select scarlet_metrics.scarlet_report(p_days) || jsonb_build_object('entries',
     coalesce(jsonb_agg(to_jsonb(b) order by visits desc,landing,referral),'[]'::jsonb))
  from breakdown b;
$$;
revoke all on function public.scarlet_report from public, anon, authenticated;
grant execute on function public.scarlet_report to service_role;
