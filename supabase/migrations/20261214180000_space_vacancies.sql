create table if not exists public.space_vacancies (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete cascade,
  period_month int not null check (period_month between 1 and 12),
  period_year int not null check (period_year between 2020 and 2100),
  source text not null default 'auto' check (source in ('auto', 'manual')),
  note text,
  created_at timestamptz not null default now(),
  constraint space_vacancies_unique_period unique (space_id, period_year, period_month)
);

create index if not exists space_vacancies_space_period_idx
  on public.space_vacancies (space_id, period_year desc, period_month desc);

alter table public.space_vacancies enable row level security;

grant select, insert, update, delete on public.space_vacancies to authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'space_vacancies'
      and policyname = 'space_vacancies_admin_all'
  ) then
    create policy "space_vacancies_admin_all" on public.space_vacancies
      for all to authenticated
      using (public.is_admin())
      with check (public.is_admin());
  end if;
end
$$;
