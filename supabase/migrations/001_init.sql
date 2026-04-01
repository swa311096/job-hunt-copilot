-- Applications: tracks every job you've applied to
create table if not exists applications (
  id uuid primary key default gen_random_uuid(),
  company text not null,
  role text not null,
  status text not null default 'applied'
    check (status in ('applied','screening','interview','offer','rejected','ghosted','withdrawn')),
  applied_date date,
  source text, -- 'gmail' | 'outlook' | 'manual'
  jd_text text,
  fit_score integer, -- 0-100, set by resume analyzer
  notes text,
  last_activity timestamptz default now(),
  created_at timestamptz default now()
);

-- Resumes: versioned resume storage
create table if not exists resumes (
  id uuid primary key default gen_random_uuid(),
  name text not null, -- e.g. "Base Resume v2", "Google PM Tailored"
  version integer not null default 1,
  file_url text, -- Supabase Storage URL
  raw_text text, -- extracted plain text
  bullets jsonb, -- array of extracted bullet strings
  created_at timestamptz default now()
);

-- Resume analyses: bullet-level analysis results per JD
create table if not exists resume_analyses (
  id uuid primary key default gen_random_uuid(),
  resume_id uuid references resumes(id) on delete cascade,
  application_id uuid references applications(id) on delete set null,
  jd_text text not null,
  fit_score integer, -- 0-100
  bullet_results jsonb not null, -- array of { original, rewrite, reason, relevance_score }
  created_at timestamptz default now()
);

-- Email tokens: OAuth tokens for Gmail + Outlook
create table if not exists email_tokens (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('gmail', 'outlook')),
  email text not null,
  access_token text not null,
  refresh_token text,
  expires_at timestamptz,
  created_at timestamptz default now(),
  unique(provider, email)
);

-- Contacts: LinkedIn CRM (Phase 3)
create table if not exists contacts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  company text,
  role text,
  linkedin_url text,
  relationship text default 'none'
    check (relationship in ('none','1st','2nd','alumni','mutual')),
  outreach_status text default 'not_reached'
    check (outreach_status in ('not_reached','messaged','replied','meeting_set','warm')),
  last_contact date,
  notes text,
  created_at timestamptz default now()
);

-- Prep stories: STAR behavioral bank
create table if not exists prep_stories (
  id uuid primary key default gen_random_uuid(),
  headline text not null, -- 1-line summary
  situation text,
  task text,
  action text,
  result text,
  themes text[] default '{}', -- e.g. ['leadership','conflict','data-driven']
  created_at timestamptz default now()
);

-- Prep cases: PM casing bank
create table if not exists prep_cases (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  problem_type text not null
    check (problem_type in ('prioritization','metrics','product_design','estimation','strategy')),
  prompt text,
  my_response text,
  claude_feedback text,
  weak_areas text[] default '{}',
  practiced_at timestamptz,
  created_at timestamptz default now()
);

-- Indexes for common queries
create index if not exists applications_status_idx on applications(status);
create index if not exists applications_company_idx on applications(company);
create index if not exists resume_analyses_resume_id_idx on resume_analyses(resume_id);
create index if not exists prep_stories_themes_idx on prep_stories using gin(themes);
