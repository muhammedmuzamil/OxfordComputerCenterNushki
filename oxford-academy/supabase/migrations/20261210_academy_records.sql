-- Optional shared record store for Oxford Academy. Apply this migration in Supabase
-- before enabling remote persistence. The app keeps localStorage fallback meanwhile.
create table if not exists public.academy_records (
  record_type text not null,
  record_id text not null,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (record_type, record_id)
);

do $$
begin
  alter publication supabase_realtime add table public.academy_records;
exception when duplicate_object then
  null;
end $$;

alter table public.academy_records enable row level security;
grant select, insert, update, delete on public.academy_records to anon, authenticated;

create or replace function public.current_oxford_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select lower(trim(coalesce(role, '')))
  from public.profiles
  where id = auth.uid()
  limit 1;
$$;

drop policy if exists "Oxford records readable by staff and linked student" on public.academy_records;
create policy "Oxford records readable by staff and linked student"
on public.academy_records for select to authenticated
using (
  public.current_oxford_role() in ('admin', 'administrator')
  or (
    public.current_oxford_role() in ('teacher', 'faculty', 'instructor')
    and record_type in ('student', 'course', 'batch', 'teacher', 'notice', 'assignment', 'attendance', 'syllabusProgress', 'studentEvaluation')
  )
  or (
    record_type = 'student'
    and (
      payload ->> 'userId' = auth.uid()::text
      or lower(coalesce(payload ->> 'email', '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  )
  or (
    record_type = 'attendance'
    and (
      payload ->> 'userId' = auth.uid()::text
      or lower(coalesce(payload ->> 'studentEmail', '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  )
  or record_type in ('course', 'batch', 'notice', 'assignment', 'syllabusProgress')
);

drop policy if exists "Oxford admins manage all records" on public.academy_records;
create policy "Oxford admins manage all records"
on public.academy_records for all to authenticated
using (public.current_oxford_role() in ('admin', 'administrator'))
with check (public.current_oxford_role() in ('admin', 'administrator'));

drop policy if exists "Oxford faculty manage classroom records" on public.academy_records;
create policy "Oxford faculty manage classroom records"
on public.academy_records for all to authenticated
using (
  public.current_oxford_role() in ('teacher', 'faculty', 'instructor')
  and record_type in ('attendance', 'syllabusProgress', 'studentEvaluation', 'assignment')
)
with check (
  public.current_oxford_role() in ('teacher', 'faculty', 'instructor')
  and record_type in ('attendance', 'syllabusProgress', 'studentEvaluation', 'assignment')
);

drop policy if exists "Public can submit new admissions" on public.academy_records;
create policy "Public can submit new admissions"
on public.academy_records for insert to anon
with check (
  record_type = 'admission'
  and coalesce(payload ->> 'status', '') in ('New', 'Pending')
);
