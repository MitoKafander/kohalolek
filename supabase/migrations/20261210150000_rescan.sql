-- Ülevaatuse (intra PR #54, 07.12.2026) kaks leidu, mis kehtisid ka siin:
-- 1. Nime valimise 10 min aken loeti kontrolli ESIMESEST skaneeringust (arrival.at ei muutu korduval skaneerimisel).
--    Kes ootas loa küsimusega üle 10 min (õpetaja vastas hilja) või vajutas pärast pikka ootamist „Valisin vale nime“,
--    sai selles kontrollis alati „Skanni kood uuesti“, ka uuesti skaneerides. Nüüd loeb aken viimasest skaneeringust
--    (`arrival.last_at`); kohaloleku kellaaeg on endiselt esimene skaneering.
-- 2. 400 telefoni piir loendas ka juba skaneerinud telefone, nii et täis kontrollis said ka seotud telefonid
--    „Ühendus ei õnnestunud“. Nüüd kehtib piir ainult uuele telefonile ja vastus on `full`.

alter table kohalolek.arrival add column if not exists last_at timestamptz;

-- Õpilase skaneering (eelmine variant: …_retention.sql).
create or replace function public.koh_checkin(p_session text, p_token text, p_device text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s kohalolek.session;
  g kohalolek.grp;
  v_dev text;
  v_w bigint := floor(extract(epoch from clock_timestamp()) / 10);
  v_at timestamptz;
  v_slot text;
  v_retain int;
begin
  if p_device is null or p_device !~ '^[A-Za-z0-9-]{16,64}$' then
    return jsonb_build_object('status', 'error');
  end if;
  v_dev := kohalolek.h(p_device);
  select * into s from kohalolek.session where id = p_session;
  if s.id is null then return jsonb_build_object('status', 'unknown'); end if;
  if s.ended_at is not null then return jsonb_build_object('status', 'ended'); end if;
  if p_token is null or p_token not in (
    kohalolek.token(s.seed, s.round, v_w), kohalolek.token(s.seed, s.round, v_w - 1),
    kohalolek.token(s.seed, s.round, v_w - 2)) then
    return jsonb_build_object('status', 'expired');
  end if;
  -- piir kehtib ainult uuele telefonile: selles kontrollis juba skaneerinud telefon pääseb alati edasi
  if not exists (select 1 from kohalolek.arrival where session_id = s.id and round = s.round and device = v_dev)
     and (select count(*) from kohalolek.arrival where session_id = s.id and round = s.round) >= 400 then
    return jsonb_build_object('status', 'full');
  end if;
  select * into g from kohalolek.grp where id = s.group_id;
  select w.retain_days into v_retain from kohalolek.workspace w where w.id = g.workspace_id;

  insert into kohalolek.arrival (session_id, round, device) values (s.id, s.round, v_dev)
  on conflict (session_id, round, device) do update set last_at = clock_timestamp();
  select at into v_at from kohalolek.arrival where session_id = s.id and round = s.round and device = v_dev;

  select slot into v_slot from kohalolek.binding where group_id = g.id and device = v_dev;
  if v_slot is not null then
    insert into kohalolek.checkin (session_id, round, slot, device, at) values (s.id, s.round, v_slot, v_dev, v_at)
    on conflict (session_id, round, slot) do nothing;
    return jsonb_build_object('status', 'ok', 'slot', v_slot, 'at', kohalolek.ms(v_at), 'round', s.round,
                              'list_enc', g.list_enc, 'retain_days', v_retain);
  end if;
  return jsonb_build_object(
    'status', 'bind', 'list_enc', g.list_enc, 'round', s.round, 'retain_days', v_retain,
    'taken', (select coalesce(jsonb_agg(b.slot), '[]'::jsonb) from kohalolek.binding b where b.group_id = g.id));
end $$;

-- Sidumine (eelmine variant: …_autoclaim.sql): aken viimasest skaneeringust.
create or replace function public.koh_bind(p_session text, p_device text, p_slot text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s kohalolek.session;
  g kohalolek.grp;
  v_dev text := kohalolek.h(p_device);
  v_at timestamptz;
  v_mine text;
  v_owner text;
  v_auto boolean;
begin
  select * into s from kohalolek.session where id = p_session;
  if s.id is null then return jsonb_build_object('status', 'unknown'); end if;
  if s.ended_at is not null then return jsonb_build_object('status', 'ended'); end if;
  select at into v_at from kohalolek.arrival
  where session_id = s.id and round = s.round and device = v_dev
    and coalesce(last_at, at) > clock_timestamp() - interval '10 minutes';
  if v_at is null then return jsonb_build_object('status', 'expired'); end if;
  select * into g from kohalolek.grp where id = s.group_id;
  if not (p_slot = any (g.slots)) then return jsonb_build_object('status', 'error'); end if;

  select slot into v_mine from kohalolek.binding where group_id = g.id and device = v_dev;
  if v_mine is not null then
    insert into kohalolek.checkin (session_id, round, slot, device, at) values (s.id, s.round, v_mine, v_dev, v_at)
    on conflict (session_id, round, slot) do nothing;
    return jsonb_build_object('status', 'ok', 'slot', v_mine, 'at', kohalolek.ms(v_at), 'round', s.round);
  end if;

  select device into v_owner from kohalolek.binding where group_id = g.id and slot = p_slot;
  if v_owner is not null and not (p_slot = any (g.locked)) then
    select w.auto_claim into v_auto from kohalolek.workspace w where w.id = g.workspace_id;
    if coalesce(v_auto, false) and not exists (
      select 1 from kohalolek.checkin c where c.session_id = s.id and c.round = s.round and c.slot = p_slot) then
      delete from kohalolek.binding where group_id = g.id and slot = p_slot;
      v_owner := null;
    end if;
  end if;

  if v_owner is not null or p_slot = any (g.locked) then
    insert into kohalolek.claim (session_id, device, slot, at) values (s.id, v_dev, p_slot, v_at)
    on conflict (session_id, device) do update set slot = excluded.slot, at = excluded.at, denied = false;
    return jsonb_build_object('status', 'pending', 'slot', p_slot,
                              'why', case when v_owner is null then 'locked' else 'taken' end);
  end if;

  insert into kohalolek.binding (group_id, slot, device) values (g.id, p_slot, v_dev);
  insert into kohalolek.checkin (session_id, round, slot, device, at, fresh)
  values (s.id, s.round, p_slot, v_dev, v_at, true)
  on conflict (session_id, round, slot) do nothing;
  delete from kohalolek.claim where session_id = s.id and device = v_dev;
  return jsonb_build_object('status', 'ok', 'slot', p_slot, 'at', kohalolek.ms(v_at), 'round', s.round);
end $$;

-- Tunni seis (eelmine variant: …_autoclaim.sql): „valib nime“ sama akna järgi.
create or replace function public.koh_session_state(p_code text, p_auth text, p_session text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_ws uuid := kohalolek.ws(p_code, p_auth);
  s kohalolek.session;
begin
  if v_ws is null then return jsonb_build_object('ok', false, 'err', 'auth'); end if;
  s := kohalolek.own_session(v_ws, p_session);
  if s.id is null then return jsonb_build_object('ok', false, 'err', 'notfound'); end if;
  return jsonb_build_object(
    'ok', true,
    'now', kohalolek.ms(clock_timestamp()),
    'session', jsonb_build_object(
      'id', s.id, 'group_id', s.group_id, 'seed', s.seed, 'teacher', s.teacher,
      'start_at', kohalolek.ms(s.start_at), 'ontime_min', s.ontime_min, 'round', s.round, 'rounds', s.rounds,
      'ended_at', kohalolek.ms(s.ended_at), 'meta', s.meta),
    'checkins', coalesce((
      select jsonb_agg(jsonb_build_object('r', c.round, 's', c.slot, 'at', kohalolek.ms(c.at),
                                          'qr', c.device is not null, 'fresh', c.fresh)
                       order by c.at)
      from kohalolek.checkin c where c.session_id = s.id), '[]'::jsonb),
    'marks', coalesce((
      select jsonb_object_agg(m.slot, m.status) from kohalolek.mark m where m.session_id = s.id), '{}'::jsonb),
    'claims', coalesce((
      select jsonb_agg(jsonb_build_object('device', c.device, 'slot', c.slot, 'at', kohalolek.ms(c.at))
                       order by c.created_at)
      from kohalolek.claim c where c.session_id = s.id and not c.denied), '[]'::jsonb),
    'notes', coalesce((
      select jsonb_agg(jsonb_build_object('id', n.id, 'blob', n.blob) order by n.created_at)
      from kohalolek.note n where n.session_id = s.id), '[]'::jsonb),
    'bound', (select coalesce(jsonb_agg(b.slot), '[]'::jsonb) from kohalolek.binding b where b.group_id = s.group_id),
    'locked', (select to_jsonb(g.locked) from kohalolek.grp g where g.id = s.group_id),
    'auto_claim', (select w.auto_claim from kohalolek.workspace w where w.id = v_ws),
    'picking', (
      select count(*) from kohalolek.arrival a
      where a.session_id = s.id and a.round = s.round and coalesce(a.last_at, a.at) > clock_timestamp() - interval '10 minutes'
        and not exists (select 1 from kohalolek.binding b where b.group_id = s.group_id and b.device = a.device)
        and not exists (select 1 from kohalolek.claim c where c.session_id = s.id and c.device = a.device))
  );
end $$;

notify pgrst, 'reload schema';
