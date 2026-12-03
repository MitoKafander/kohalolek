-- Parooli vahetamine sisselogitud seadmes. Paroolist tuletatakse nii serveri võti (auth) kui ka nimede krüptovõti,
-- seega peab brauser kogu õpetaja võtmega krüpteeritud sisu (nimekirjad, märkmed, tüüpide laused) uue võtmega ümber
-- krüpteerima. Server vahetab kõik korraga või mitte midagi. Vana parooli ei küsita: õigus tuleb kehtivast auth'ist.
-- Rühma võti (kg), millega õpilase telefon nimekirja loeb, ei muutu: QR-koodid, sidumised ja lukud jäävad kehtima.

create or replace function public.koh_ws_blobs(p_code text, p_auth text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_ws uuid := kohalolek.ws(p_code, p_auth);
begin
  if v_ws is null then return jsonb_build_object('ok', false, 'err', 'auth'); end if;
  return jsonb_build_object(
    'ok', true,
    'settings_enc', (select w.settings_enc from kohalolek.workspace w where w.id = v_ws),
    'groups', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'label', g.label, 'blob', g.roster_enc))
                        from kohalolek.grp g where g.workspace_id = v_ws), '[]'::jsonb),
    'notes', coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'blob', n.blob))
                       from kohalolek.note n join kohalolek.session s on s.id = n.session_id
                       join kohalolek.grp g on g.id = s.group_id where g.workspace_id = v_ws), '[]'::jsonb)
  );
end $$;

-- p_groups: {rühma id: {"old": senine krüptotekst, "new": uus}}, p_notes: {märkme id: uus krüptotekst}.
-- Kui teine seade on vahepeal midagi muutnud (rühm, märge, tüübid), vastab „stale“ ja midagi ei muudeta.
create or replace function public.koh_ws_rekey(
  p_code text, p_auth text, p_new_auth text, p_settings_old text, p_settings text, p_groups jsonb, p_notes jsonb
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_ws uuid := kohalolek.ws(p_code, p_auth);
  w kohalolek.workspace;
begin
  if v_ws is null then return jsonb_build_object('ok', false, 'err', 'auth'); end if;
  if p_new_auth is null or p_new_auth !~ '^[0-9a-f]{64}$' then return jsonb_build_object('ok', false, 'err', 'newauth'); end if;
  select * into w from kohalolek.workspace where id = v_ws for update;
  if w.auth_hash <> kohalolek.h(p_auth) then return jsonb_build_object('ok', false, 'err', 'auth'); end if;  -- teine seade jõudis ette
  perform 1 from kohalolek.grp where workspace_id = v_ws for update;
  if w.settings_enc is distinct from p_settings_old
     or exists (select 1 from kohalolek.grp g where g.workspace_id = v_ws
                and (p_groups -> g.id::text ->> 'old' is distinct from g.roster_enc or p_groups -> g.id::text ->> 'new' is null))
     or exists (select 1 from kohalolek.note n join kohalolek.session s on s.id = n.session_id
                join kohalolek.grp g on g.id = s.group_id
                where g.workspace_id = v_ws and p_notes ->> n.id::text is null) then
    return jsonb_build_object('ok', false, 'err', 'stale');
  end if;
  update kohalolek.grp g set roster_enc = p_groups -> g.id::text ->> 'new' where g.workspace_id = v_ws;
  update kohalolek.note n set blob = p_notes ->> n.id::text
  from kohalolek.session s join kohalolek.grp g on g.id = s.group_id
  where s.id = n.session_id and g.workspace_id = v_ws;
  update kohalolek.workspace set auth_hash = kohalolek.h(p_new_auth), settings_enc = p_settings where id = v_ws;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.koh_ws_blobs(text, text) from public;
revoke all on function public.koh_ws_rekey(text, text, text, text, text, jsonb, jsonb) from public;
grant execute on function public.koh_ws_blobs(text, text),
  public.koh_ws_rekey(text, text, text, text, text, jsonb, jsonb) to anon;
