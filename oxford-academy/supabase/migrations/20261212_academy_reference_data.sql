-- Idempotent reference setup for Oxford Academy's existing shared record store.
-- Existing operational records and profile/auth IDs are intentionally untouched.
create table if not exists public.academy_records (
  record_type text not null,
  record_id text not null,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (record_type, record_id)
);

create index if not exists academy_records_admission_status_idx
  on public.academy_records ((payload ->> 'status'))
  where record_type = 'admission';

create index if not exists academy_records_student_email_idx
  on public.academy_records (lower(payload ->> 'email'))
  where record_type = 'student';

create index if not exists academy_records_student_user_id_idx
  on public.academy_records ((payload ->> 'userId'))
  where record_type = 'student';

alter table public.academy_records enable row level security;
grant select on public.academy_records to anon, authenticated;

drop policy if exists "Oxford reference catalog readable" on public.academy_records;
create policy "Oxford reference catalog readable"
  on public.academy_records for select to anon, authenticated
  using (record_type in ('course', 'session'));

insert into public.academy_records (record_type, record_id, payload)
values
  ('course', 'C-01', '{"id":"C-01","name":"Basic Computer","duration":"3 Months","fee":1000,"seats":25,"enrolled":0,"available":true,"modules":["Computer fundamentals","File and folder management","Internet and email","Typing practice"]}'::jsonb),
  ('course', 'C-02', '{"id":"C-02","name":"Graphic Designing","duration":"4 Months","fee":1000,"seats":20,"enrolled":0,"available":true,"modules":["Adobe Photoshop","Adobe Illustrator","CorelDRAW","Print and social media design"]}'::jsonb),
  ('course', 'C-03', '{"id":"C-03","name":"Video Editing","duration":"3 Months","fee":1000,"seats":20,"enrolled":0,"available":true,"modules":["Editing workflow","Timeline and audio","Transitions and titles","Exporting video"]}'::jsonb),
  ('course', 'C-04', '{"id":"C-04","name":"Web Development","duration":"6 Months","fee":1000,"seats":20,"enrolled":0,"available":true,"modules":["HTML and CSS","JavaScript","Responsive design","React fundamentals"]}'::jsonb),
  ('course', 'C-05', '{"id":"C-05","name":"MS Office","duration":"2 Months","fee":1000,"seats":20,"enrolled":0,"available":true,"modules":["MS Word","MS Excel","MS PowerPoint"]}'::jsonb),
  ('course', 'C-06', '{"id":"C-06","name":"InPage, Urdu Typing & Publishing","duration":"6 Weeks","fee":1000,"seats":20,"enrolled":0,"available":true}'::jsonb),
  ('course', 'C-07', '{"id":"C-07","name":"Brand Identity & Social Media Design","duration":"2 Months","fee":1000,"seats":20,"enrolled":0,"available":true}'::jsonb),
  ('course', 'C-08', '{"id":"C-08","name":"Short-Form Video & Content Editing","duration":"2 Months","fee":1000,"seats":20,"enrolled":0,"available":true}'::jsonb),
  ('course', 'C-09', '{"id":"C-09","name":"Modern Frontend Development with React","duration":"3 Months","fee":1000,"seats":20,"enrolled":0,"available":true}'::jsonb)
on conflict (record_type, record_id) do nothing;

insert into public.academy_records (record_type, record_id, payload)
values
  ('session', 'boys-1', '{"id":"boys-1","name":"1 Boys Session","audience":"Boys","days":"Monday to Friday","startTime":"09:00","endTime":"11:00","time":"09:00 AM - 11:00 AM"}'::jsonb),
  ('session', 'females-1', '{"id":"females-1","name":"1 Females Session","audience":"Females","days":"Monday to Friday","startTime":"12:00","endTime":"14:00","time":"12:00 PM - 02:00 PM"}'::jsonb),
  ('session', 'females-2', '{"id":"females-2","name":"2 Females Session","audience":"Females","days":"Monday to Friday","startTime":"16:30","endTime":"18:30","time":"04:30 PM - 06:30 PM"}'::jsonb)
on conflict (record_type, record_id) do nothing;
