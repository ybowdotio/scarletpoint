-- Run on an isolated PostgreSQL instance with the migration applied.
begin;
do $$ begin
  assert not has_function_privilege('anon','public.scarlet_report(integer)','execute');
  assert not has_function_privilege('authenticated','public.scarlet_report(integer)','execute');
  assert not has_function_privilege('anon','public.scarlet_record(uuid,uuid,text,integer,integer,boolean)','execute');
  assert not has_function_privilege('anon','public.scarlet_visit(uuid,uuid,text,text)','execute');
  assert not has_function_privilege('authenticated','public.scarlet_visit(uuid,uuid,text,text)','execute');
  assert not has_table_privilege('anon','scarlet_metrics.activity','select');
end $$;
set local role service_role;
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  v uuid := gen_random_uuid();
  p uuid := gen_random_uuid();
  r jsonb;
begin
  assert (public.scarlet_report(30)->'film'->>'finishes')::integer=0;
  perform public.scarlet_visit(v,a,'Film','AI assistant');
  perform public.scarlet_visit(v,a,'Home','Search');
  perform public.scarlet_visit(v,a,'Film','AI assistant');
  perform public.scarlet_visit(v,a,'Home','Search');
  perform public.scarlet_record(gen_random_uuid(),a,'visit',0,0,false);
  perform public.scarlet_record(gen_random_uuid(),b,'visit',0,0,false);
  perform public.scarlet_record(p,a,'play',0,0,false);
  perform public.scarlet_record(p,a,'play',920,920,true);
  perform public.scarlet_record(p,a,'play',50,50,false);
  perform public.scarlet_record(gen_random_uuid(),a,'play',460,460,false);
  perform public.scarlet_record(gen_random_uuid(),b,'play',10,920,true);
  r:=public.scarlet_report(30);
  assert (r->'entries') @> '[{"landing":"Film","referral":"AI assistant","visits":1}]'::jsonb;
  assert not (r->'entries') @> '[{"referral":"Search"}]'::jsonb;
  begin
    perform public.scarlet_visit(gen_random_uuid(),a,'Film','https://example.org');
    raise exception 'Unexpected URL allowed';
  exception when check_violation then null; end;
  assert (r#>>'{visit,total}')::int=3 and (r#>>'{visit,unique_count}')::int=2;
  assert (r#>>'{visit,repeats}')::int=1 and (r#>>'{visit,returning_count}')::int=1;
  assert (r#>>'{play,total}')::int=3 and (r#>>'{play,repeats}')::int=1;
  assert (r#>>'{film,half}')::int=2 and (r#>>'{film,finishes}')::int=1;
  assert (r#>>'{film,average_seconds}')::numeric=46.3;
  assert not r::text like '%'||a::text||'%';
  update scarlet_metrics.activity set started=started-interval '60 days' where id in (p,v);
  r:=public.scarlet_report(7);
  assert (r#>>'{play,total}')::int=2 and (r#>>'{play,repeats}')::int=1;
  assert not (r->'entries') @> '[{"referral":"AI assistant"}]'::jsonb;
  assert (r#>>'{visit,total}')::int=2 and (r#>>'{visit,repeats}')::int=1;
end $$;
rollback;
