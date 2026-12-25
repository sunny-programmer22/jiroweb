create extension if not exists "uuid-ossp";

create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text unique not null,
  full_name text,
  role text default 'client' check (role in ('client', 'admin')),
  created_at timestamptz default now()
);

create table if not exists public.site_config (
  id serial primary key,
  slogan text default 'যাত্রা শুরু হোক শুন্য থেকেই',
  short_description text default 'Websites with a point of view, built for people who care about the details.',
  whatsapp text default '+8801700000000',
  telegram text default '@jiroweb',
  phone text default '+8801700000000',
  bkash_number text default '01700000000',
  nagad_number text default '01700000000',
  rocket_number text default '01700000000',
  is_maintenance boolean default false,
  reopen_date timestamptz,
  updated_at timestamptz default now()
);

create table if not exists public.projects (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  project_name text not null,
  description text not null,
  status text default 'pending' check (status in ('pending', 'in-progress', 'question', 'completed', 'published')),
  admin_reply text,
  admin_question text,
  client_answer text,
  screenshots text[],
  final_url text,
  payment_status text default 'unpaid' check (payment_status in ('unpaid', 'verified')),
  transaction_id text,
  payment_method text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.messages (
  id uuid default uuid_generate_v4() primary key,
  project_id uuid references public.projects(id) on delete cascade not null,
  sender_id uuid references public.profiles(id) on delete cascade not null,
  message text not null,
  created_at timestamptz default now()
);

-- RLS policies
alter table public.profiles enable row level security;
alter table public.site_config enable row level security;
alter table public.projects enable row level security;
alter table public.messages enable row level security;

create policy "Public can read site config" on public.site_config for select using (true);
create policy "Admins can update site config" on public.site_config for update using (auth.uid() in (select id from public.profiles where role = 'admin'));

create policy "Users can read own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);

create policy "Clients can view own projects, admins view all" on public.projects for select using (auth.uid() = user_id or auth.uid() in (select id from public.profiles where role = 'admin'));
create policy "Clients can create own projects" on public.projects for insert with check (auth.uid() = user_id);
create policy "Clients/Admins can update projects" on public.projects for update using (auth.uid() = user_id or auth.uid() in (select id from public.profiles where role = 'admin'));

create policy "Participants can view messages" on public.messages for select using (true);
create policy "Participants can insert messages" on public.messages for insert with check (auth.uid() = sender_id);