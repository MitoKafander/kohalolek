// SQL-loogika test otse andmebaasi vastu (ilma brauserita).
import { startShim } from './shim.mjs';
import crypto from 'node:crypto';
const P = decodeURIComponent(new URL('..', import.meta.url).pathname).replace(/\/$/, '');
const { db, server, base } = await startShim({ siteDir: P + '/site', migration: P + '/supabase/migrations/20261126000000_init.sql', port: 8792 });
const rpc = async (fn, args) => { const r = await fetch(`${base}/rest/v1/rpc/${fn}`, { method: 'POST', body: JSON.stringify(args) }); const j = await r.json(); if (!r.ok) throw new Error(fn + ' ' + JSON.stringify(j)); return j; };
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL:', m); } };
const AUTH = 'a'.repeat(64), C = { p_code: 'test', p_auth: AUTH };

await db.query(`insert into kohalolek.invite(code_hash, uses_left) values ($1, 1)`, [sha('kutse1')]);
ok((await rpc('koh_ws_create', { p_code: 'test', p_auth: AUTH, p_invite: 'vale' })).err === 'invite', 'bad invite rejected');
ok((await rpc('koh_ws_create', { p_code: 'Te', p_auth: AUTH, p_invite: 'kutse1' })).err === 'code', 'short code rejected');
ok((await rpc('koh_ws_create', { p_code: 'test', p_auth: AUTH, p_invite: 'kutse1' })).ok === true, 'workspace created');
ok((await rpc('koh_ws_create', { p_code: 'teine', p_auth: AUTH, p_invite: 'kutse1' })).err === 'invite', 'invite single use');
ok((await rpc('koh_ws_login', { p_code: 'test', p_auth: 'b'.repeat(64) })).ok === false, 'wrong auth rejected');
ok((await rpc('koh_ws_login', C)).groups.length === 0, 'login ok, no groups');

const gs = await rpc('koh_group_save', { ...C, p_id: null, p_label: 'G1', p_roster_enc: 'r', p_list_enc: 'l', p_slots: ['aaaa', 'bbbb', 'cccc'] });
ok(gs.ok && gs.id, 'group saved');
ok((await rpc('koh_group_save', { p_code: 'test', p_auth: 'b'.repeat(64), p_id: gs.id, p_label: 'X', p_roster_enc: 'r', p_list_enc: 'l', p_slots: [] })).err === 'auth', 'group save needs auth');
const ss = await rpc('koh_session_start', { ...C, p_group: gs.id, p_start_at: new Date().toISOString(), p_ontime: 5, p_teacher: 'T' });
ok(ss.ok, 'session started');
let st = await rpc('koh_session_state', { ...C, p_session: ss.id });
const seed = st.session.seed;
const tok = (round, dw = 0) => sha(`${seed}:${round}:${Math.floor(st.now / 10000) + dw}`).slice(0, 8);
const D1 = 'device-0000-0000-0001', D2 = 'device-0000-0000-0002', D3 = 'device-0000-0000-0003';

