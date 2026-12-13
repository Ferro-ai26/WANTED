-- Dedicated WANTED project. Keep the original leaderboard (if present) untouched.
-- Only the two RPCs below are exposed. Never trust an ID supplied by the player.
begin;
create schema if not exists wanted_private;
revoke all on schema wanted_private from public, anon, authenticated;

create table if not exists wanted_private.bests (
  player uuid not null references auth.users(id) on delete cascade,
  board text not null check (board in ('score','cleared')),
  nickname text not null,
  points bigint not null,
  levels integer not null,
  ticks bigint not null,
  takedowns integer not null,
  achieved_at timestamptz not null default clock_timestamp(),
  primary key (player, board)
);
create table if not exists wanted_private.runs (
  player uuid not null references auth.users(id) on delete cascade,
  run_id uuid not null,
  created_at timestamptz not null default clock_timestamp(),
  primary key (player, run_id)
);
create index if not exists wanted_run_time on wanted_private.runs(player, created_at desc);
alter table wanted_private.runs enable row level security;
alter table wanted_private.bests enable row level security;
revoke all on wanted_private.bests, wanted_private.runs from public, anon, authenticated;

-- Minimize what leaves the database. Return no user IDs, run IDs or contact details.
create or replace function public.wanted_rankings()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  with ranked as (
    select board, nickname, points, levels, ticks, takedowns,
      coalesce(player = (select auth.uid()), false) as mine,
      row_number() over (partition by board order by
        case board when 'score' then points else levels end desc,
        case board when 'score' then levels else points end desc,
        ticks asc, takedowns desc, achieved_at asc, player asc) as place
    from wanted_private.bests
  ), visible as (
    select board, place, mine,
      jsonb_build_object('rank',place,'name',nickname,'score',points,'cleared',levels,
        'frames',ticks,'kills',takedowns,'mine',mine) as entry
    from ranked where place<=20 or mine
  )
  select jsonb_build_object(
    'score',coalesce(jsonb_agg(entry order by place) filter (where board='score' and place<=20),'[]'::jsonb),
    'cleared',coalesce(jsonb_agg(entry order by place) filter (where board='cleared' and place<=20),'[]'::jsonb),
    'mine',coalesce(jsonb_object_agg(board,entry) filter (where mine),'{}'::jsonb))
  from visible;
$$;
revoke execute on function public.wanted_rankings() from public, anon, authenticated;
grant execute on function public.wanted_rankings() to anon, authenticated;

create or replace function public.wanted_submit(
  p_run uuid, p_name text, p_score bigint, p_cleared integer, p_frames bigint,
  p_kills integer, p_rules text
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  who uuid := auth.uid();
  nick text := upper(btrim(p_name));
  n numeric := p_cleared;
  line_min numeric;
  bonus_factor numeric;
  which text;
  improved boolean := false;
begin
  if who is null then return 'auth_required'; end if;
  if p_rules is distinct from 'neon-3.4' or p_run is null then return 'invalid'; end if;
  -- Serialize simultaneous submissions across tabs sharing this identity.
  perform pg_advisory_xact_lock(hashtextextended(who::text, 0));
  if exists (select 1 from wanted_private.runs where player=who and run_id=p_run) then
    return 'duplicate';
  end if;
  if (select count(*) from wanted_private.runs
        where player=who and created_at > clock_timestamp()-interval '60 seconds') >= 6 then
    return 'slow_down';
  end if;
  insert into wanted_private.runs(player,run_id) values(who,p_run);

  if nick is null or nick !~ '^[A-Z0-9 ._-]{1,10}$' or nick !~ '[A-Z0-9]'
     or translate(regexp_replace(nick,'[^A-Z0-9]','','g'),'013457','OIEAST')
        ~ '(FUCK|SHIT|CUNT|BITCH|ASSHOLE|NIGGER|FAGGOT)' then
    return 'invalid_name';
  end if;
  if p_score is null or p_cleared is null or p_frames is null or p_kills is null
     or p_score < 10 or p_score > 9007199254740991 or p_score%10 <> 0
     or p_frames < 1 or p_frames > 9007199254740991 or p_cleared < 0 or p_kills < 0 then
    return 'invalid';
  end if;
  -- Conservative game bounds. A line scores 10..50, each takedown 200..1000.
  -- Maximum boost is < 0.25 tile/tick. Minimum goals rise with section count.
  line_min := 48*least(n,5) + 150*least(greatest(n-5,0),5)
           + 240*least(greatest(n-10,0),10) + 400*greatest(n-20,0);
  bonus_factor := n*(n+1)/2;
  if p_frames < 4*line_min or p_kills > 1+p_frames/6 or p_kills > 300*(n+1)
     or p_score < 500*bonus_factor + 10*line_min + 200::numeric*p_kills
     or p_score > 2000*bonus_factor + 1000::numeric*p_kills
                     + 50*least(1+floor(p_frames/4.0)+4*n,1400*(n+1)) then
    return 'invalid';
  end if;
  foreach which in array array['score','cleared'] loop
    if which='cleared' and p_cleared=0 then continue; end if;
    insert into wanted_private.bests as old (player,board,nickname,points,levels,ticks,takedowns)
    values(who,which,nick,p_score,p_cleared,p_frames,p_kills)
    on conflict (player,board) do update
      set nickname=excluded.nickname, points=excluded.points, levels=excluded.levels,
          ticks=excluded.ticks, takedowns=excluded.takedowns, achieved_at=excluded.achieved_at
      where case when which='score'
        then (excluded.points, excluded.levels, -excluded.ticks, excluded.takedowns)
             > (old.points, old.levels, -old.ticks, old.takedowns)
        else (excluded.levels, excluded.points, -excluded.ticks, excluded.takedowns)
             > (old.levels, old.points, -old.ticks, old.takedowns) end;
    improved := improved or found;
  end loop;
  return case when improved then 'improved' else 'unchanged' end;
end;
$$;
revoke execute on function public.wanted_submit(uuid,text,bigint,integer,bigint,integer,text)
  from public, anon, authenticated;
grant execute on function public.wanted_submit(uuid,text,bigint,integer,bigint,integer,text)
  to authenticated;
notify pgrst, 'reload schema';
commit;
