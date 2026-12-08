// Pestaña «Directo»: chat en el directo (/chat), cuenta atrás (/meta?t=timer), espectadores (/meta?t=viewers) y resumen del directo
const { chromium } = require('playwright'); const assert = require('assert');
const post = (u, body) => fetch('http://localhost:8787' + u, { method: 'POST', body });
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined }); const errs = [];
  const pg = async (u, w, h) => { const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => errs.push(u + ': ' + e.message)); await p.goto('http://localhost:8787' + u); return p; };
  const chat = await pg('/chat', 500, 700), tm = await pg('/meta?t=timer', 600, 120), vw = await pg('/meta?t=viewers&demo', 600, 100);
  await chat.waitForTimeout(800); await post('/test'); await chat.waitForTimeout(4500);
  const nChat = await chat.$$eval('.cm', e => e.length), max = (await (await fetch('http://localhost:8787/config')).json()).widgets.chat.max;
  await chat.screenshot({ path: 'directo-chat.png' });
  await post('/timer/start'); await tm.waitForTimeout(1500); const t1 = await tm.textContent('#g .row'); await tm.waitForTimeout(1200); const t2 = await tm.textContent('#g .row');
  await tm.screenshot({ path: 'directo-timer.png' }); await post('/timer/stop');
  const views = await vw.textContent('#g');
  const w = await pg('/widgets', 1440, 900); await w.waitForTimeout(1200); await w.click('#tab-live'); await w.waitForTimeout(800);
  const tiles = await w.$$eval('#sumcard .sum div', d => d.length);
  await w.screenshot({ path: 'directo-widgets.png' });
  console.log({ nChat, max, t1, t2, views, tiles, errs });
  assert.ok(nChat > 0 && nChat <= max, 'el chat en el directo no enseña los mensajes');
  assert.ok(/Empezamos en\s*[45]:\d\d/.test(t1) && t1 !== t2, 'la cuenta atrás no cuenta');
  assert.match(views, /1\.234/); assert.strictEqual(tiles, 8); assert.deepStrictEqual(errs, []);
  await b.close();
})().catch(e => { console.error('FALLO', e.message); process.exit(1); });
