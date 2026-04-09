create table mb_notes (
  id uuid primary key,
  user_id uuid references auth.users,
  quadrant int2 not null,
  body text not null default '',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table mb_notes enable row level security;
create policy "Users manage own notes" on mb_notes
  for all using (auth.uid() = user_id);
