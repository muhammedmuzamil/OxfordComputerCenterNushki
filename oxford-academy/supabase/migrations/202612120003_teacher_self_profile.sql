-- Allow a signed-in teacher to update only their own faculty profile fields.
-- Apply after 202612120001_security_hardening.sql and
-- 202612120002_self_service_profile_photos.sql.

create or replace function public.update_own_oxford_teacher_profile(p_profile jsonb)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare
  v_user_id uuid := auth.uid();
  v_role text;
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  v_record_id text;
  v_payload jsonb;
  v_name text := btrim(coalesce(p_profile ->> 'name', ''));
  v_phone text := btrim(coalesce(p_profile ->> 'phone', ''));
  v_gender text := coalesce(p_profile ->> 'gender', '');
  v_qualification text := coalesce(p_profile ->> 'qualification', '');
  v_designation text := btrim(coalesce(p_profile ->> 'designation', 'Instructor'));
  v_photo text := coalesce(p_profile ->> 'photoDataUrl', '');
  v_avatar text := coalesce(p_profile ->> 'avatarStyle', '');
  v_phone_digits text;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;
  if jsonb_typeof(coalesce(p_profile, '{}'::jsonb)) <> 'object' then
    raise exception 'Invalid profile';
  end if;

  v_role := public.current_oxford_role();
  if v_role not in ('teacher', 'faculty', 'instructor') then
    raise exception 'A teacher account is required';
  end if;

  v_phone_digits := regexp_replace(v_phone, '[^0-9]', '', 'g');
  if char_length(v_name) < 2 or char_length(v_name) > 100 or v_name ~ '[[:cntrl:]]' then
    raise exception 'Invalid teacher name';
  end if;
  if v_phone <> '' and (
    v_phone !~ '^\+?[0-9 ()-]{10,18}$'
    or char_length(v_phone_digits) < 10
    or char_length(v_phone_digits) > 15
  ) then
    raise exception 'Invalid contact number';
  end if;
  if v_gender not in ('', 'Male', 'Female') then
    raise exception 'Invalid gender';
  end if;
  if char_length(v_qualification) > 120 or v_qualification ~ '[[:cntrl:]]' then
    raise exception 'Invalid qualification';
  end if;
  if char_length(v_designation) < 1 or char_length(v_designation) > 80 or v_designation ~ '[[:cntrl:]]' then
    raise exception 'Invalid designation';
  end if;
  if v_avatar not in ('', 'Male', 'Female') then
    raise exception 'Invalid avatar';
  end if;
  if v_photo <> '' and (
    char_length(v_photo) > 260000
    or v_photo !~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$'
  ) then
    raise exception 'Invalid profile photo';
  end if;

  select t.record_id, t.payload
    into v_record_id, v_payload
    from public.academy_records as t
   where t.record_type = 'teacher'
     and (
       t.payload ->> 'userId' = v_user_id::text
       or (v_email <> '' and lower(coalesce(t.payload ->> 'email', '')) = v_email)
     )
   order by (t.payload ->> 'userId' = v_user_id::text) desc
   limit 1
   for update;

  if v_record_id is null then
    -- A verified teacher account may create its own unassigned faculty profile.
    -- Course and batch assignments remain admin-managed and are not accepted here.
    v_record_id := 'FAC-' || v_user_id::text;
    select t.payload
      into v_payload
      from public.academy_records as t
     where t.record_type = 'teacher'
       and t.record_id = v_record_id
     for update;
    if v_payload is null then
      v_payload := jsonb_build_object(
        'id', v_record_id,
        'courses', '[]'::jsonb,
        'batch', '',
        'days', 'Monday to Friday',
        'status', 'Active'
      );
    end if;
  end if;

  v_payload := coalesce(v_payload, '{}'::jsonb) || jsonb_build_object(
    'id', v_record_id,
    'userId', v_user_id::text,
    'email', coalesce(nullif(v_payload ->> 'email', ''), v_email),
    'name', v_name,
    'phone', v_phone,
    'gender', v_gender,
    'qualification', v_qualification,
    'role', v_designation,
    'photoDataUrl', v_photo,
    'avatarStyle', v_avatar,
    'updatedAt', now()
  );

  insert into public.academy_records (record_type, record_id, payload, updated_at)
  values ('teacher', v_record_id, v_payload, now())
  on conflict (record_type, record_id) do update
    set payload = excluded.payload,
        updated_at = excluded.updated_at;

  return jsonb_build_object('updated', true, 'recordType', 'teacher');
end;
$$;

revoke all on function public.update_own_oxford_teacher_profile(jsonb) from public, anon;
grant execute on function public.update_own_oxford_teacher_profile(jsonb) to authenticated;
