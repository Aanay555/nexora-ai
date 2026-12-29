-- Run after bootstrap. All four results should show true for every check.
select c.relname, c.relrowsecurity as rls,
 not has_table_privilege('anon',c.oid,'select,insert,update,delete') as anonymous_blocked,
 not has_table_privilege('authenticated',c.oid,'select,insert,update,delete') as direct_user_blocked,
 (select bool_and(has_table_privilege('service_role',c.oid,p)) from unnest(array['select','insert','update','delete']) p) as server_access,
 (select count(*) from pg_constraint k where k.conrelid=c.oid and k.confrelid='public.products'::regclass and k.contype='f') =
 case when c.relname='products' then 0 else 1 end as offer_link_ok
from pg_class c where c.relnamespace='public'::regnamespace and c.relkind='r'
and c.relname in ('products','campaigns','leads','agent_logs') order by 1;
