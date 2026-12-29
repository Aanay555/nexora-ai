-- Fresh, dedicated Nexora Supabase project only. Abort on existing tables.
begin;
do $$
begin
 if exists(select from pg_tables where schemaname='public') then
   raise exception 'Nexora bootstrap requires an empty public schema. Check the target project.';
 end if;
end $$;

create table public.products (
 id uuid primary key default gen_random_uuid(),
 name text not null check (btrim(name) <> ''),
 category text not null check (btrim(category) <> ''),
 price numeric not null check (price >= 0 and price < 'Infinity'::numeric),
 stock_count integer not null default 5 check (stock_count >= 0),
 max_discount_percent numeric not null default 15 check (max_discount_percent between 0 and 100),
 target_audience text not null default '',
 pain_points text not null default '',
 knowledge_base text not null default '',
 guardrail_rules text not null default 'Never exceed max discount limit.',
 brand_tone text not null default 'Confident, consultative, executive, and warm',
 created_at timestamptz not null default now()
);
create table public.campaigns (
 id uuid primary key default gen_random_uuid(),
 product_id uuid not null references public.products(id) on delete restrict,
 platform text not null,
 hook_angle text not null,
 post_copy text not null,
 status text not null default 'draft',
 created_at timestamptz not null default now()
);
create table public.leads (
 id uuid primary key default gen_random_uuid(),
 product_id uuid not null references public.products(id) on delete restrict,
 customer_name text not null,
 intent_score integer check(intent_score between 0 and 100),
 stage text not null default 'new',
 chat_history jsonb not null default '[]'::jsonb check(jsonb_typeof(chat_history)='array'),
 created_at timestamptz not null default now()
);
create table public.agent_logs (
 id uuid primary key default gen_random_uuid(),
 product_id uuid references public.products(id) on delete restrict,
 agent_name text not null,
 user_message text,
 ai_reasoning text,
 tool_called text,
 guardrail_triggered boolean not null default false,
 tokens_used integer not null default 0 check(tokens_used>=0),
 latency_ms integer not null default 0 check(latency_ms>=0),
 created_at timestamptz not null default now()
);
create index campaigns_by_offer on public.campaigns(product_id, created_at desc);
create index leads_by_offer on public.leads(product_id);
create index logs_by_offer on public.agent_logs(product_id);
do $$
declare t text;
begin
 foreach t in array array['products','campaigns','leads','agent_logs'] loop
   execute format('create index on public.%I (created_at desc)',t);
   execute format('alter table public.%I enable row level security',t);
   execute format('revoke all on public.%I from public, anon, authenticated, service_role',t);
   execute format('grant select,insert,update,delete on public.%I to service_role',t);
 end loop;
end $$;
notify pgrst, 'reload schema';
commit;
