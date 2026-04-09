create table thou_items (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users,
  body text not null,
  ts timestamptz default now()
);

alter table thou_items enable row level security;
create policy "Users manage own thoughts" on thou_items
  for all using (auth.uid() = user_id);
