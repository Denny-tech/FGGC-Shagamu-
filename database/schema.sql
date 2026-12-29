-- Result Management Portal: Supabase schema. Run once on a fresh project.
-- Logins live in auth.users, so there is no password_hash here.

create table users (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null,            -- Surname FirstName MiddleName
  email text unique,
  role text not null check (role in ('admin','teacher','student')),
  initials text,
  is_verified boolean not null default false
);

create table academic_terms (
  id uuid primary key default gen_random_uuid(),
  term_name text not null check (term_name in ('First Term','Second Term','Third Term')),
  session_year text not null,
  term_ending_date date, next_term_begins date, next_term_ends date,
  is_active boolean not null default false,
  teacher_claim_window_open boolean not null default false,
  results_published boolean not null default false,
  show_class_position boolean not null default false,
  unique (term_name, session_year)
);
create unique index one_active_term on academic_terms (is_active) where is_active;

create table classes (id uuid primary key default gen_random_uuid(), name text unique not null);
create table subjects (id uuid primary key default gen_random_uuid(), name text unique not null);

-- Subjects each class offers: the checklist used before publishing
create table class_subjects (
  class_id uuid references classes, subject_id uuid references subjects,
  primary key (class_id, subject_id)
);

-- Per term, so old report cards never change
create table class_teachers (
  term_id uuid references academic_terms, class_id uuid references classes,
  teacher_id uuid not null references users,
  primary key (term_id, class_id), unique (term_id, teacher_id)
);

create table teacher_subject_assignments (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references users,
  class_id uuid not null, subject_id uuid not null,
  term_id uuid not null references academic_terms,
  foreign key (class_id, subject_id) references class_subjects,
  unique (class_id, subject_id, term_id)
);

create table students (
  user_id uuid primary key references users on delete cascade,
  admission_number text unique not null,
  class_id uuid not null references classes,
  parent_name text, parent_contact text,
  onboarding_completed boolean not null default false,
  is_active boolean not null default true
);

-- One row per student per term (also the term's enrolment record)
create table student_term_reports (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students,
  class_id uuid not null references classes,
  term_id uuid not null references academic_terms,
  times_school_opened int check (times_school_opened >= 0),
  times_present int check (times_present >= 0),
  overall_percentage numeric(5,2),
  class_position int,
  affective_psychomotor_ratings jsonb not null default '{}',
  total_behavioral_score int not null default 0,
  class_teacher_comment text, head_teacher_comment text, promoted_to text,
  check (times_present <= times_school_opened),
  unique (student_id, term_id)
);

create table student_scores (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students,
  class_id uuid not null, subject_id uuid not null,
  term_id uuid not null references academic_terms,
  subject_teacher_id uuid references users,
  ca_score numeric check (ca_score between 0 and 40),
  exam_score numeric check (exam_score between 0 and 60),
  total_score numeric, grade text, remark text,
  foreign key (class_id, subject_id) references class_subjects,
  unique (student_id, subject_id, term_id)
);

-- ---------- Helpers ----------
create function is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from users where id = auth.uid() and role = 'admin') $$;

create function is_staff() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from users where id = auth.uid() and role in ('admin','teacher')) $$;

create function is_open(t uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from academic_terms where id = t and not results_published) $$;

create function teaches(c uuid, s uuid, t uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from teacher_subject_assignments
   where teacher_id = auth.uid() and class_id = c and subject_id = s and term_id = t) $$;

create function is_class_teacher(c uuid, t uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from class_teachers where teacher_id = auth.uid() and class_id = c and term_id = t) $$;

-- ---------- Triggers ----------
create function set_initials() returns trigger language plpgsql as $$
declare p text[] := regexp_split_to_array(trim(new.full_name), '\s+');
begin
  new.initials := upper(case when array_length(p,1) >= 3 then left(p[2],1) || left(p[3],1)
                             else left(p[1],1) || coalesce(left(p[2],1),'') end);
  return new;
end $$;
create trigger t_initials before insert or update of full_name on users
for each row execute function set_initials();

create function score_compute() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from student_term_reports where student_id = new.student_id
                 and class_id = new.class_id and term_id = new.term_id) then
    raise exception 'Student is not in this class for this term';
  end if;
  new.subject_teacher_id := coalesce((select teacher_id from teacher_subject_assignments
    where class_id = new.class_id and subject_id = new.subject_id and term_id = new.term_id),
    new.subject_teacher_id);
  new.total_score := coalesce(new.ca_score,0) + coalesce(new.exam_score,0);
  new.grade := null; new.remark := null;
  -- No grade until both scores are in
  if new.ca_score is not null and new.exam_score is not null then
    new.grade := case when new.total_score >= 70 then 'A' when new.total_score >= 60 then 'B'
                      when new.total_score >= 50 then 'C' when new.total_score >= 40 then 'D' else 'E' end;
    new.remark := case new.grade when 'A' then 'Excellent' when 'B' then 'Very Good'
                      when 'C' then 'Good' when 'D' then 'Fair' else 'Poor' end;
  end if;
  return new;
