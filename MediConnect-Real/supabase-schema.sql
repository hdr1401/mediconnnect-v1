-- =========================================
-- MEDICONNECT — PRODUCTION SUPABASE SCHEMA (v3 REAL)
-- Paste into Supabase SQL Editor & Click RUN
-- =========================================

create table if not exists patients (
  id text primary key,
  user_id uuid unique references auth.users(id) on delete cascade,
  full_name text not null,
  dob date,
  age int,
  gender text,
  mobile text unique not null,
  email text unique not null,
  blood_group text default 'Not Specified',
  allergies jsonb default '[]'::jsonb,
  created_at timestamptz default now()
);

create table if not exists hospitals (
  id text primary key,
  user_id uuid unique references auth.users(id) on delete cascade,
  name text not null,
  reg_number text unique not null,
  facility_type text,
  location text,
  contact text,
  email text unique not null,
  status text default 'Pending',
  submitted_at date default current_date
);

create table if not exists doctors (
  id text primary key,
  hospital_id text references hospitals(id) on delete cascade,
  name text not null,
  specialization text,
  department text,
  license text,
  status text default 'Active',
  created_at timestamptz default now()
);

create table if not exists staff (
  id text primary key,
  hospital_id text references hospitals(id) on delete cascade,
  name text not null,
  role text,
  department text,
  contact text,
  status text default 'Active',
  created_at timestamptz default now()
);

create table if not exists medical_records (
  id text primary key,
  patient_id text references patients(id) on delete cascade,
  patient_name text,
  hospital_id text references hospitals(id),
  hospital_name text,
  doctor_name text not null,
  department text,
  visit_type text,
  visit_date date not null,
  symptoms text,
  diagnosis text not null,
  vitals jsonb default '{}'::jsonb,
  allergies text,
  notes text,
  prescriptions jsonb default '[]'::jsonb,
  lab_reports jsonb default '[]'::jsonb,
  finalized boolean default true,
  amendments jsonb default '[]'::jsonb,
  created_at timestamptz default now()
);

create table if not exists consents (
  id text primary key,
  patient_id text references patients(id) on delete cascade,
  patient_name text,
  hospital_id text references hospitals(id) on delete cascade,
  hospital_name text,
  purpose text,
  categories text[],
  duration text,
  status text default 'Awaiting Consent',
  request_date date default current_date,
  created_at timestamptz default now()
);

create table if not exists appointments (
  id text primary key,
  patient_id text references patients(id) on delete cascade,
  patient_name text,
  hospital_id text references hospitals(id),
  hospital_name text,
  doctor_name text,
  department text,
  date date,
  time text,
  reason text,
  status text default 'Upcoming',
  created_at timestamptz default now()
);

create table if not exists notifications (
  id text primary key,
  target_id text,
  role text not null,
  title text not null,
  message text not null,
  link text default '#',
  read boolean default false,
  created_at timestamptz default now()
);

create table if not exists audit_logs (
  id text primary key,
  actor text not null,
  role text not null,
  action text not null,
  target_id text,
  details text,
  created_at timestamptz default now()
);

-- Create Private Storage Bucket for Medical Reports
insert into storage.buckets (id, name, public)
values ('medical-reports', 'medical-reports', false)
on conflict (id) do nothing;

-- Allow authenticated users to upload & view medical reports
create policy "Authenticated upload medical reports"
on storage.objects for insert to authenticated
with check (bucket_id = 'medical-reports');

create policy "Authenticated read medical reports"
on storage.objects for select to authenticated
using (bucket_id = 'medical-reports');
