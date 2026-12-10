-- Per-page views for Insights "Top pages". Applied to Supabase as the
-- migration "add_page_slug_to_page_views"; kept here so the schema is visible.
--
-- page_slug is null for the profile itself and the post's slug for a post.
-- Existing rows are all profile views, so they stay null.
alter table public.page_views add column if not exists page_slug text;

-- One view per visitor, per page, per day. This sits beside the old
-- per-profile index so code that is still deploying keeps working.
create unique index if not exists page_views_daily_visitor_page_unique_idx
  on public.page_views (
    user_id,
    via_custom_domain,
    visitor_key,
    ((viewed_at at time zone 'UTC')::date),
    (coalesce(page_slug, ''))
  );

-- Top pages groups a person's views by page within a date range.
create index if not exists idx_page_views_user_slug_viewed_at
  on public.page_views (user_id, page_slug, viewed_at);

-- Run once the new code is live, since it stops a visitor's post view from
-- counting on a day they also viewed the profile:
--   drop index if exists public.page_views_daily_visitor_unique_idx;
