-- ShifaCare clinic schema. All times are clinic-local (Asia/Karachi), stored as timestamp without time zone.
create schema if not exists clinic;

create table if not exists clinic.doctors (
  id          int primary key,
  slug        text unique not null,
  name        text not null,
  speciality  text not null,
  work_days   int[] not null,          -- ISO weekday: 1=Mon .. 7=Sun
  start_min   int not null,            -- minutes from midnight, e.g. 600 = 10:00
  end_min     int not null             -- closing time; last slot starts end_min - 30
);

create table if not exists clinic.users (
  id            int primary key,
  email         text unique not null,
  password_hash text not null,
  name          text not null,
  role          text not null check (role in ('patient','reception','doctor')),
  doctor_id     int references clinic.doctors(id)
);

create table if not exists clinic.appointments (
  id          serial primary key,
  doctor_id   int not null references clinic.doctors(id),
  patient_id  int not null references clinic.users(id),
  start_at    timestamp not null,
  status      text not null default 'BOOKED' check (status in ('BOOKED','CANCELLED')),
  reason      text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
-- A doctor can never hold two BOOKED appointments at the same time, even under concurrent confirms.
create unique index if not exists appointments_no_double_booking
  on clinic.appointments (doctor_id, start_at) where status = 'BOOKED';

create table if not exists clinic.change_log (
  id              serial primary key,
  appointment_id  int not null references clinic.appointments(id) on delete cascade,
  action          text not null check (action in ('BOOKED','RESCHEDULED','CANCELLED')),
  old_start       timestamp,
  new_start       timestamp,
  by_user_id      int references clinic.users(id),
  by_role         text not null,
  at              timestamptz not null default now()
);

create table if not exists clinic.chat_messages (
  id          serial primary key,
  user_id     int not null references clinic.users(id),
  role        text not null check (role in ('user','assistant')),
  content     text not null,
  card        jsonb,                   -- confirmation card / slot options rendered under an assistant message
  created_at  timestamptz not null default now()
);

create table if not exists clinic.pending_actions (
  id          uuid primary key default gen_random_uuid(),
  user_id     int not null references clinic.users(id),
  payload     jsonb not null,
  status      text not null default 'PENDING' check (status in ('PENDING','CONFIRMED','CANCELLED','EXPIRED')),
  created_at  timestamptz not null default now()
);

-- Restores exactly the challenge seed data. Called by the reception "Reset demo data" button.
create or replace function clinic.reset_demo() returns void language plpgsql as $$
declare h text := '$2b$10$QhmjlypJa.rqT8lKU4mRP.iTPeg38wn9OKmnsgFOX8deuThrD1YUu'; -- bcrypt('Demo123!')
begin
  delete from clinic.pending_actions;
  delete from clinic.chat_messages;
  delete from clinic.change_log;
  delete from clinic.appointments;
  delete from clinic.users;
  delete from clinic.doctors;

  insert into clinic.doctors values
    (1, 'nadia',  'Dr. Nadia Rehman', 'General Physician',        '{1,2,3,4,5}', 600, 780),
    (2, 'kashif', 'Dr. Kashif Mir',   'Dentist',                  '{1,3,5}',     900, 1080),
    (3, 'amna',   'Dr. Amna Farooq',  'Paediatrician (children)', '{2,4}',       660, 840);

  insert into clinic.users values
    (1, 'reception@shifacare.example', h, 'Reception',       'reception', null),
    (2, 'bilal@shifacare.example',     h, 'Bilal Hassan',    'patient',   null),
    (3, 'usama@shifacare.example',     h, 'Usama Tariq',     'patient',   null),
    (4, 'rabia@shifacare.example',     h, 'Rabia Anwar',     'patient',   null),
    (5, 'hira@shifacare.example',      h, 'Hira Siddiqui',   'patient',   null),
    (6, 'nadia@shifacare.example',     h, 'Dr. Nadia Rehman','doctor',    1),
    (7, 'kashif@shifacare.example',    h, 'Dr. Kashif Mir',  'doctor',    2),
    (8, 'amna@shifacare.example',      h, 'Dr. Amna Farooq', 'doctor',    3);

  insert into clinic.appointments (doctor_id, patient_id, start_at, reason) values
    (1, 2, '2026-12-17 11:00', null),
    (2, 3, '2026-12-16 16:00', null),
    (3, 4, '2026-12-17 11:00', 'For her child');
end $$;
