create table drop_items (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users,
  lat double precision not null,
  lng double precision not null,
  body text not null,
  ts timestamptz default now()
);

alter table drop_items enable row level security;
create policy "Users manage own drops" on drop_items
  for all using (auth.uid() = user_id);
