-- Forward-only security hardening for the shared academy record store.
-- Apply after 20261210_academy_records.sql and 20261212_academy_reference_data.sql.
-- Staff authorization comes only from public.profiles; client-side role checks are not trusted.

alter table public.academy_records enable row level security;
revoke all on public.academy_records from anon, authenticated;
grant select, insert on public.academy_records to anon;
grant select, insert, update, delete on public.academy_records to authenticated;

create or replace function public.current_oxford_role()
returns text
language sql
stable
security definer
set search_path = pg_catalog, public
set row_security = off
as $$
  select lower(trim(coalesce(p.role, '')))
  from public.profiles as p
  where p.id = auth.uid()
  limit 1;
$$;

create or replace function public.current_oxford_student_ids()
returns setof text
language sql
stable
security definer
set search_path = pg_catalog, public
set row_security = off
as $$
  select r.record_id
  from public.academy_records as r
  where r.record_type = 'student'
    and (
      r.payload ->> 'userId' = auth.uid()::text
      or lower(coalesce(r.payload ->> 'email', '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
    );
$$;

create or replace function public.current_oxford_student_batch_ids()
returns setof text
language sql
stable
security definer
set search_path = pg_catalog, public
set row_security = off
as $$
  select distinct b.record_id
  from public.academy_records as s
  join public.academy_records as b
    on b.record_type = 'batch'
   and b.record_id = coalesce(nullif(s.payload ->> 'batchId', ''), s.payload ->> 'batch')
  where s.record_type = 'student'
    and (
      s.payload ->> 'userId' = auth.uid()::text
      or lower(coalesce(s.payload ->> 'email', '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
    );
$$;

create or replace function public.current_oxford_student_courses()
returns setof text
language sql
stable
security definer
set search_path = pg_catalog, public
set row_security = off
as $$
  select distinct lower(coalesce(s.payload ->> 'course', ''))
  from public.academy_records as s
  where s.record_type = 'student'
    and (
      s.payload ->> 'userId' = auth.uid()::text
      or lower(coalesce(s.payload ->> 'email', '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
    );
$$;

create or replace function public.current_oxford_teacher_courses()
returns setof text
language sql
stable
security definer
set search_path = pg_catalog, public
set row_security = off
as $$
  select distinct lower(trim(c.course_name))
  from public.academy_records as t
  cross join lateral jsonb_array_elements_text(
    case when jsonb_typeof(t.payload -> 'courses') = 'array'
      then t.payload -> 'courses' else '[]'::jsonb end
  ) as c(course_name)
  where t.record_type = 'teacher'
    and (
      t.payload ->> 'userId' = auth.uid()::text
      or lower(coalesce(t.payload ->> 'email', '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  union
  select distinct lower(trim(t.payload ->> 'course'))
  from public.academy_records as t
  where t.record_type = 'teacher'
    and coalesce(t.payload ->> 'course', '') <> ''
    and (
      t.payload ->> 'userId' = auth.uid()::text
      or lower(coalesce(t.payload ->> 'email', '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
    );
$$;

create or replace function public.current_oxford_teacher_batch_ids()
returns setof text
language sql
stable
security definer
set search_path = pg_catalog, public
set row_security = off
as $$
  with teacher_rows as (
    select t.payload
    from public.academy_records as t
    where t.record_type = 'teacher'
      and (
        t.payload ->> 'userId' = auth.uid()::text
        or lower(coalesce(t.payload ->> 'email', '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
      )
  ), explicit_batches as (
    select trim(split.batch_id) as batch_id
    from teacher_rows as t
    cross join lateral regexp_split_to_table(coalesce(t.payload ->> 'batch', ''), '\s*,\s*') as split(batch_id)
    where trim(split.batch_id) <> ''
  )
  select distinct b.record_id
  from public.academy_records as b
  where b.record_type = 'batch'
    and (
      b.record_id in (select batch_id from explicit_batches)
      or lower(coalesce(b.payload ->> 'course', '')) in (select public.current_oxford_teacher_courses())
    );
$$;

create or replace function public.current_oxford_teacher_student_ids()
returns setof text
language sql
stable
security definer
set search_path = pg_catalog, public
set row_security = off
as $$
  select s.record_id
  from public.academy_records as s
  where s.record_type = 'student'
    and (
      coalesce(nullif(s.payload ->> 'batchId', ''), s.payload ->> 'batch') in (select public.current_oxford_teacher_batch_ids())
      or lower(coalesce(s.payload ->> 'course', '')) in (select public.current_oxford_teacher_courses())
    );
$$;

create or replace function public.current_oxford_teacher_assignment_ids()
returns setof text
language sql
stable
security definer
set search_path = pg_catalog, public
set row_security = off
as $$
  select a.record_id
  from public.academy_records as a
  where a.record_type = 'assignment'
    and (
      a.payload ->> 'authorId' = auth.uid()::text
      or (a.payload ->> 'targetType' = 'batch' and a.payload ->> 'targetId' in (select public.current_oxford_teacher_batch_ids()))
      or (a.payload ->> 'targetType' = 'course' and lower(coalesce(a.payload ->> 'targetId', '')) in (select public.current_oxford_teacher_courses()))
    );
$$;

revoke all on function public.current_oxford_student_ids() from public;
revoke all on function public.current_oxford_student_batch_ids() from public;
revoke all on function public.current_oxford_student_courses() from public;
revoke all on function public.current_oxford_teacher_courses() from public;
revoke all on function public.current_oxford_teacher_batch_ids() from public;
revoke all on function public.current_oxford_teacher_student_ids() from public;
revoke all on function public.current_oxford_teacher_assignment_ids() from public;
grant execute on function public.current_oxford_student_ids() to authenticated;
grant execute on function public.current_oxford_student_batch_ids() to authenticated;
grant execute on function public.current_oxford_student_courses() to authenticated;
grant execute on function public.current_oxford_teacher_courses() to authenticated;
grant execute on function public.current_oxford_teacher_batch_ids() to authenticated;
grant execute on function public.current_oxford_teacher_student_ids() to authenticated;
grant execute on function public.current_oxford_teacher_assignment_ids() to authenticated;

drop policy if exists "Oxford records readable by staff and linked student" on public.academy_records;
drop policy if exists "Oxford admins manage all records" on public.academy_records;
drop policy if exists "Oxford faculty manage classroom records" on public.academy_records;
drop policy if exists "Public can submit new admissions" on public.academy_records;
drop policy if exists "Oxford public course and session catalog" on public.academy_records;
drop policy if exists "Oxford admin reads all records" on public.academy_records;
drop policy if exists "Oxford admin manages all records" on public.academy_records;
drop policy if exists "Oxford scoped portal reads" on public.academy_records;
drop policy if exists "Oxford public admissions insert" on public.academy_records;
drop policy if exists "Oxford student profile requests" on public.academy_records;
drop policy if exists "Oxford teacher classroom writes" on public.academy_records;

create policy "Oxford public course and session catalog"
on public.academy_records for select to anon, authenticated
using (record_type in ('course', 'session'));

create policy "Oxford admin reads all records"
on public.academy_records for select to authenticated
using (public.current_oxford_role() in ('admin', 'administrator'));

create policy "Oxford admin manages all records"
on public.academy_records for all to authenticated
using (public.current_oxford_role() in ('admin', 'administrator'))
with check (public.current_oxford_role() in ('admin', 'administrator'));

create policy "Oxford scoped portal reads"
on public.academy_records for select to authenticated
using (
  (
    public.current_oxford_role() in ('teacher', 'faculty', 'instructor')
    and (
      record_type in ('course', 'session', 'notice')
      or (record_type = 'teacher' and (
        payload ->> 'userId' = auth.uid()::text
        or lower(coalesce(payload ->> 'email', '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
      ))
      or (record_type = 'batch' and record_id in (select public.current_oxford_teacher_batch_ids()))
      or (record_type = 'student' and record_id in (select public.current_oxford_teacher_student_ids()))
      or (record_type = 'attendance' and (
        split_part(coalesce(payload ->> 'groupId', split_part(record_id, '::', 1)), '::', 2) in (select public.current_oxford_teacher_batch_ids())
        or payload ->> 'studentId' in (select public.current_oxford_teacher_student_ids())
      ))
      or (record_type = 'syllabusProgress' and record_id in (select public.current_oxford_teacher_batch_ids()))
      or (record_type = 'studentEvaluation' and record_id in (select public.current_oxford_teacher_student_ids()))
      or (record_type = 'assignment' and record_id in (select public.current_oxford_teacher_assignment_ids()))
    )
  )
  or (
    public.current_oxford_role() in ('student', 'learner')
    and (
      record_type in ('course', 'session', 'notice')
      or (record_type = 'student' and record_id in (select public.current_oxford_student_ids()))
      or (record_type = 'admission' and (
        payload ->> 'userId' = auth.uid()::text
        or lower(coalesce(payload ->> 'email', '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
      ))
      or (record_type = 'profileEditRequest' and payload ->> 'userId' = auth.uid()::text)
      or (record_type = 'batch' and record_id in (select public.current_oxford_student_batch_ids()))
      or (record_type = 'attendance' and (
        payload ->> 'userId' = auth.uid()::text
        or lower(coalesce(payload ->> 'studentEmail', '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
        or payload ->> 'studentId' in (select public.current_oxford_student_ids())
      ))
      or (record_type = 'syllabusProgress' and record_id in (select public.current_oxford_student_batch_ids()))
      or (record_type = 'assignment' and (
        (payload ->> 'targetType' = 'batch' and payload ->> 'targetId' in (select public.current_oxford_student_batch_ids()))
        or (payload ->> 'targetType' = 'course' and lower(coalesce(payload ->> 'targetId', '')) in (select public.current_oxford_student_courses()))
        or coalesce(payload ->> 'targetType', '') = 'academy'
      ))
    )
  )
);

create policy "Oxford public admissions insert"
on public.academy_records for insert to anon, authenticated
with check (
  record_type = 'admission'
  and coalesce(payload ->> 'status', '') in ('New', 'Pending')
  and char_length(coalesce(payload ->> 'name', '')) between 2 and 100
  and char_length(coalesce(payload ->> 'father', '')) between 2 and 100
  and char_length(coalesce(payload ->> 'phone', '')) between 10 and 18
  and coalesce(payload ->> 'email', '') ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  and char_length(coalesce(payload ->> 'notes', '')) <= 2000
  and octet_length(payload::text) <= 400000
  and (
    (auth.role() = 'anon' and coalesce(payload ->> 'userId', '') = '')
    or (
      auth.role() = 'authenticated'
      and public.current_oxford_role() in ('student', 'learner')
      and payload ->> 'userId' = auth.uid()::text
    )
  )
  and (
    (payload ->> 'gender' = 'Male' and payload ->> 'sessionId' = 'boys-1')
    or (payload ->> 'gender' = 'Female' and payload ->> 'sessionId' in ('females-1', 'females-2'))
  )
);

create policy "Oxford student profile requests"
on public.academy_records for all to authenticated
using (
  public.current_oxford_role() in ('student', 'learner')
  and record_type = 'profileEditRequest'
  and payload ->> 'userId' = auth.uid()::text
)
with check (
  public.current_oxford_role() in ('student', 'learner')
  and record_type = 'profileEditRequest'
  and payload ->> 'userId' = auth.uid()::text
  and char_length(coalesce(payload ->> 'requestedFather', '')) <= 100
  and char_length(coalesce(payload ->> 'requestedPhone', '')) <= 18
  and char_length(coalesce(payload ->> 'reason', '')) <= 2000
  and octet_length(payload::text) <= 400000
);

create policy "Oxford teacher classroom writes"
on public.academy_records for all to authenticated
using (
  public.current_oxford_role() in ('teacher', 'faculty', 'instructor')
  and (
    (record_type = 'attendance' and (
      split_part(coalesce(payload ->> 'groupId', split_part(record_id, '::', 1)), '::', 2) in (select public.current_oxford_teacher_batch_ids())
      or payload ->> 'studentId' in (select public.current_oxford_teacher_student_ids())
    ))
    or (record_type = 'syllabusProgress' and record_id in (select public.current_oxford_teacher_batch_ids()))
    or (record_type = 'studentEvaluation' and record_id in (select public.current_oxford_teacher_student_ids()))
    or (record_type = 'assignment' and record_id in (select public.current_oxford_teacher_assignment_ids()))
  )
)
with check (
  public.current_oxford_role() in ('teacher', 'faculty', 'instructor')
  and (
    (record_type = 'attendance' and (
      split_part(coalesce(payload ->> 'groupId', split_part(record_id, '::', 1)), '::', 2) in (select public.current_oxford_teacher_batch_ids())
      or payload ->> 'studentId' in (select public.current_oxford_teacher_student_ids())
      or (payload ->> '_deleted' = 'true' and split_part(record_id, '::', 2) in (select public.current_oxford_teacher_batch_ids()))
    ))
    or (record_type = 'syllabusProgress' and (
      record_id in (select public.current_oxford_teacher_batch_ids())
      or (payload ->> '_deleted' = 'true' and record_id in (select public.current_oxford_teacher_batch_ids()))
    ))
    or (record_type = 'studentEvaluation' and (
      record_id in (select public.current_oxford_teacher_student_ids())
      or (payload ->> '_deleted' = 'true' and record_id in (select public.current_oxford_teacher_student_ids()))
    ))
    or (record_type = 'assignment' and (
      (
        payload ->> 'authorId' = auth.uid()::text
        and coalesce(payload ->> 'targetType', '') in ('academy', 'course', 'batch')
        and (
          payload ->> 'targetType' = 'academy'
          or (payload ->> 'targetType' = 'batch' and payload ->> 'targetId' in (select public.current_oxford_teacher_batch_ids()))
          or (payload ->> 'targetType' = 'course' and lower(coalesce(payload ->> 'targetId', '')) in (select public.current_oxford_teacher_courses()))
        )
      )
      or (payload ->> '_deleted' = 'true' and record_id in (select public.current_oxford_teacher_assignment_ids()))
    ))
  )
);
