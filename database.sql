-- Tables for DailyXpense. Safe to run again and again.
create table if not exists users (
  id uuid primary key,
  email text not null unique,
  created_at timestamptz not null default now()
);

-- Only a hash of each sign-in token is kept
create table if not exists sessions (
  token_hash text primary key,
  user_id uuid not null references users (id) on delete cascade,
  expires_at timestamptz not null
);
create index if not exists sessions_user on sessions (user_id);

-- Counts how many codes were asked for, so nobody can flood an inbox
create table if not exists code_requests (
  email text not null,
  address_hash text not null,
  created_at timestamptz not null default now()
);
create index if not exists code_requests_time on code_requests (created_at);

create table if not exists expenses (
  user_id uuid not null references users (id) on delete cascade,
  id text not null,
  description text not null,
  amount numeric(14, 2) not null,
  date timestamptz not null,
  category text not null,
  type text not null default 'expense' check (type in ('expense', 'income')),
  deleted boolean not null default false,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  -- When the server got it. Phones ask for everything saved since their last visit.
  saved_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists expenses_saved on expenses (user_id, saved_at);

create table if not exists settings (
  user_id uuid primary key references users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- The tables belong to the server. Nobody reaches them any other way.
alter table users enable row level security;
alter table sessions enable row level security;
alter table code_requests enable row level security;
alter table expenses enable row level security;
alter table settings enable row level security;
