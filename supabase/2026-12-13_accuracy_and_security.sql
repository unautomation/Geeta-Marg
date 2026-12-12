-- Geeta Marg: "Make our talks more accurate" + reaction predictions. Run once in Supabase SQL editor (geeta-marg project).
create table if not exists public.user_insights (
  user_id uuid primary key references auth.users(id) on delete cascade,
  consent_at timestamptz not null default now(),
  birth_enc text,                 -- encrypted JSON: name, dob, time, place, utc offset
  sun_sign text, moon_sign text, nakshatra text, nakshatra_pada int,
  mangal_dosha text,              -- internal only, never shown to the user
  birth_time_known boolean,
  psychic_number int, destiny_number int, name_number int,
  big5 jsonb, big5_code text, big5_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.user_insights enable row level security;
-- No policies: only the server (service role) reads or writes this table.

create table if not exists public.reaction_predictions (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  chat_id uuid,
  turn int not null,
  predicted jsonb not null,       -- {intent, engagement}
  actual jsonb,                   -- filled from the next message's Mind Prism reading
  intent_match boolean,
  engagement_match boolean,
  profile_snapshot jsonb,         -- big5 code, moon sign, psychic number at prediction time
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index if not exists reaction_predictions_lookup on public.reaction_predictions (user_id, chat_id, turn);
alter table public.reaction_predictions enable row level security;
