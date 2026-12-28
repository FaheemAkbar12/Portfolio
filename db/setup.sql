create table if not exists public.portfolio_items (
 id uuid primary key default gen_random_uuid(), kind text not null,
 title text not null, detail text not null, url text not null, updated_at timestamptz default now()
);
create table if not exists public.portfolio_messages (
 id uuid primary key default gen_random_uuid(), created_at timestamptz default now(),
 name text not null, email text not null, subject text not null, message text not null
);
create table if not exists public.portfolio_limits (
 digest text primary key, started timestamptz not null, hits int not null
);
alter table public.portfolio_items enable row level security;
alter table public.portfolio_messages enable row level security;
alter table public.portfolio_limits enable row level security;
revoke all on public.portfolio_items,public.portfolio_messages,public.portfolio_limits from anon,authenticated;
grant all on public.portfolio_items,public.portfolio_messages,public.portfolio_limits to service_role;
create or replace function public.portfolio_limit(fingerprint text) returns boolean
language plpgsql set search_path = public as $$
declare n int;
begin
 delete from portfolio_limits where started < now() - interval '1 hour';
 insert into portfolio_limits as p values(fingerprint,now(),1)
 on conflict(digest) do update set hits=p.hits+1 returning hits into n;
 return n<=5;
end;
$$;
revoke execute on function public.portfolio_limit(text) from public,anon,authenticated;
grant execute on function public.portfolio_limit(text) to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('portfolio-resumes','portfolio-resumes',true,2097152,array['application/pdf'])
on conflict(id) do nothing;
