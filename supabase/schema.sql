create extension if not exists pgcrypto;

create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  full_name text not null,
  birth_date date,
  phone text,
  email text,
  goal text,
  clinical_notes text,
  allergies text,
  food_preferences text,
  restrictions text,
  activity_level text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  assessed_at timestamptz not null default now(),
  weight_kg numeric(6,2),
  height_cm numeric(6,2),
  body_fat_percent numeric(5,2),
  waist_cm numeric(6,2),
  hip_cm numeric(6,2),
  bmi numeric(5,2),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.diet_plans (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  status text not null default 'draft' check (status in ('draft', 'active', 'archived')),
  daily_calories integer,
  protein_g numeric(6,2),
  carbs_g numeric(6,2),
  fat_g numeric(6,2),
  instructions text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists patients_owner_id_idx on public.patients(owner_id);
create index if not exists assessments_patient_id_idx on public.assessments(patient_id);
create index if not exists diet_plans_patient_id_idx on public.diet_plans(patient_id);

alter table public.patients enable row level security;
alter table public.assessments enable row level security;
alter table public.diet_plans enable row level security;

grant select, insert, update, delete on public.patients to authenticated;
grant select, insert, update, delete on public.assessments to authenticated;
grant select, insert, update, delete on public.diet_plans to authenticated;

drop policy if exists "Nutritionists manage own patients" on public.patients;
create policy "Nutritionists manage own patients"
on public.patients
for all
to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

drop policy if exists "Nutritionists manage own assessments" on public.assessments;
create policy "Nutritionists manage own assessments"
on public.assessments
for all
to authenticated
using (
  owner_id = auth.uid()
  and exists (
    select 1 from public.patients
    where patients.id = assessments.patient_id
    and patients.owner_id = auth.uid()
  )
)
with check (
  owner_id = auth.uid()
  and exists (
    select 1 from public.patients
    where patients.id = assessments.patient_id
    and patients.owner_id = auth.uid()
  )
);

drop policy if exists "Nutritionists manage own diet plans" on public.diet_plans;
create policy "Nutritionists manage own diet plans"
on public.diet_plans
for all
to authenticated
using (
  owner_id = auth.uid()
  and exists (
    select 1 from public.patients
    where patients.id = diet_plans.patient_id
    and patients.owner_id = auth.uid()
  )
)
with check (
  owner_id = auth.uid()
  and exists (
    select 1 from public.patients
    where patients.id = diet_plans.patient_id
    and patients.owner_id = auth.uid()
  )
);
