// Muchos regalos a la vez: las alertas se acortan si hay cola (nunca menos de 1,5 s), no se pierde ninguna y, sin cola, duran lo de siempre.
const { chromium } = require('playwright'); const assert = require('assert');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  const p = await b.newPage({ viewport: { width: 800, height: 600 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.clock.install(); await p.goto('http://localhost:8787/alertas'); await p.waitForFunction(() => cfg);
  await p.evaluate(() => {
    cfg.widgets.alerts.gift.duration = 5; window.vistas = [];
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => n.id === 'fit' && vistas.push({ t: Date.now(), n: n.textContent })))).observe(box, { childList: true });
    window.regalo = i => push({ p: 'tiktok', ev: 'gift', user: 'U' + i + '_', gift: 'Rosa', n: 1, diamonds: 1 }, true);
  });
  const dura = async () => { const t = await p.evaluate(() => Date.now()); for (let i = 0; i < 6000 && await p.evaluate(() => busy); i++) await p.clock.runFor(50); return (await p.evaluate(() => Date.now()) - t) / 1000; };
  await p.evaluate(() => regalo(0)); const sola = await dura();
  assert.ok(sola >= 5.4 && sola < 5.8, 'una alerta sola debe durar lo de siempre: ' + sola);
  // llega otra mientras se ve la primera: la primera se acorta
  await p.evaluate(() => regalo(1)); await p.clock.runFor(1000); await p.evaluate(() => regalo(2)); const dos = await dura();
  assert.ok(dos > 7 && dos < 8.3, 'la que se está viendo no se acorta: ' + dos);
  await p.evaluate(() => { vistas.length = 0; for (let i = 0; i < 20; i++) regalo(i); }); const veinte = await dura();
  const v = await p.evaluate(() => vistas);
  assert.strictEqual(v.length, 20, 'se ha perdido alguna alerta'); v.forEach((x, i) => assert.ok(x.n.includes('U' + i + '_'), 'orden cambiado'));
  const min = Math.min(...v.slice(1).map((x, i) => x.t - v[i].t)); assert.ok(min >= 1900, 'alguna se ve demasiado poco: ' + min);
  assert.ok(veinte < 50, 'la cola tarda demasiado: ' + veinte);
  console.log({ sola, dos, veinte, errs }); assert.strictEqual(errs.length, 0);
  await b.close();
})().catch(e => { console.error('FALLO', e.message); process.exit(1); });