ok((await rpc('koh_checkin', { p_session: ss.id, p_token: 'deadbeef', p_device: D1 })).status === 'expired', 'bad token → expired');
ok((await rpc('koh_checkin', { p_session: ss.id, p_token: tok(1, -5), p_device: D1 })).status === 'expired', 'old token → expired');
ok((await rpc('koh_checkin', { p_session: 'nope', p_token: tok(1), p_device: D1 })).status === 'unknown', 'unknown session');
ok((await rpc('koh_checkin', { p_session: ss.id, p_token: tok(1), p_device: 'x' })).status === 'error', 'bad device id');
ok((await rpc('koh_bind', { p_session: ss.id, p_device: D1, p_slot: 'aaaa' })).status === 'expired', 'bind without scan rejected');
let r = await rpc('koh_checkin', { p_session: ss.id, p_token: tok(1), p_device: D1 });
ok(r.status === 'bind' && r.list_enc === 'l' && r.taken.length === 0 && r.retain_days === 7, 'first scan → bind (with retention period)');
ok((await rpc('koh_bind', { p_session: ss.id, p_device: D1, p_slot: 'zzzz' })).status === 'error', 'bind to unknown slot rejected');
r = await rpc('koh_bind', { p_session: ss.id, p_device: D1, p_slot: 'aaaa' });
ok(r.status === 'ok' && r.slot === 'aaaa', 'bind ok');
r = await rpc('koh_checkin', { p_session: ss.id, p_token: tok(1, -1), p_device: D1 });
ok(r.status === 'ok' && r.slot === 'aaaa', 'second scan (previous window) → ok');
// second device tries the same name → pending claim
r = await rpc('koh_checkin', { p_session: ss.id, p_token: tok(1), p_device: D2 });
ok(r.status === 'bind' && r.taken.includes('aaaa'), 'second device sees taken slot');
ok((await rpc('koh_bind', { p_session: ss.id, p_device: D2, p_slot: 'aaaa' })).status === 'pending', 'taken slot → pending');
ok((await rpc('koh_status', { p_session: ss.id, p_device: D2 })).status === 'pending', 'status pending');
st = await rpc('koh_session_state', { ...C, p_session: ss.id });
ok(st.claims.length === 1 && st.checkins.length === 1 && st.checkins[0].fresh === true && st.picking === 0, 'state shows claim + 1 fresh checkin');
await rpc('koh_claim_resolve', { ...C, p_session: ss.id, p_device: st.claims[0].device, p_approve: false });
ok((await rpc('koh_status', { p_session: ss.id, p_device: D2 })).status === 'denied', 'claim denied');
// D2 picks another name instead
ok((await rpc('koh_bind', { p_session: ss.id, p_device: D2, p_slot: 'bbbb' })).status === 'ok', 'D2 binds bbbb');
// D3 = new phone for aaaa, approved
await rpc('koh_checkin', { p_session: ss.id, p_token: tok(1), p_device: D3 });
ok((await rpc('koh_bind', { p_session: ss.id, p_device: D3, p_slot: 'aaaa' })).status === 'pending', 'D3 claims aaaa');
st = await rpc('koh_session_state', { ...C, p_session: ss.id });
await rpc('koh_claim_resolve', { ...C, p_session: ss.id, p_device: st.claims[0].device, p_approve: true });
ok((await rpc('koh_status', { p_session: ss.id, p_device: D3 })).status === 'ok', 'D3 approved → ok');
ok((await rpc('koh_checkin', { p_session: ss.id, p_token: tok(1), p_device: D1 })).status === 'bind', 'old phone D1 is unbound now');
// nime lukustamine: cccc on vaba, aga lukus → sidumine jääb õpetaja loa ootele
ok((await rpc('koh_lock', { p_code: 'test', p_auth: 'b'.repeat(64), p_group: gs.id, p_slot: 'cccc', p_on: true })).err === 'auth', 'lock needs auth');
ok((await rpc('koh_lock', { ...C, p_group: gs.id, p_slot: 'zzzz', p_on: true })).err === 'notfound', 'lock of unknown slot rejected');
ok((await rpc('koh_lock', { ...C, p_group: gs.id, p_slot: 'cccc', p_on: true })).ok === true, 'slot locked');
st = await rpc('koh_session_state', { ...C, p_session: ss.id });
ok(st.locked.join() === 'cccc' && (await rpc('koh_ws_login', C)).groups[0].locked.join() === 'cccc', 'lock shown in state and login');
r = await rpc('koh_checkin', { p_session: ss.id, p_token: tok(1), p_device: D1 });
ok(r.status === 'bind' && !r.taken.includes('cccc'), 'locked free slot is not listed as taken');
r = await rpc('koh_bind', { p_session: ss.id, p_device: D1, p_slot: 'cccc' });
ok(r.status === 'pending' && r.why === 'locked', 'locked free slot → pending, why locked');
ok((await rpc('koh_bind', { p_session: ss.id, p_device: D1, p_slot: 'aaaa' })).why === 'taken', 'taken slot → pending, why taken');
await rpc('koh_bind', { p_session: ss.id, p_device: D1, p_slot: 'cccc' });
st = await rpc('koh_session_state', { ...C, p_session: ss.id });
ok(st.claims.length === 1 && st.claims[0].slot === 'cccc' && st.bound.length === 2 && !st.checkins.some(c => c.s === 'cccc'), 'locked slot: claim only, no binding, no check-in');
// lukk maha → sama telefon saab siduda; ootel soov kustub
await rpc('koh_lock', { ...C, p_group: gs.id, p_slot: 'cccc', p_on: false });
ok((await rpc('koh_bind', { p_session: ss.id, p_device: D1, p_slot: 'cccc' })).status === 'ok', 'unlocked → binds');
st = await rpc('koh_session_state', { ...C, p_session: ss.id });
ok(st.locked.length === 0 && st.claims.length === 0 && st.bound.length === 3, 'binding a free name clears the device\'s earlier claim');
// juba seotud telefoni lukk ei sega; pärast sidumise eemaldamist on vaja õpetaja luba
await rpc('koh_lock', { ...C, p_group: gs.id, p_slot: 'cccc', p_on: true });
ok((await rpc('koh_checkin', { p_session: ss.id, p_token: tok(1), p_device: D1 })).status === 'ok', 'bound phone of a locked name still checks in');
await rpc('koh_unbind', { ...C, p_group: gs.id, p_slot: 'cccc' });
ok((await rpc('koh_bind', { p_session: ss.id, p_device: D1, p_slot: 'cccc' })).status === 'pending', 'locked + unbound → pending again');
st = await rpc('koh_session_state', { ...C, p_session: ss.id });
await rpc('koh_claim_resolve', { ...C, p_session: ss.id, p_device: st.claims[0].device, p_approve: true });
st = await rpc('koh_session_state', { ...C, p_session: ss.id });
ok((await rpc('koh_status', { p_session: ss.id, p_device: D1 })).status === 'ok' && st.bound.includes('cccc') && st.locked.join() === 'cccc', 'teacher approves → bound, lock stays');
await rpc('koh_unbind', { ...C, p_group: gs.id, p_slot: 'cccc' });
await rpc('koh_lock', { ...C, p_group: gs.id, p_slot: 'cccc', p_on: false });
// marks
await rpc('koh_mark', { ...C, p_session: ss.id, p_slot: 'cccc', p_status: 'H' });
ok((await rpc('koh_mark', { ...C, p_session: ss.id, p_slot: 'cccc', p_status: 'Q' })).err === 'status', 'bad mark rejected');
st = await rpc('koh_session_state', { ...C, p_session: ss.id });
ok(st.marks.cccc === 'H' && st.bound.length === 2, 'mark stored, 2 bound');
await rpc('koh_mark', { ...C, p_session: ss.id, p_slot: 'cccc', p_status: null });
// round 2
ok((await rpc('koh_session_round', { ...C, p_session: ss.id })).round === 2, 'round 2');
ok((await rpc('koh_checkin', { p_session: ss.id, p_token: tok(1), p_device: D2 })).status === 'expired', 'round 1 token invalid in round 2');
r = await rpc('koh_checkin', { p_session: ss.id, p_token: tok(2), p_device: D2 });
ok(r.status === 'ok' && r.round === 2, 'round 2 checkin');
st = await rpc('koh_session_state', { ...C, p_session: ss.id });
ok(st.session.round === 2 && st.session.rounds.length === 2 && st.checkins.filter(c => c.r === 2).length === 1 && Object.keys(st.marks).length === 0, 'state after round 2');
// unbind, update, end
await rpc('koh_unbind', { ...C, p_group: gs.id, p_slot: 'bbbb' });
ok((await rpc('koh_checkin', { p_session: ss.id, p_token: tok(2), p_device: D2 })).status === 'bind', 'unbound device must bind again');
await rpc('koh_session_update', { ...C, p_session: ss.id, p_start_at: null, p_ontime: 99 });
ok((await rpc('koh_session_state', { ...C, p_session: ss.id })).session.ontime_min === 60, 'ontime clamped');
// other workspace cannot read
await db.query(`insert into kohalolek.invite(code_hash, uses_left) values ($1, 1)`, [sha('kutse2')]);
await rpc('koh_ws_create', { p_code: 'muu', p_auth: 'c'.repeat(64), p_invite: 'kutse2' });
const O = { p_code: 'muu', p_auth: 'c'.repeat(64) };
ok((await rpc('koh_session_state', { ...O, p_session: ss.id })).err === 'notfound', 'other workspace cannot read session');
ok((await rpc('koh_mark', { ...O, p_session: ss.id, p_slot: 'aaaa', p_status: 'P' })).err === 'notfound', 'other workspace cannot mark');
ok((await rpc('koh_sessions', { ...O, p_group: gs.id })).sessions.length === 0, 'other workspace sees no sessions');
await rpc('koh_group_save', { ...O, p_id: gs.id, p_label: 'hack', p_roster_enc: 'x', p_list_enc: 'x', p_slots: [] });
ok((await rpc('koh_ws_login', C)).groups[0].label === 'G1', 'other workspace cannot overwrite group');
await rpc('koh_session_end', { ...C, p_session: ss.id, p_end: true });
ok((await rpc('koh_checkin', { p_session: ss.id, p_token: tok(2), p_device: D3 })).status === 'ended', 'ended session rejects');
ok((await rpc('koh_sessions', { ...C, p_group: gs.id })).sessions.length === 1, 'history lists session');
// tunni lisaandmed
ok((await rpc('koh_session_meta', { ...C, p_session: ss.id, p_meta: { nr: 3, n: 4, type: 'Tund', cap: ['A'] } })).ok === true, 'meta saved');
ok((await rpc('koh_session_state', { ...C, p_session: ss.id })).session.meta.n === 4, 'meta returned in state');
ok((await rpc('koh_session_meta', { ...O, p_session: ss.id, p_meta: { n: 9 } })).err === 'notfound', 'other workspace cannot set meta');
ok((await rpc('koh_session_meta', { ...C, p_session: ss.id, p_meta: { x: 'y'.repeat(3000) } })).err === 'size', 'oversized meta rejected');
// märkmed ja seaded
const n1 = await rpc('koh_note_add', { ...C, p_session: ss.id, p_blob: 'krüpteeritud-1' });
const n2 = await rpc('koh_note_add', { ...C, p_session: ss.id, p_blob: 'krüpteeritud-2' });
ok(n1.ok && n2.ok && n1.id !== n2.id, 'notes added');
ok((await rpc('koh_note_add', { ...O, p_session: ss.id, p_blob: 'x' })).err === 'notfound', 'other workspace cannot add notes');
ok((await rpc('koh_note_add', { ...C, p_session: ss.id, p_blob: 'y'.repeat(4000) })).err === 'size', 'oversized note rejected');
ok((await rpc('koh_session_state', { ...C, p_session: ss.id })).notes.map(n => n.blob).join() === 'krüpteeritud-1,krüpteeritud-2', 'notes returned in order');
await rpc('koh_note_del', { ...O, p_session: ss.id, p_id: n1.id });
ok((await rpc('koh_session_state', { ...C, p_session: ss.id })).notes.length === 2, 'other workspace cannot delete notes');
await rpc('koh_note_del', { ...C, p_session: ss.id, p_id: n1.id });
ok((await rpc('koh_session_state', { ...C, p_session: ss.id })).notes.length === 1, 'note deleted');
ok((await rpc('koh_ws_settings', { ...C, p_settings: 'seaded-krüpteeritult' })).ok && (await rpc('koh_ws_login', C)).settings_enc === 'seaded-krüpteeritult' && (await rpc('koh_ws_login', O)).settings_enc === null, 'workspace settings saved per workspace');
// säilitustähtaeg
ok((await rpc('koh_ws_login', C)).retain_days === 7, 'default retention 7 days');
ok((await rpc('koh_ws_retention', { ...C, p_days: 0 })).err === 'range' && (await rpc('koh_ws_retention', { ...O, p_days: 30 })).retain_days === 30, 'other workspace set to 30, out of range rejected');
ok((await rpc('koh_ws_retention', { p_code: 'test', p_auth: 'b'.repeat(64), p_days: 1 })).err === 'auth', 'retention needs auth');
const gO = await rpc('koh_group_save', { ...O, p_id: null, p_label: 'Muu', p_roster_enc: 'r', p_list_enc: 'l', p_slots: ['aaaa'] });
const daysAgo = n => new Date(Date.now() - n * 864e5).toISOString();
const sOld = await rpc('koh_session_start', { ...C, p_group: gs.id, p_start_at: daysAgo(10), p_ontime: 5, p_teacher: 'T' });
await rpc('koh_note_add', { ...C, p_session: sOld.id, p_blob: 'vana märge' });
const sNew = await rpc('koh_session_start', { ...C, p_group: gs.id, p_start_at: daysAgo(3), p_ontime: 5, p_teacher: 'T' });
const sOther = await rpc('koh_session_start', { ...O, p_group: gO.id, p_start_at: daysAgo(10), p_ontime: 5, p_teacher: 'T' });
await rpc('koh_session_end', { ...O, p_session: sOther.id, p_end: true });
await db.query(`update kohalolek.session set ended_at = start_at + interval '90 minutes' where id = any($1)`, [[sOld.id, sOther.id, ss.id]]);
const before = (await db.query(`select count(*)::int as n from kohalolek.note`)).rows[0].n;
const cl = await rpc('koh_cleanup', {});
ok(cl.ok && cl.deleted_sessions === 1, 'cleanup deletes only sessions past their workspace retention: ' + JSON.stringify(cl));
ok((await rpc('koh_session_state', { ...C, p_session: sOld.id })).err === 'notfound' && (await rpc('koh_session_state', { ...C, p_session: sNew.id })).ok && (await rpc('koh_session_state', { ...O, p_session: sOther.id })).ok, '10-day session gone at 7 days, kept at 30 days; 3-day session kept');
ok((await db.query(`select count(*)::int as n from kohalolek.note`)).rows[0].n === before - 1, 'notes of the deleted session are gone too');
ok((await rpc('koh_ws_login', C)).groups.length === 1, 'groups and rosters stay');
// slot removal drops binding
await rpc('koh_group_save', { ...C, p_id: gs.id, p_label: 'G1', p_roster_enc: 'r', p_list_enc: 'l', p_slots: ['bbbb', 'cccc'] });
ok((await rpc('koh_ws_login', C)).groups[0].bound.length === 0, 'removed slot → binding gone');
// lukud: teine tööruum ei saa muuta; nimekirjast eemaldatud koha lukk kaob järgmisel muutmisel
ok((await rpc('koh_lock', { ...O, p_group: gs.id, p_slot: 'bbbb', p_on: true })).err === 'notfound', 'other workspace cannot lock');
await rpc('koh_lock', { ...C, p_group: gs.id, p_slot: 'bbbb', p_on: true });
await rpc('koh_group_save', { ...C, p_id: gs.id, p_label: 'G1', p_roster_enc: 'r', p_list_enc: 'l', p_slots: ['cccc'] });
await rpc('koh_lock', { ...C, p_group: gs.id, p_slot: 'cccc', p_on: true });
ok((await rpc('koh_ws_login', C)).groups[0].locked.join() === 'cccc', 'lock of a removed slot is pruned');
// ülevaatuse leiud: nime valimise aken loeb viimasest skaneeringust; 400 telefoni piir ainult uuele telefonile
{
  const gB = await rpc('koh_group_save', { ...C, p_id: null, p_label: 'Aken', p_roster_enc: 'r', p_list_enc: 'l', p_slots: ['kkkk', 'llll'] });
  const sB = await rpc('koh_session_start', { ...C, p_group: gB.id, p_start_at: new Date().toISOString(), p_ontime: 5, p_teacher: 'T' });
  const scan = async dev => { const s = await rpc('koh_session_state', { ...C, p_session: sB.id }); return rpc('koh_checkin', { p_session: sB.id, p_token: sha(`${s.session.seed}:${s.session.round}:${Math.floor(s.now / 10000)}`).slice(0, 8), p_device: dev }); };
  const F = n => 'device-0000-0000-00b' + n;
  await scan(F(1)); await rpc('koh_bind', { p_session: sB.id, p_device: F(1), p_slot: 'kkkk' });
  await scan(F(2));
  ok((await rpc('koh_bind', { p_session: sB.id, p_device: F(2), p_slot: 'kkkk' })).status === 'pending', 'F2 waits for the teacher on a taken name');
  await db.query(`update kohalolek.arrival set at = at - interval '12 minutes' where session_id = $1 and device = encode(sha256(convert_to($2, 'utf8')), 'hex')`, [sB.id, F(2)]);
  const first = (await db.query(`select at from kohalolek.arrival where session_id = $1 and device = encode(sha256(convert_to($2, 'utf8')), 'hex')`, [sB.id, F(2)])).rows[0].at;
  ok((await rpc('koh_bind', { p_session: sB.id, p_device: F(2), p_slot: 'llll' })).status === 'expired', '12 min after the only scan → expired');
  ok((await rpc('koh_session_state', { ...C, p_session: sB.id })).picking === 0, '„valib nime“ does not count a scan older than 10 min');
  ok((await scan(F(2))).status === 'bind', 'rescan after a long wait → name list again');
  const r = await rpc('koh_bind', { p_session: sB.id, p_device: F(2), p_slot: 'llll' });
  ok(r.status === 'ok' && r.at === new Date(first).getTime(), 'after the rescan the name can be chosen; time = first scan (lateness)');
  await db.query(`insert into kohalolek.arrival (session_id, round, device) select $1, 1, 'fake' || g from generate_series(1, 400) g`, [sB.id]);
  ok((await scan(F(1))).status === 'ok', 'full round: a phone that already scanned still checks in');
  ok((await scan(F(3))).status === 'full', 'full round: a new phone gets its own status');
  await rpc('koh_group_delete', { ...C, p_id: gB.id });
}
// uue telefoni automaatne luba (tööruumi seade); oma rühm ja tund, mis lõpus kustutatakse
{
  const gA = await rpc('koh_group_save', { ...C, p_id: null, p_label: 'Auto', p_roster_enc: 'r', p_list_enc: 'l', p_slots: ['xxxx', 'yyyy', 'zzzz'] });
  const sA = await rpc('koh_session_start', { ...C, p_group: gA.id, p_start_at: new Date().toISOString(), p_ontime: 5, p_teacher: 'T' });
  const state = () => rpc('koh_session_state', { ...C, p_session: sA.id });
  let stA = await state();
  const scan = async dev => { stA = await state(); return rpc('koh_checkin', { p_session: sA.id, p_token: sha(`${stA.session.seed}:${stA.session.round}:${Math.floor(stA.now / 10000)}`).slice(0, 8), p_device: dev }); };
  const bind = (dev, slot) => rpc('koh_bind', { p_session: sA.id, p_device: dev, p_slot: slot });
  const deny = async () => { const s = await state(); for (const c of s.claims) await rpc('koh_claim_resolve', { ...C, p_session: sA.id, p_device: c.device, p_approve: false }); };
  const E = n => 'device-0000-0000-00a' + n;
  ok(stA.auto_claim === false && (await rpc('koh_ws_login', C)).auto_claim === false, 'auto approval is off by default');
  ok((await rpc('koh_ws_autoclaim', { ...C, p_auth: 'b'.repeat(64), p_on: true })).err === 'auth', 'auto approval setting needs auth');
  await scan(E(1)); await bind(E(1), 'xxxx'); await scan(E(2)); await bind(E(2), 'yyyy');
  await rpc('koh_session_round', { ...C, p_session: sA.id });                 // kontroll 2: keegi pole veel skaneerinud
  const on = await rpc('koh_ws_autoclaim', { ...C, p_on: true });
  ok(on.ok && on.auto_claim === true && (await rpc('koh_ws_login', C)).auto_claim === true && (await state()).auto_claim === true && (await rpc('koh_ws_login', O)).auto_claim === false, 'auto approval on for this workspace only');
  ok((await scan(E(3))).taken.includes('xxxx'), 'new phone still sees the bound name as taken');
  let r = await bind(E(3), 'xxxx');
  stA = await state();
  ok(r.status === 'ok' && r.slot === 'xxxx' && stA.claims.length === 0 && stA.checkins.some(c => c.r === 2 && c.s === 'xxxx' && c.fresh), 'auto approval: bound name moves to the new phone at once, checked in as a new binding');
  ok((await scan(E(1))).status === 'bind', 'the old phone is unbound');
  r = await bind(E(1), 'xxxx');
  ok(r.status === 'pending' && r.why === 'taken', 'name already present in this check → still asks the teacher');
  await deny();
  await rpc('koh_lock', { ...C, p_group: gA.id, p_slot: 'yyyy', p_on: true });
  await scan(E(4));
  ok((await bind(E(4), 'yyyy')).status === 'pending', 'locked name → still asks the teacher, also when it is bound');
  await deny();
  await rpc('koh_lock', { ...C, p_group: gA.id, p_slot: 'yyyy', p_on: false });
  await scan(E(5));
  ok((await bind(E(5), 'yyyy')).status === 'ok' && (await scan(E(2))).status === 'bind', 'unlocked → auto approval works, old phone unbound');
  await rpc('koh_ws_autoclaim', { ...C, p_on: false });
  await rpc('koh_session_round', { ...C, p_session: sA.id });                 // kontroll 3: yyyy pole veel kohal
  await scan(E(2));
  ok((await bind(E(2), 'yyyy')).status === 'pending' && (await rpc('koh_ws_login', C)).auto_claim === false, 'auto approval off → taken name waits for the teacher again');
  await rpc('koh_group_delete', { ...C, p_id: gA.id });
}
// parooli vahetamine: kõik või mitte midagi
{
  const A2 = 'c'.repeat(64), N = { ...C, p_auth: A2 };
  const one = async q => (await db.query(q)).rows[0];
  ok((await rpc('koh_ws_blobs', { ...C, p_auth: 'b'.repeat(64) })).err === 'auth', 'blobs need auth');
  const sR = await rpc('koh_session_start', { ...C, p_group: gs.id, p_start_at: new Date().toISOString(), p_ontime: 5, p_teacher: null });
  const n1 = await rpc('koh_note_add', { ...C, p_session: sR.id, p_blob: 'vana1' });
  await rpc('koh_ws_settings', { ...C, p_settings: 'tüübid-vana' });
  const foreign = JSON.stringify((await db.query(`select n.id, n.blob from kohalolek.note n join kohalolek.session s on s.id = n.session_id join kohalolek.grp g on g.id = s.group_id join kohalolek.workspace w on w.id = g.workspace_id where w.code <> 'test' order by 1`)).rows);
  const b = await rpc('koh_ws_blobs', C);
  ok(b.ok && b.groups.length === 1 && b.settings_enc === 'tüübid-vana' && b.notes.some(n => n.id === n1.id && n.blob === 'vana1'), 'blobs returns everything encrypted with the teacher key');
  const groups = Object.fromEntries(b.groups.map(g => [g.id, { old: g.blob, new: 'uus-' + g.blob }])), notes = Object.fromEntries(b.notes.map(n => [n.id, 'uus-' + n.blob]));
  const args = { ...C, p_new_auth: A2, p_settings_old: b.settings_enc, p_settings: 'tüübid-uus', p_groups: groups, p_notes: notes };
  ok((await rpc('koh_ws_rekey', { ...args, p_auth: 'b'.repeat(64) })).err === 'auth', 'rekey needs the current auth');
  ok((await rpc('koh_ws_rekey', { ...args, p_new_auth: 'lühike' })).err === 'newauth', 'bad new auth rejected');
  ok((await rpc('koh_ws_rekey', { ...args, p_settings_old: 'muu' })).err === 'stale', 'settings changed meanwhile → stale');
  ok((await rpc('koh_ws_rekey', { ...args, p_groups: {} })).err === 'stale', 'missing group → stale');
  ok((await rpc('koh_ws_rekey', { ...args, p_groups: { [gs.id]: { old: 'muu', new: 'x' } } })).err === 'stale', 'roster changed meanwhile → stale');
  ok((await rpc('koh_ws_rekey', { ...args, p_notes: {} })).err === 'stale', 'missing note → stale');
  ok((await rpc('koh_ws_login', C)).groups[0].roster_enc === b.groups[0].blob && (await rpc('koh_ws_login', N)).err === 'auth', 'failed attempts changed nothing');
  ok((await rpc('koh_ws_rekey', args)).ok, 'rekey ok');
  const l = await rpc('koh_ws_login', N);
  ok((await rpc('koh_ws_login', C)).err === 'auth' && l.ok && l.settings_enc === 'tüübid-uus' && l.groups[0].roster_enc === 'uus-' + b.groups[0].blob && l.groups[0].locked.join() === 'cccc', 'only the new auth works, content replaced, locks kept');
  ok((await one(`select blob from kohalolek.note where id = '${n1.id}'`)).blob === 'uus-vana1', 'note re-encrypted');
  ok(JSON.stringify((await db.query(`select n.id, n.blob from kohalolek.note n join kohalolek.session s on s.id = n.session_id join kohalolek.grp g on g.id = s.group_id join kohalolek.workspace w on w.id = g.workspace_id where w.code <> 'test' order by 1`)).rows) === foreign && (await rpc('koh_ws_login', O)).ok, 'other workspace untouched');
}
// no table leaks: device ids stored hashed
const raw = (await db.query(`select device from kohalolek.arrival limit 1`)).rows[0].device;
ok(/^[0-9a-f]{64}$/.test(raw), 'device stored as hash');
// privileges: anon cannot touch tables, can execute rpc
const priv = (await db.query(`select has_schema_privilege('anon','kohalolek','usage') as s, has_table_privilege('anon','kohalolek.session','select') as t, has_function_privilege('anon','public.koh_checkin(text,text,text)','execute') as f, has_function_privilege('anon','kohalolek.ws(text,text)','execute') as h`)).rows[0];
ok(priv.s === false && priv.t === false && priv.f === true && priv.h === false, 'anon privileges: ' + JSON.stringify(priv));
console.log(`SQL tests: ${pass} passed, ${fail} failed`);
server.close(); await db.close(); process.exit(fail ? 1 : 0);
