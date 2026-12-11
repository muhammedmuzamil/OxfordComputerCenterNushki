-- Allow an authenticated student, teacher, or administrator to update only
-- their own avatar/photo without granting direct writes to protected records.
-- Apply after 202612120001_security_hardening.sql.

create or replace function public.update_own_oxford_profile_photo(
  p_photo_data_url text,
  p_avatar_style text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare
  v_user_id uuid := auth.uid();
  v_role text;
  v_record_type text;
  v_record_id text;
  v_payload jsonb;
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if coalesce(p_avatar_style, '') not in ('', 'Male', 'Female') then
    raise exception 'Unsupported avatar style';
  end if;

  if coalesce(p_photo_data_url, '') <> '' and (
    length(p_photo_data_url) > 260000
    or p_photo_data_url !~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$'
  ) then
    raise exception 'Unsupported profile image';
  end if;

  v_role := public.current_oxford_role();
  if v_role in ('admin', 'administrator') then
    insert into public.academy_records (record_type, record_id, payload, updated_at)
    values (
      'profilePhoto',
      v_user_id::text,
      jsonb_build_object(
        'id', v_user_id::text,
        'userId', v_user_id::text,
        'email', v_email,
        'photoDataUrl', coalesce(p_photo_data_url, ''),
        'avatarStyle', coalesce(p_avatar_style, ''),
        'updatedAt', now()
      ),
      now()
    )
    on conflict (record_type, record_id) do update
      set payload = excluded.payload,
          updated_at = excluded.updated_at;
    return jsonb_build_object('updated', true, 'recordType', 'profilePhoto');
  elsif v_role in ('student', 'learner') then
    v_record_type := 'student';
  elsif v_role in ('teacher', 'faculty', 'instructor') then
    v_record_type := 'teacher';
  else
    raise exception 'A supported academy profile is required';
  end if;

  select r.record_id, r.payload
    into v_record_id, v_payload
    from public.academy_records as r
   where r.record_type = v_record_type
     and (
       r.payload ->> 'userId' = v_user_id::text
       or (v_email <> '' and lower(coalesce(r.payload ->> 'email', '')) = v_email)
     )
   order by (r.payload ->> 'userId' = v_user_id::text) desc
   limit 1
   for update;

  if v_record_id is null then
    raise exception 'No linked academy profile was found';
  end if;

  v_payload := jsonb_set(
    jsonb_set(coalesce(v_payload, '{}'::jsonb), '{photoDataUrl}', to_jsonb(coalesce(p_photo_data_url, '')), true),
    '{avatarStyle}',
    to_jsonb(coalesce(p_avatar_style, '')),
    true
  );

  update public.academy_records
     set payload = v_payload,
         updated_at = now()
   where record_type = v_record_type
     and record_id = v_record_id;

  return jsonb_build_object('updated', true, 'recordType', v_record_type);
end;
$$;

revoke all on function public.update_own_oxford_profile_photo(text, text) from public, anon;
grant execute on function public.update_own_oxford_profile_photo(text, text) to authenticated;
