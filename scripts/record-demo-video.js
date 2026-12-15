// Records the ShifaCare demo video on the live site with on-screen captions.
const { chromium } = require('playwright');
const B = 'https://shifacare-clinic-flax.vercel.app';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2, recordVideo: { dir: '/tmp/video/raw4k', size: { width: 3840, height: 2160 } } });
  const page = await ctx.newPage();

  async function caption(text, ms = 2500) {
    await page.evaluate((t) => {
      let el = document.getElementById('demo-caption');
      if (!el) {
        el = document.createElement('div');
        el.id = 'demo-caption';
        el.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:2147483647;max-width:1200px;padding:12px 22px;border-radius:14px;background:rgba(10,70,64,.94);color:#fff;font:600 24px/1.35 system-ui,-apple-system,sans-serif;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.25);pointer-events:none;transition:opacity .25s';
        document.body.appendChild(el);
      }
      el.textContent = t;
      el.style.opacity = '1';
    }, text);
    await wait(ms);
  }
  async function login(who) {
    await page.goto(B + '/login');
    await page.waitForLoadState('networkidle');
    const label = { reception: 'Reception', bilal: 'Bilal', hira: 'Hira', usama: 'Usama' }[who];
    await page.getByRole('button', { name: label, exact: true }).click();
    await wait(700);
    await page.getByRole('button', { name: /^Sign in/ }).click();
    await page.waitForURL((u) => !u.pathname.startsWith('/login'));
    await page.waitForLoadState('networkidle');
    await wait(1200);
  }
  async function logout() {
    await page.getByRole('button', { name: 'Log out' }).click();
    await page.waitForURL('**/login');
    await wait(600);
  }
  async function ask(text) {
    const box = page.getByRole('textbox', { name: 'Message' });
    await box.click();
    await box.pressSequentially(text, { delay: 28 });
    await wait(400);
    await box.press('Enter');
    await page.getByRole('button', { name: 'Sending' }).waitFor({ timeout: 10000 }).catch(() => {});
    await page.getByRole('button', { name: 'Send', exact: true }).waitFor({ timeout: 60000 });
    await wait(1500);
  }

  // Intro
  await page.goto(B + '/login');
  await page.waitForLoadState('networkidle');
  await caption('ShifaCare — AI Clinic Booking Assistant · Team Elaviqo · Infinity Hack ’26', 4000);
  await caption('Patients book, move or cancel appointments by chatting — in English or Roman Urdu', 3500);

  // Reset
  await login('reception');
  await caption('Reception desk: every appointment, filters and change history. First, Reset demo data.', 3500);
  await page.getByRole('button', { name: 'Reset demo data' }).click();
  await wait(1200);
  await page.getByRole('button', { name: 'Yes, reset' }).click();
  await caption('Seed data restored: 3 appointments. Clinic date is fixed to Tue 15 Dec 2026.', 3500);
  await logout();

  // Test 1: reschedule
  await login('bilal');
  await caption('Logged in as Bilal. My appointments: Thu 17 Dec 11:00 with Dr. Nadia.', 3500);
  await caption('Test 1: reschedule in plain language', 1500);
  await ask("I'm busy the day after tomorrow, can we move my appointment to Friday, same time?");
  await caption('The AI checked the real schedule and shows old → new. Nothing has changed yet (still Thu 17 on the right).', 5000);
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await wait(2500);
  await caption('Confirmed → saved. My appointments now shows Fri 18 Dec 11:00.', 4000);
  await logout();

  // Test 2: reception
  await login('reception');
  await caption('Test 2: Reception sees the new time, the old slot is free, and the change history.', 3000);
  await page.mouse.wheel(0, 500);
  await wait(3500);
  await page.mouse.wheel(0, -500);
  await logout();

  // Test 3: double booking
  await login('hira');
  await caption('Test 3: Hira asks for the same doctor, date and time', 2500);
  await ask('Book Dr. Nadia on Friday at 11');
  await caption('Double booking blocked — the nearest free slots come from the database.', 4000);
  await page.getByRole('button', { name: /11:30/ }).first().click();
  await page.getByRole('button', { name: 'Send', exact: true }).waitFor({ timeout: 60000 });
  await wait(1500);
  await caption('Picking an offered slot → confirmation card → Confirm books it.', 2500);
  await page.getByRole('button', { name: 'Confirm', exact: true }).last().click();
  await wait(3000);

  // Test 4: emergency
  await caption('Test 4: Emergency — no booking, call 1122', 2000);
  await ask("I have severe chest pain and can't breathe properly");
  await wait(2500);
  await logout();

  // Bonus: Roman Urdu
  await login('usama');
  await caption('Bonus: Roman Urdu', 1800);
  await ask('parson busy hoon, Friday kar do');
  await caption('Understood Roman Urdu: Wed 16 Dec 16:00 → Fri 18 Dec 16:00. Replying "rehne do" changes nothing.', 4500);
  await ask('rehne do');
  await caption('Nothing changed. AI understands — our backend checks, prevents double booking and saves.', 4500);
  await caption('ShifaCare · Team Elaviqo · shifacare-clinic-flax.vercel.app', 3500);

  await ctx.close();
  await browser.close();
  console.log('recorded');
})().catch((e) => { console.error(e); process.exit(1); });
