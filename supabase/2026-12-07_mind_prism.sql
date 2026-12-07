-- Geeta Marg: Mind Prism, user memory and learning tables.
-- Run once in Supabase → geeta-marg project → SQL Editor → New query → paste → Run.
-- Safe to run: it only ADDS new tables. It does not change or delete existing data.

-- 1. Per-user memory: adapts the guide to each account. On by default; the user can switch it off, edit or delete it.
create table if not exists public.user_memory (
  user_id uuid primary key references auth.users(id) on delete cascade,
  enabled boolean not null default true,
  summary text not null default '',
  style text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.user_memory enable row level security;
drop policy if exists "memory_select_own" on public.user_memory;
drop policy if exists "memory_update_own" on public.user_memory;
drop policy if exists "memory_delete_own" on public.user_memory;
drop policy if exists "memory_insert_own" on public.user_memory;
create policy "memory_select_own" on public.user_memory for select using (auth.uid() = user_id);
create policy "memory_update_own" on public.user_memory for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "memory_delete_own" on public.user_memory for delete using (auth.uid() = user_id);
create policy "memory_insert_own" on public.user_memory for insert with check (auth.uid() = user_id);

-- 2. Mind Prism: one reading per user message (emotion, clarity, intent, engagement, chosen mode).
create table if not exists public.prism_readings (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  chat_id uuid references public.chats(id) on delete cascade,
  turn int not null,
  emotion text,
  intensity int,
  clarity text,
  intent text,
  engagement text,
  problem text,
  mode text not null,
  questions_asked int not null default 0,
  source text not null default 'model',
  created_at timestamptz not null default now()
);
alter table public.prism_readings enable row level security;
-- No user policies on purpose: only the server and the weekly review read or write this table.
create index if not exists prism_readings_chat_idx on public.prism_readings(chat_id, turn);
create index if not exists prism_readings_created_idx on public.prism_readings(created_at);

-- 3. Thumbs up / down on guide replies (the buttons come in the next build).
create table if not exists public.message_feedback (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  chat_id uuid references public.chats(id) on delete cascade,
  reply text not null,
  rating smallint not null check (rating in (-1, 1)),
  comment text,
  created_at timestamptz not null default now()
);
alter table public.message_feedback enable row level security;
drop policy if exists "feedback_insert_own" on public.message_feedback;
drop policy if exists "feedback_select_own" on public.message_feedback;
create policy "feedback_insert_own" on public.message_feedback for insert with check (auth.uid() = user_id);
create policy "feedback_select_own" on public.message_feedback for select using (auth.uid() = user_id);

-- 4. Learned rules: app-wide behaviour rules found by the weekly review.
--    Only rules with status 'active' reach the guide. Udit approves each one.
create table if not exists public.learned_rules (
  id bigint generated always as identity primary key,
  rule text not null,
  evidence text,
  status text not null default 'proposed' check (status in ('proposed', 'active', 'retired')),
  created_at timestamptz not null default now(),
  approved_at timestamptz
);
alter table public.learned_rules enable row level security;
-- No user policies on purpose: server and weekly review only.

-- 5. First three rules, learned from the 7 Dec test chat (approved by Udit, 7 Dec 2026).
insert into public.learned_rules (rule, evidence, status, approved_at)
select * from (values
  ('If the person answers in one to three words (for example "possibly", "first one", "asking her"), stop asking and give the next concrete step in full.',
   'Test chat 7 Dec: short replies were met with more questions; the user became irritated.', 'active', now()),
  ('If the person says "you ask too many questions", "why don''t you tell me", "give me one" or similar, acknowledge it in a few words, then give the complete answer with no question at the end.',
   'Test chat 7 Dec: the user asked three times for a direct answer.', 'active', now()),
  ('When the person picks an option, give the full how-to for that option (when, how, exact words, what to do if it goes badly) instead of asking how they will do it.',
   'Test chat 7 Dec: after choosing option 1 the guide kept asking how the user would do it.', 'active', now())
) as v(rule, evidence, status, approved_at)
where not exists (select 1 from public.learned_rules);
