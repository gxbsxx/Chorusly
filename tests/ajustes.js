// Panel y Widgets: guardar en Widgets no mueve el chat, los botones de arriba no se cortan, los números a medio escribir no se guardan,
// un archivo de más de 30 MB avisa, vuelve sola la conexión y el chat en el directo pinta los emotes de FFZ/BTTV/7TV.
const { chromium } = require('playwright'); const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const U = 'http://localhost:8787', conf = async () => (await fetch(U + '/config')).json(), guarda = w => fetch(U + '/widgets', { method: 'POST', body: JSON.stringify(w) });
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined }), errs = [];
  const abre = async (u, w, h) => { const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => errs.push(u + ': ' + e.message)); await p.goto(U + u); await p.waitForTimeout(700); return p; };
  // 1. leyendo mensajes anteriores, un guardado en Widgets no te baja; con el chat abajo, sigue abajo
  const p = await abre('/', 400, 700); if (await p.isVisible('#alert')) await p.click('#alertClose');
  await p.evaluate(() => { all = []; for (let i = 0; i < 80; i++) all.push({ p: 'twitch', id: 'z' + i, user: 'U' + i, login: 'u' + i, roles: [], parts: [{ t: 'mensaje ' + i }], ts: Date.now() + i }); renderAll(); chat.scrollTop = 300; });
  await p.waitForTimeout(100); const w = (await conf()).widgets; w.top.title = 'Top ' + Date.now(); await guarda(w); await p.waitForTimeout(400);
  assert.strictEqual(await p.evaluate(() => chat.scrollTop), 300, 'el chat salta al guardar en Widgets');
  assert.ok(await p.evaluate(() => cfg.widgets.top.title.startsWith('Top ')), 'el panel no recibe los cambios');
  await p.evaluate(() => { renderAll(); }); assert.strictEqual(await p.evaluate(() => chat.scrollTop), 300);
  await p.evaluate(() => { toEdge(); renderAll(); }); assert.ok(await p.evaluate(() => atEdge()), 'el chat ya no se queda abajo');
  await p.evaluate(() => { for (let i = 0; i < 230; i++) addEvent({ p: 'twitch', ev: 'follow', id: 'e' + i, user: 'x', roles: [], parts: [{ t: 'x' }], ts: Date.now() + 1e4 }); }); // la caja de eventos no crece sin fin
  assert.ok(await p.evaluate(() => evlist.childElementCount) <= 200);
  // 2. botones de arriba y ventana «Editar directo»: nada cortado de 180 a 600 px
  for (let x = 180; x <= 600; x += 10) {
    await p.setViewportSize({ width: x, height: 700 });
    const mal = await p.evaluate(() => [...document.querySelectorAll('.tool .tx')].filter(e => e.offsetWidth && e.scrollWidth > e.clientWidth).map(e => e.textContent).concat(document.documentElement.scrollWidth > innerWidth ? ['desborda'] : []));
    assert.deepStrictEqual(mal, [], 'se corta con ' + x + ' px');
  }
  await p.route('**/stream', r => r.fulfill({ json: { title: 'Un título', game: { id: '1', name: 'Minecraft' } } }));
  for (const x of [220, 300, 380]) { await p.setViewportSize({ width: x, height: 640 }); await p.click('#liveBtn'); await p.waitForTimeout(200); await p.screenshot({ path: `directo-${x}.png` });
    assert.ok(await p.evaluate(() => { const d = document.getElementById('live'); return d.scrollWidth <= d.clientWidth && [...d.querySelectorAll('button')].filter(e => e.offsetWidth).every(e => { const r = e.getBoundingClientRect(), c = d.getBoundingClientRect(); return r.left >= c.left && r.right <= c.right; }); }), 'la ventana «Editar el directo» se corta con ' + x);
    await p.click('#live [value=close]'); await p.screenshot({ path: `panel-${x}.png` }); }
  // 3. Widgets: vaciar un número no guarda un 0
  const g = await abre('/widgets', 1440, 900), k = '[data-k="goals.follows.target"]'; await g.click('#tab-goals');
  const antes = (await conf()).widgets.goals.follows.target; await g.fill(k, ''); await g.waitForTimeout(600); assert.strictEqual((await conf()).widgets.goals.follows.target, antes, 'se guarda un número a medio escribir');
  await g.press(k, 'Tab'); assert.strictEqual(await g.inputValue(k), String(antes)); await g.fill(k, '75'); await g.waitForTimeout(600); assert.strictEqual((await conf()).widgets.goals.follows.target, 75);
  // 4. archivo de más de 30 MB
  await g.click('#tab-files'); const grande = path.join(os.tmpdir(), 'grande.png'); fs.writeFileSync(grande, Buffer.alloc(31e6));
  const aviso = new Promise(ok => g.once('dialog', d => { ok(d.message()); d.accept(); })); await g.setInputFiles('#file', grande); assert.match(await aviso, /pesa 31 MB y el máximo son 30 MB/); fs.rmSync(grande);
  // 5. si Chorusly se cierra y vuelve, el aviso se quita solo
  await g.evaluate(() => { $('saved').textContent = '⚠ Sin conexión'; $('saved').className = 'bad'; start(); }); await g.waitForTimeout(700); assert.ok(!await g.evaluate(() => $('saved').classList.contains('bad')), 'se queda el aviso de «Sin conexión»');
  // 6. chat en el directo: emotes, y subs regaladas en las alertas
  const c = await abre('/chat', 500, 700); await c.evaluate(() => { emotes = { KEKW: '/logos/twitch' }; addChat({ p: 'twitch', id: 'q', user: 'Ana', login: 'ana', parts: [{ t: 'jaja KEKW <b>x</b>' }] }); });
  assert.deepStrictEqual(await c.evaluate(() => [document.querySelectorAll('.cm .em').length, document.querySelector('.cm').textContent]), [1, 'Anajaja  <b>x</b>']);
  const a = await abre('/alertas', 800, 600); const t = await a.evaluate(() => { cfg.widgets.style.twitch = true; const m = { p: 'twitch', ev: 'subgift', user: 'Eva' }; push({ ...m, n: 1, parte: true }); const nada = busy; push({ ...m, n: 20 }); return [nada, document.querySelector('.al').textContent]; });
  assert.strictEqual(t[0], false); assert.match(t[1], /Eva ha regalado 20 suscripciones/);
  console.log({ errs }); assert.deepStrictEqual(errs, []); await b.close();
})().catch(e => { console.error('FALLO', e.message); process.exit(1); });
