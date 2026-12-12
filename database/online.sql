-- Bootstrap a revisar em projeto Supabase autorizado; não aplicado.
create table if not exists public.valentia_rooms (
 code text primary key check (code ~ '^[A-F0-9]{10}$'),
 host_id uuid not null references auth.users(id) on delete cascade,
 members jsonb not null check (jsonb_typeof(members)='array' and jsonb_array_length(members) between 1 and 6),
 state jsonb,
 revision integer not null default 0 check (revision>=0),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default now()+interval '24 hours'
);
alter table public.valentia_rooms enable row level security;
revoke all on public.valentia_rooms from public, anon, authenticated;
grant select,insert,update,delete on public.valentia_rooms to service_role;
create index if not exists valentia_rooms_host_idx on public.valentia_rooms(host_id,expires_at);
-- Sem políticas de leitura/escrita do cliente: somente a Edge Function acessa a tabela.
-- Não adicionar à publicação Realtime: o estado contém o baralho secreto.
