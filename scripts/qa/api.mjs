// QA: data/auth rules against the live app, no AI calls. Usage: node scripts/qa/api.mjs [baseUrl]
const BASE = process.argv[2] || 'https://shifacare-clinic-flax.vercel.app';
const PW = 'Demo123!';
const results = [];
const check = (name, ok, info = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? '  — ' + info : ''}`); };

async function req(path, { method = 'GET', body, cookie } = {}) {
  const r = await fetch(BASE + path, {
    method, redirect: 'manual',
    headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch {}
  return { status: r.status, json, text, setCookie: r.headers.get('set-cookie') };
}
async function login(email, password = PW) {
  const r = await req('/api/auth/login', { method: 'POST', body: { email, password } });
  return { ...r, cookie: r.setCookie?.split(';')[0] };
}

// --- logins
const rec = await login('reception@shifacare.example');
check('reception login 200', rec.status === 200, rec.json?.redirect);
const sc = rec.setCookie || '';
check('cookie HttpOnly', /HttpOnly/i.test(sc)); check('cookie Secure', /Secure/i.test(sc)); check('cookie SameSite=Lax', /SameSite=Lax/i.test(sc));
for (const u of ['bilal', 'usama', 'rabia', 'hira', 'nadia', 'kashif', 'amna']) {
  const r = await login(`${u}@shifacare.example`); check(`login ${u}`, r.status === 200, r.json?.redirect);
}
check('wrong password 401', (await login('bilal@shifacare.example', 'demo123!')).status === 401, 'lowercase d');
check('password case-sensitive (DEMO123!) 401', (await login('bilal@shifacare.example', 'DEMO123!')).status === 401);
check('unknown user 401', (await login('nobody@shifacare.example')).status === 401);
const upper = await login('Bilal@ShifaCare.Example'); check('email case-insensitive login (lenient)', upper.status === 200, String(upper.status));
const spaced = await login('  hira@shifacare.example '); check('email with spaces trimmed', spaced.status === 200, String(spaced.status));
check('empty body 400', (await req('/api/auth/login', { method: 'POST', body: {} })).status === 400);
const notJson = await fetch(BASE + '/api/auth/login', { method: 'POST', body: 'xx' }); check('non-JSON login body -> 400 (not 500)', notJson.status === 400, String(notJson.status));

// --- reset + seed
const R = rec.cookie;
check('reset as reception 200', (await req('/api/reception/reset', { method: 'POST', cookie: R })).status === 200);
const all = (await req('/api/reception/appointments', { cookie: R })).json;
const seed = all.appointments.map((a) => `${a.patientName}|${a.doctorName}|${a.date} ${a.time}|${a.status}`).sort();
console.log('  seed:', seed);
check('reset -> exactly 3 seed appointments', seed.length === 3 && seed.join() === [
  'Bilal Hassan|Dr. Nadia Rehman|2026-12-17 11:00|BOOKED', 'Rabia Anwar|Dr. Amna Farooq|2026-12-17 11:00|BOOKED', 'Usama Tariq|Dr. Kashif Mir|2026-12-16 16:00|BOOKED'].sort().join());
check('reset -> empty history', all.history.length === 0, `history=${all.history.length}`);

// --- 401 / 403
for (const [m, p] of [['GET', '/api/me/appointments'], ['GET', '/api/chat'], ['POST', '/api/chat'], ['GET', '/api/reception/appointments'], ['POST', '/api/reception/reset'], ['GET', '/api/doctors'], ['POST', '/api/pending/00000000-0000-0000-0000-000000000000/confirm']]) {
  const r = await req(p, { method: m, body: m === 'POST' ? { message: 'hi' } : undefined }); check(`unauth ${m} ${p} -> 401`, r.status === 401, String(r.status));
}
const B = (await login('bilal@shifacare.example')).cookie;
const H = (await login('hira@shifacare.example')).cookie;
const D = (await login('kashif@shifacare.example')).cookie;
check('patient -> reception list 403', (await req('/api/reception/appointments', { cookie: B })).status === 403);
check('patient -> reset 403', (await req('/api/reception/reset', { method: 'POST', cookie: B })).status === 403);
check('reception -> chat 403', (await req('/api/chat', { method: 'POST', cookie: R, body: { message: 'hi' } })).status === 403);
check('doctor -> reset 403', (await req('/api/reception/reset', { method: 'POST', cookie: D })).status === 403);
const dl = (await req('/api/reception/appointments?doctorId=1', { cookie: D })).json;
check('doctor (kashif) cannot see other doctors via ?doctorId=1', dl.appointments.every((a) => a.doctorName.includes('Kashif')), dl.appointments.map((a) => a.doctorName).join(','));
const mine = (await req('/api/me/appointments', { cookie: H })).json;
check('hira sees 0 appointments', mine.appointments.length === 0);
const bm = (await req('/api/me/appointments', { cookie: B })).json;
check('bilal sees only own appointment, no patientName leak', bm.appointments.length === 1 && !('patientName' in bm.appointments[0]));
check('chat empty message 400', (await req('/api/chat', { method: 'POST', cookie: B, body: { message: '   ' } })).status === 400);

// --- pending id handling (no AI): bogus ids
const bad = await req('/api/pending/not-a-uuid/confirm', { method: 'POST', cookie: B });
check('confirm non-UUID id -> 4xx (not 500)', bad.status >= 400 && bad.status < 500, `${bad.status} ${bad.text.slice(0, 80)}`);
const bad2 = await req('/api/pending/not-a-uuid/decline', { method: 'POST', cookie: B });
check('decline non-UUID id -> 4xx (not 500)', bad2.status >= 400 && bad2.status < 500, `${bad2.status} ${bad2.text.slice(0, 80)}`);
const zero = await req('/api/pending/00000000-0000-0000-0000-000000000000/confirm', { method: 'POST', cookie: B });
check('confirm unknown UUID -> 409 NOT_FOUND', zero.status === 409 && zero.json?.code === 'NOT_FOUND', `${zero.status}`);

// --- forged JWT with the code's fallback secret
const { SignJWT } = await import('jose');
const fake = await new SignJWT({ uid: 1, role: 'reception', name: 'x', email: 'x', doctorId: null }).setProtectedHeader({ alg: 'HS256' }).setExpirationTime('1h')
  .sign(new TextEncoder().encode('dev-only-secret-change-me-in-production-please'));
const forged = await req('/api/reception/appointments', { cookie: `shifacare_session=${fake}` });
check('JWT forged with fallback dev secret rejected', forged.status === 401, String(forged.status));
const none = Buffer.from('{"alg":"none"}').toString('base64url') + '.' + Buffer.from('{"uid":1,"role":"reception"}').toString('base64url') + '.';
check('alg=none JWT rejected', (await req('/api/reception/appointments', { cookie: `shifacare_session=${none}` })).status === 401);

// --- logout
const lo = await req('/api/auth/logout', { method: 'POST', cookie: H });
check('logout clears cookie', /shifacare_session=;|Max-Age=0|Expires=Thu, 01 Jan 1970/i.test(lo.setCookie || ''), lo.setCookie?.slice(0, 80));
const stale = await req('/api/me/appointments', { cookie: H });
console.log(`  note: old token after logout -> ${stale.status} (stateless JWT, not revoked; informational)`);

// --- pages
for (const [p, c, want] of [['/patient', null, 307], ['/reception', B, 307], ['/doctor', R, 307], ['/nope-404', null, 404], ['/login', null, 200]]) {
  const r = await req(p, { cookie: c }); const ok = want === 307 ? r.status === 307 || /NEXT_REDIRECT;replace;\/(login|patient|reception|doctor);307/.test(r.text) : r.status === want; check(`GET ${p}${c ? ' (wrong role)' : ''} redirects/${want}`, ok, `${r.status}${want === 307 && r.status === 200 ? ' (streamed redirect, meta refresh 1s)' : ''}`);
}
console.log(`\n${results.filter((r) => r.ok).length}/${results.length} passed`);