end $$;
create trigger t_score before insert or update on student_scores
for each row execute function score_compute();

create function recalc_class(c uuid, t uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  update student_term_reports r set overall_percentage =
    (select round(avg(total_score),2) from student_scores s
     where s.student_id = r.student_id and s.term_id = t and s.class_id = c
       and (s.ca_score is not null or s.exam_score is not null))
  where r.class_id = c and r.term_id = t;

  update student_term_reports r set class_position = x.pos
  from (select id, case when overall_percentage is not null then
          rank() over (order by overall_percentage desc nulls last) end as pos
        from student_term_reports where class_id = c and term_id = t) x
  where r.id = x.id;
end $$;
revoke execute on function recalc_class(uuid,uuid) from public, anon, authenticated;

create function after_score() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then perform recalc_class(old.class_id, old.term_id);
  else perform recalc_class(new.class_id, new.term_id); end if;
  return null;
end $$;
create trigger t_after_score after insert or update or delete on student_scores
for each row execute function after_score();

create function report_guard() returns trigger language plpgsql security definer set search_path = public as $$
declare v jsonb;
begin
  -- RLS cannot protect columns, so block teacher edits to admin and computed fields
  if pg_trigger_depth() = 1 and auth.uid() is not null and not is_admin() and
     (new.student_id, new.class_id, new.term_id, new.head_teacher_comment, new.promoted_to,
      new.overall_percentage, new.class_position)
     is distinct from
     (old.student_id, old.class_id, old.term_id, old.head_teacher_comment, old.promoted_to,
      old.overall_percentage, old.class_position) then
    raise exception 'Only the Admin can change these fields';
  end if;
  new.total_behavioral_score := 0;
  for v in select value from jsonb_each(new.affective_psychomotor_ratings) loop
    if v::text !~ '^[1-5]$' then raise exception 'Ratings must be whole numbers 1 to 5'; end if;
    new.total_behavioral_score := new.total_behavioral_score + v::text::int;
  end loop;
  return new;
end $$;
create trigger t_report before update on student_term_reports
for each row execute function report_guard();

create function enrol_student() returns trigger language plpgsql security definer set search_path = public as $$
declare t academic_terms; old_class uuid;
begin
  select * into t from academic_terms where is_active;
  -- A promotion after publishing must not move this term's report
  if t.id is null or t.results_published or not new.is_active then return new; end if;
  select class_id into old_class from student_term_reports where student_id = new.user_id and term_id = t.id;
  insert into student_term_reports (student_id, class_id, term_id) values (new.user_id, new.class_id, t.id)
  on conflict (student_id, term_id) do update set class_id = excluded.class_id;
  if old_class <> new.class_id then
    perform recalc_class(old_class, t.id); perform recalc_class(new.class_id, t.id);
  end if;
  return new;
end $$;
create trigger t_enrol after insert or update of class_id, is_active on students
for each row execute function enrol_student();

create function enrol_term() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.is_active and not new.results_published then
    insert into student_term_reports (student_id, class_id, term_id)
    select user_id, class_id, new.id from students where is_active
    on conflict (student_id, term_id) do nothing;
  end if;
  return new;
end $$;
create trigger t_enrol_term after insert or update of is_active on academic_terms
for each row execute function enrol_term();

create function check_publish() returns trigger language plpgsql security definer set search_path = public as $$
declare missing int;
begin
  select count(*) into missing
  from student_term_reports r
  left join class_subjects cs on cs.class_id = r.class_id
  left join student_scores s on s.student_id = r.student_id and s.term_id = r.term_id
    and s.class_id = r.class_id and s.subject_id = cs.subject_id
  where r.term_id = new.id and (s.ca_score is null or s.exam_score is null);
  if missing > 0 then raise exception 'Cannot publish: % subject results are incomplete', missing; end if;
  return new;
end $$;
create trigger t_publish before update of results_published on academic_terms
for each row when (new.results_published and not old.results_published)
execute function check_publish();

-- ---------- Row-Level Security ----------
do $$ declare t text; begin
  foreach t in array array['users','academic_terms','classes','subjects','class_subjects','class_teachers',
    'teacher_subject_assignments','students','student_term_reports','student_scores'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy admin_all on %I for all to authenticated using (is_admin()) with check (is_admin())', t);
  end loop;
  foreach t in array array['academic_terms','classes','subjects','class_subjects'] loop
    execute format('create policy read_all on %I for select to authenticated using (true)', t);
  end loop;
  foreach t in array array['class_teachers','teacher_subject_assignments'] loop
    execute format('create policy staff_read on %I for select to authenticated using (is_staff())', t);
    execute format('create policy claim on %I for insert to authenticated with check (
      teacher_id = auth.uid() and is_staff() and exists (select 1 from academic_terms a
      where a.id = term_id and a.is_active and a.teacher_claim_window_open))', t);
    execute format('create policy unclaim on %I for delete to authenticated using (
      teacher_id = auth.uid() and exists (select 1 from academic_terms a
      where a.id = term_id and a.is_active and a.teacher_claim_window_open))', t);
  end loop;
end $$;

create policy self_or_staff on users for select to authenticated using (id = auth.uid() or is_staff());
create policy self_read on students for select to authenticated using (user_id = auth.uid());

create policy teacher_read on student_scores for select to authenticated
  using (teaches(class_id, subject_id, term_id) or is_class_teacher(class_id, term_id));
create policy teacher_insert on student_scores for insert to authenticated
  with check (teaches(class_id, subject_id, term_id) and is_open(term_id));
create policy teacher_update on student_scores for update to authenticated
  using (teaches(class_id, subject_id, term_id) and is_open(term_id))
  with check (teaches(class_id, subject_id, term_id) and is_open(term_id));

create policy ct_read on student_term_reports for select to authenticated
  using (is_class_teacher(class_id, term_id));
create policy ct_update on student_term_reports for update to authenticated
  using (is_class_teacher(class_id, term_id) and is_open(term_id))
  with check (is_class_teacher(class_id, term_id) and is_open(term_id));

-- ---------- App functions ----------
-- Roster for the score grid, without exposing parent contacts
create function class_roster(c uuid, t uuid)
returns table (student_id uuid, full_name text, admission_number text)
language sql stable security definer set search_path = public as $$
  select r.student_id, u.full_name, s.admission_number
  from student_term_reports r
  join students s on s.user_id = r.student_id
  join users u on u.id = r.student_id
  where r.class_id = c and r.term_id = t
    and (is_admin() or is_class_teacher(c,t) or exists (select 1 from teacher_subject_assignments a
         where a.teacher_id = auth.uid() and a.class_id = c and a.term_id = t))
  order by u.full_name
$$;

create function complete_onboarding(p_name text, p_contact text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(trim(p_name),'') = '' or coalesce(trim(p_contact),'') = '' then
    raise exception 'Parent name and contact are required';
  end if;
  update students set parent_name = p_name, parent_contact = p_contact, onboarding_completed = true
  where user_id = auth.uid();
  update users set is_verified = true where id = auth.uid() and role = 'student';
end $$;

-- The only way a student reads a report: hides position unless enabled
create function my_report(t uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'term', to_jsonb(a),
    'name', u.full_name, 'admission_number', s.admission_number, 'class', c.name,
    'number_on_roll', (select count(*) from student_term_reports x where x.class_id = r.class_id and x.term_id = t),
    'report', to_jsonb(r) - 'class_position',
    'position', case when a.show_class_position then r.class_position end,
    'scores', (select jsonb_agg(jsonb_build_object('subject', j.name, 'ca', sc.ca_score,
        'exam', sc.exam_score, 'total', sc.total_score, 'grade', sc.grade, 'remark', sc.remark,
        'initials', tu.initials) order by j.name)
      from student_scores sc join subjects j on j.id = sc.subject_id
      left join users tu on tu.id = sc.subject_teacher_id
      where sc.student_id = r.student_id and sc.term_id = t and sc.class_id = r.class_id))
  from student_term_reports r
  join academic_terms a on a.id = r.term_id
  join students s on s.user_id = r.student_id
  join users u on u.id = r.student_id
  join classes c on c.id = r.class_id
  where r.student_id = auth.uid() and r.term_id = t and a.results_published
$$;

-- ---------- Seed data ----------
insert into classes (name) select 'Basic ' || n from generate_series(1,6) n;
insert into subjects (name) select unnest(array['English Language','Mathematics','Social Studies',
  'Basic Science/Tech','History','C.R.K/I.R.K','Literature','Handwriting','Fine Art/CCA',
  'Verbal Reasoning','Quantitative Reasoning','Vocational Aptitude','Computer Science',
  'Civic Education','P.H.E','Pre-Vocational','National Value']);
