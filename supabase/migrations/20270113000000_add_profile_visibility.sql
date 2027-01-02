-- Lets players choose who can open their profile. Everyone starts as private.
-- The existing policies already let players update only their own row.
alter table public.profiles
  add column visibility text not null default 'private'
  constraint profiles_visibility_check check (visibility in ('private', 'public'));

comment on column public.profiles.visibility is
  'Who can open /u/<username>: only the player (private) or anyone with the link (public)';
