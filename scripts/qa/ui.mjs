// QA UI audit (no AI calls). Needs playwright-core (npm i playwright-core in a scratch dir; PW_DIR env points to it).
import { createRequire } from 'node:module';
const require = createRequire((process.env.PW_DIR || '/tmp/pw') + '/');
const { chromium } = require('playwright-core');
const BASE = 'https://shifacare-clinic-flax.vercel.app';
const OUT = 'qa/shots';
const VPS = [[1280, 800], [768, 1024], [390, 844], [320, 640]];
const browser = await chromium.launch();
const log = (...a) => console.log(...a);

async function audit(page, name, vp) {
  await page.waitForTimeout(700);
  const r = await page.evaluate(() => {
    const noName = [...document.querySelectorAll('button,a,[role=button],input,select,textarea')].filter((e) => {
      const n = (e.getAttribute('aria-label') || e.innerText || e.getAttribute('title') || e.value || '').trim();
      const lab = e.id && document.querySelector(`label[for="${e.id}"]`);
      return !n && !lab && !e.closest('label') && e.type !== 'hidden';
    }).map((e) => e.outerHTML.slice(0, 80));
    const small = [...document.querySelectorAll('button,a,input,select,textarea')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.height < 32 || b.width < 32) && getComputedStyle(e).visibility !== 'hidden'; }).map((e) => `${e.tagName}:${(e.innerText || e.ariaLabel || '').slice(0, 20)} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`);
    return { hscroll: document.documentElement.scrollWidth > innerWidth + 1, sw: document.documentElement.scrollWidth, h1: document.querySelectorAll('h1').length, noName, small, lang: document.documentElement.lang, title: document.title };
  });
  await page.screenshot({ path: `${OUT}/${name}-${vp[0]}.png`, fullPage: false });
  log(`[${name} @${vp[0]}] hscroll=${r.hscroll}(sw ${r.sw}) h1=${r.h1} title="${r.title}" unnamed=${JSON.stringify(r.noName)} small=${JSON.stringify(r.small.slice(0, 6))}`);
}
async function login(page, u) {
  await page.goto(BASE + '/login'); await page.fill('input[type=email],input[name=email]', `${u}@shifacare.example`);
  await page.fill('input[type=password]', 'Demo123!'); await Promise.all([page.waitForURL(/\/(patient|reception|doctor)/, { timeout: 15000 }), page.keyboard.press('Enter')]);
}
const t0 = Date.now();
for (const vp of VPS) {
  const ctx = await browser.newContext({ viewport: { width: vp[0], height: vp[1] } }); const page = await ctx.newPage();
  const errs = []; page.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 120))); page.on('pageerror', (e) => errs.push('PAGEERR ' + e.message.slice(0, 120)));
  await page.goto(BASE + '/login'); await audit(page, 'login', vp);
  await page.goto(BASE + '/nope'); await audit(page, '404', vp);
  await login(page, 'bilal'); await audit(page, 'patient', vp);
  await page.goto(BASE + '/reception'); log('  bilal -> /reception lands on', new URL(page.url()).pathname);
  await ctx.clearCookies(); await login(page, 'reception'); await audit(page, 'reception', vp);
  await ctx.clearCookies(); await login(page, 'kashif'); await audit(page, 'doctor', vp);
  log(`  console errors @${vp[0]}:`, errs);
  await ctx.close();
}

// keyboard / focus on login + patient (1280)
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }); const page = await ctx.newPage();
  await page.goto(BASE + '/login');
  const order = [];
  for (let i = 0; i < 8; i++) { await page.keyboard.press('Tab'); order.push(await page.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return `${e.tagName}${e.type ? ':' + e.type : ''}"${(e.ariaLabel || e.innerText || e.name || '').slice(0, 24)}" outline=${cs.outlineStyle}/${cs.outlineWidth} shadow=${cs.boxShadow !== 'none'}`; })); }
  log('login tab order:', order);
  await login(page, 'hira'); await page.waitForTimeout(800);
  const o2 = [];
  for (let i = 0; i < 14; i++) { await page.keyboard.press('Tab'); o2.push(await page.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return `${e.tagName}"${(e.ariaLabel || e.innerText || e.id || '').slice(0, 28).replace(/\n/g, ' ')}" ring=${cs.outlineStyle !== 'none' || cs.boxShadow !== 'none'}`; })); }
  log('patient tab order:', o2);
  log('skip link present:', await page.evaluate(() => !!document.querySelector('a[href="#main"],a[href^="#"].sr-only')));
  log('clinic date visible:', await page.evaluate(() => /15 Dec 2026/.test(document.body.innerText)));
  // chat: long unbroken message layout (not sent). type 2000 chars, check no overflow, textarea max height
  await page.fill('#chat-input', 'A'.repeat(1500)); const h = await page.evaluate(() => { const t = document.querySelector('#chat-input'); return [t.getBoundingClientRect().height, document.documentElement.scrollWidth > innerWidth]; });
  log('1500-char input textarea height/hscroll:', h, ' maxlength attr:', await page.getAttribute('#chat-input', 'maxlength'));
  await page.screenshot({ path: `${OUT}/patient-longinput.png` });
  await page.fill('#chat-input', ''); log('send disabled when empty:', await page.isDisabled('button[aria-label=Send]'));
  await ctx.close();
}

// reception: filters, reset dialog, refresh, logout
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }); const page = await ctx.newPage();
  await login(page, 'reception'); await page.waitForTimeout(1200);
  log('reception text:\n', (await page.innerText('main')).slice(0, 900));
  const sels = await page.$$eval('select', (s) => s.map((x) => [x.name || x.id || x.ariaLabel, [...x.options].map((o) => o.text).join('|')]));
  const dates = await page.$$eval('input[type=date]', (s) => s.map((x) => x.name || x.id || x.ariaLabel));
  log('filters: selects', JSON.stringify(sels), 'dates', dates);
  const rows = () => page.$$eval('tbody tr, [role=row], li', (r) => r.length);
  const s0 = page.locator('select').first();
  if (await s0.count()) { await s0.selectOption({ index: 1 }); await page.waitForTimeout(1200); log('after first select option:', (await page.innerText('main')).split('\n').filter((l) => /Dr\./.test(l)).slice(0, 5)); }
  await page.screenshot({ path: `${OUT}/reception-filtered.png` });
  const reset = page.getByRole('button', { name: /reset/i }).first();
  await reset.click(); await page.waitForTimeout(500);
  log('reset dialog role:', await page.evaluate(() => document.querySelector('[role=dialog],[role=alertdialog],dialog')?.outerHTML.slice(0, 160) || 'NO DIALOG'));
  await page.screenshot({ path: `${OUT}/reception-reset-dialog.png` });
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  log('Esc closes dialog:', await page.evaluate(() => !document.querySelector('[role=dialog],[role=alertdialog],dialog[open]')));
  await page.reload(); await page.waitForTimeout(1000); log('after refresh still 3 rows (text count of "BOOKED"):', ((await page.innerText('main')).match(/Booked|BOOKED/gi) || []).length);
  await page.getByRole('button', { name: /log ?out|sign ?out/i }).first().click(); await page.waitForURL(/login/, { timeout: 10000 }); log('logout -> ', page.url());
  await page.goBack(); await page.waitForTimeout(1200); log('back after logout lands on:', new URL(page.url()).pathname);
  await ctx.close();
}
log('done in', Date.now() - t0, 'ms');
await browser.close();
