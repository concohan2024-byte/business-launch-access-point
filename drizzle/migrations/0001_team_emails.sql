create table public.team_emails (
  email text primary key,
  created_at timestamptz not null default now()
);
grant all on public.team_emails to service_role;
alter table public.team_emails enable row level security;

insert into public.team_emails (email) values ('concohan2024@gmail.com');

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')
  )
  on conflict (id) do nothing;
  insert into public.user_roles (user_id, role)
  values (new.id, 'customer')
  on conflict (user_id, role) do nothing;
  if exists (select 1 from public.team_emails where email = lower(new.email)) then
    insert into public.user_roles (user_id, role)
    values (new.id, 'team')
    on conflict (user_id, role) do nothing;
  end if;
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;