-- MT Service Store seller activity tracking
-- Run this file in Supabase SQL Editor. No message content is stored.

create table if not exists public.activity_events (
  id bigint generated always as identity primary key,
  message_id text unique,
  guild_id text not null,
  seller_id text not null,
  channel_id text not null,
  event_type text not null check (event_type in ('message', 'ticket_completed')),
  is_ticket boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists activity_events_seller_date_idx
  on public.activity_events (seller_id, created_at desc);
create index if not exists activity_events_ticket_channel_idx
  on public.activity_events (channel_id, is_ticket);

create table if not exists public.ticket_sessions (
  channel_id text primary key,
  guild_id text not null,
  channel_name text,
  opened_at timestamptz not null default now(),
  closed_at timestamptz,
  status text not null default 'open' check (status in ('open', 'closed'))
);

alter table public.activity_events enable row level security;
alter table public.ticket_sessions enable row level security;
-- No public policies are created. The service-role key is used only server-side.

create or replace function public.close_ticket_session(p_channel_id text, p_guild_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  winning_seller text;
begin
  select seller_id into winning_seller
  from public.activity_events
  where channel_id = p_channel_id and guild_id = p_guild_id
    and event_type = 'message' and is_ticket = true
  group by seller_id
  order by count(*) desc, max(created_at) desc
  limit 1;

  update public.ticket_sessions
  set status = 'closed', closed_at = coalesce(closed_at, now())
  where channel_id = p_channel_id and guild_id = p_guild_id and status = 'open';

  if winning_seller is not null then
    insert into public.activity_events
      (guild_id, seller_id, channel_id, event_type, is_ticket, created_at)
    values
      (p_guild_id, winning_seller, p_channel_id, 'ticket_completed', true, now());
  end if;
end;
$$;

create or replace function public.get_seller_activity_stats(p_seller_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  result jsonb;
  points bigint;
  seller_rank bigint;
begin
  select
    count(*) filter (where event_type = 'message' and is_ticket = false),
    count(*) filter (where event_type = 'message' and is_ticket = true),
    count(*) filter (where event_type = 'ticket_completed')
  into
    points,
    seller_rank,
    seller_rank
  from public.activity_events
  where seller_id = p_seller_id;

  -- Calculate totals and score independently for clarity.
  select
    count(*) filter (where event_type = 'message' and is_ticket = false),
    count(*) filter (where event_type = 'message' and is_ticket = true),
    count(*) filter (where event_type = 'ticket_completed')
  into points, seller_rank, points
  from public.activity_events where seller_id = p_seller_id;

  with totals as (
    select seller_id,
      count(*) filter (where event_type = 'message' and is_ticket = false) as server_messages,
      count(*) filter (where event_type = 'message' and is_ticket = true) as ticket_messages,
      count(*) filter (where event_type = 'ticket_completed') as completed_tickets
    from public.activity_events group by seller_id
  ), scores as (
    select *, server_messages + ticket_messages * 2 + completed_tickets * 10 as score from totals
  )
  select coalesce((
    select count(*) + 1 from scores
    where score > coalesce((select server_messages + ticket_messages * 2 + completed_tickets * 10 from scores where seller_id = p_seller_id), 0)
  ), 1) into seller_rank;

  select jsonb_build_object(
    'serverMessages', coalesce(count(*) filter (where event_type = 'message' and is_ticket = false), 0),
    'ticketMessages', coalesce(count(*) filter (where event_type = 'message' and is_ticket = true), 0),
    'completedTickets', coalesce(count(*) filter (where event_type = 'ticket_completed'), 0),
    'rank', seller_rank,
    'level', case
      when coalesce(sum(case when event_type = 'message' and is_ticket = false then 1 when event_type = 'message' and is_ticket = true then 2 when event_type = 'ticket_completed' then 10 else 0 end), 0) >= 500 then 'Diamond'
      when coalesce(sum(case when event_type = 'message' and is_ticket = false then 1 when event_type = 'message' and is_ticket = true then 2 when event_type = 'ticket_completed' then 10 else 0 end), 0) >= 200 then 'Gold'
      when coalesce(sum(case when event_type = 'message' and is_ticket = false then 1 when event_type = 'message' and is_ticket = true then 2 when event_type = 'ticket_completed' then 10 else 0 end), 0) >= 50 then 'Silver'
      else 'Bronze' end,
    'activityByDay', coalesce((
      select jsonb_agg(jsonb_build_object('label', day, 'messages', messages) order by day)
      from (
        select to_char(created_at::date, 'MM-DD') as day, count(*) as messages
        from public.activity_events
        where seller_id = p_seller_id and event_type = 'message'
          and created_at >= now() - interval '7 days'
        group by created_at::date order by created_at::date
      ) daily
    ), '[]'::jsonb)
  ) into result
  from public.activity_events where seller_id = p_seller_id;

  return coalesce(result, '{}'::jsonb);
end;
$$;

revoke all on function public.close_ticket_session(text, text) from public, anon, authenticated;
revoke all on function public.get_seller_activity_stats(text) from public, anon, authenticated;
grant execute on function public.close_ticket_session(text, text) to service_role;
grant execute on function public.get_seller_activity_stats(text) to service_role;
