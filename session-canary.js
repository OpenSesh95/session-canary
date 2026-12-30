// session-canary.js — session-health canary for primed portals on gcp-worker.
// Read-only. One careful fresh-load pass per portal per run. No retries.
// A fresh persistent-context load IS the persistence test: in-window reads overstate state.
// States: ALIVE | DEAD | UNKNOWN | ERROR | NOT_PRIMED
// Outputs: one CANARY line per portal (stdout + /opt/worker/session-canary.log)
//          /opt/worker/session-canary-latest.json
const { chromium } = require('playwright');
const fs = require('fs');

const LOG = '/opt/worker/session-canary.log';
const LATEST = '/opt/worker/session-canary-latest.json';

const PORTALS = [
  {
    name: 'linkedin',
    profile: '/opt/worker/profiles/p38ac37896ca9',
    url: 'https://www.linkedin.com/feed/',
    deadUrl: [/\/login/, /authwall/, /checkpoint/],
    aliveText: ['Start a post'],
  },
  {
    name: 'dice',
    profile: '/opt/worker/profiles/dice',
    url: 'https://www.dice.com/dashboard',
    deadUrl: [/login/, /signin/, /sign-in/],
    aliveText: [],
  },
];

async function check(p) {
  if (!fs.existsSync(p.profile)) return { state: 'NOT_PRIMED', url: '', title: '' };
  let ctx;
  try {
    ctx = await chromium.launchPersistentContext(p.profile, {
      headless: true,
      args: ['--no-sandbox'],
    });
    const page = ctx.pages()[0] || (await ctx.newPage());
    // Probe URLs come from the PROBES list in this file, never from input; only https is allowed.
    if (!/^https:\/\//.test(p.url)) return { state: 'ERROR', url: p.url, title: 'probe url must be https' };
    await page.goto(p.url, { waitUntil: 'domcontentloaded', timeout: 45000 }); // nosemgrep: javascript.playwright.security.audit.playwright-goto-injection.playwright-goto-injection
    await page.waitForTimeout(5000);
    const url = page.url();
    const title = await page.title().catch(() => '');
    const hasPassword = await page
      .locator('input[type="password"]:visible')
      .count()
      .then((n) => n > 0)
      .catch(() => false);
    const bodyText = await page
      .locator('body')
      .innerText()
      .catch(() => '');
    let state;
    if (hasPassword || p.deadUrl.some((re) => re.test(url))) state = 'DEAD';
    else if (
      p.aliveText.some((t) => bodyText.includes(t)) ||
      (p.name === 'dice' && /\/(dashboard|jobs|home)/.test(url)) ||
      (p.name === 'linkedin' && url.includes('/feed'))
    )
      state = 'ALIVE';
    else state = 'UNKNOWN';
    return { state, url, title };
  } catch (e) {
    return { state: 'ERROR', url: '', title: String(e.message || e).split('\n')[0] };
  } finally {
    if (ctx) await ctx.close().catch(() => {});
  }
}

(async () => {
  const ts = new Date().toISOString();
  const results = {};
  for (const p of PORTALS) {
    const r = await check(p);
    results[p.name] = r.state;
    const line = `CANARY ${p.name} ${r.state} url=${r.url} title=${r.title}`;
    console.log(line);
    fs.appendFileSync(LOG, `${ts} ${line}\n`);
  }
  fs.writeFileSync(LATEST, JSON.stringify({ checkedAt: ts, ...results }, null, 2));
})();
