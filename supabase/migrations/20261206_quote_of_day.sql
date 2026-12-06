-- Ilm yölida: daily quote moderation and winner workflow.
-- This migration also works with the initial Cloud schema where `status` is text.

alter table public.community_posts
  add column if not exists status text not null default 'published'
    check (status in ('published', 'approved', 'rejected', 'featured')),
  add column if not exists featured_at timestamptz,
  add column if not exists moderator_note text check (char_length(moderator_note) <= 500);

create table if not exists public.community_moderators (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists community_posts_daily_quote_idx
  on public.community_posts (created_at desc)
  where kind = 'quote' and visibility = 'public';

alter table public.community_moderators enable row level security;
create policy "moderators can read their role" on public.community_moderators
  for select using (auth.uid() = user_id);

create or replace function public.is_community_moderator()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.community_moderators where user_id = auth.uid());
$$;

create or replace function public.daily_quote_candidates(day_start timestamptz default date_trunc('day', now()))
returns table (post_id uuid, body text, author_id uuid, display_name text, like_count bigint)
language sql stable security definer set search_path = public as $$
  select p.id, p.body, p.author_id, pr.display_name, count(r.user_id) as like_count
  from public.community_posts p
  join public.profiles pr on pr.id = p.author_id
  left join public.post_reactions r on r.post_id = p.id and r.kind = 'like'
  where p.kind = 'quote' and p.visibility = 'public'
    and p.created_at >= day_start and p.created_at < day_start + interval '1 day'
  group by p.id, pr.display_name
  order by like_count desc, p.created_at asc;
$$;

grant execute on function public.daily_quote_candidates(timestamptz) to authenticated;

create policy "moderators update review status" on public.community_posts
  for update using (public.is_community_moderator())
  with check (public.is_community_moderator());
