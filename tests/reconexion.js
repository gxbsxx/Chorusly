// Cortes y reconexiones con plataformas simuladas (fixtures/simulado.js): nada se repite ni se cuenta dos veces, una conexión muerta se rehace sola,
// el final de un directo de YouTube se nota, un corte de internet no da por caducada la sesión de Twitch y los contadores no se pierden al cerrar.
const { fork } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert'), WebSocket = require('ws');
const root = path.join(__dirname, '..'), datos = fs.mkdtempSync(path.join(os.tmpdir(), 'chorusly-')), copia = path.join(root, '.servidor-de-prueba.js'), P = 8790;
const D = path.join(datos, 'Chorusly'), pausa = ms => new Promise(r => setTimeout(r, ms));
const cambia = (s, a, b) => { assert.ok(s.includes(a), 'ya no está en server.js: ' + a); return s.replaceAll(a, b); };
// mismo servidor, en otro puerto y con las esperas en pequeño
let s = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
for (const [a, b] of [['PORT = 8787', 'PORT = ' + P], ['vigilar(150e3', 'vigilar(1500'], ['vigilar(90e3', 'vigilar(1500'], ['done(5000,', 'done(200,'], ['startEventSub(), 15e3)', 'startEventSub(), 300)'], ['ms = 60000', 'ms = 300']]) s = cambia(s, a, b);
fs.writeFileSync(copia, s);
let srv, ws, st = {}, visto = [];
async function abrir() {
  srv = fork(copia, [], { cwd: root, execArgv: ['-r', path.join(__dirname, 'fixtures', 'simulado.js')], env: { ...process.env, APPDATA: datos }, silent: true });
  srv.stderr.pipe(process.stderr); await pausa(900);
  ws = new WebSocket(`ws://localhost:${P}`, { headers: { origin: `http://localhost:${P}` } });
  ws.on('message', m => { const d = JSON.parse(m); Object.assign(st, d); if (d.msg) visto.push(d.msg); if (d.ev) visto.push(d.ev); });
  await new Promise(r => ws.on('open', r)); await pausa(300);
}
const di = async m => { srv.send(m); await pausa(60); };
const ver = () => new Promise(r => { srv.once('message', r); srv.send({ ver: 1 }); });
const post = (u, b) => fetch(`http://localhost:${P}${u}`, { method: 'POST', body: b && JSON.stringify(b) });
const user = { nickname: 'Ana', uniqueId: 'ana' };
(async () => {
  fs.mkdirSync(D, { recursive: true });
  fs.writeFileSync(path.join(D, 'config.json'), JSON.stringify({ twitch: 'https://www.twitch.tv/Pepe?sr=a', tiktok: 'https://www.tiktok.com/@pepe.live/live?lang=es', youtube: 'https://www.youtube.com/@pepe?si=abc', filters: { blocked: 'x'.repeat(3000) } }));
  fs.writeFileSync(path.join(D, 'twitch-auth.json'), JSON.stringify({ token: 't', login: 'pepe', user_id: '1', client_id: 'c' }));
  await abrir();
  // direcciones copiadas del navegador y listas largas
  let v = await ver();
  assert.strictEqual(v.tk[0].u, 'pepe.live'); assert.deepStrictEqual(v.yt[0].id, { handle: '@pepe' }); assert.ok(v.irc[0].enviado.includes('JOIN #pepe'), 'canal de Twitch mal leído');
  assert.strictEqual(st.cfg.filters.blocked.length, 3000, 'la lista de palabras se corta');
  assert.strictEqual(st.status.tiktok, 'en directo');
  // lo que TikTok y YouTube repiten al reconectar no se cuenta dos veces
  const gift = { user, common: { msgId: 'g1' }, repeatCount: 5, repeatEnd: true, giftDetails: { giftType: 1, giftName: 'Rose', diamondCount: 1 } };
  for (let i = 0; i < 2; i++) { await di({ tiktok: 'gift', d: gift }); await di({ tiktok: 'follow', d: { user, common: { msgId: 'f1' } } }); await di({ tiktok: 'chat', d: { user, common: { msgId: 'c1' }, content: 'hola' } });
    await di({ youtube: 'chat', d: { id: 'y1', author: { name: 'Leo', channelId: 'UC1' }, message: [{ text: 'buenas' }] } }); }
  await pausa(300);
  assert.deepStrictEqual([st.stats.diamonds, st.stats.gifts, st.stats.follows], [5, 5, 1], 'se cuenta dos veces lo repetido');
  assert.strictEqual(visto.length, 4, 'mensajes repetidos en el chat: ' + visto.length);
  // subs regaladas en grupo: solo el aviso del total llega a las alertas
  const sub = (id, x) => `@msg-id=${id};login=eva;display-name=Eva;system-msg=x;msg-param-community-gift-id=77${x} :tmi.twitch.tv USERNOTICE #pepe`;
  visto = []; await di({ twitch: sub('submysterygift', ';msg-param-mass-gift-count=3') }); for (let i = 0; i < 3; i++) await di({ twitch: sub('subgift', '') });
  await di({ twitch: sub('subgift', '').replace('=77', '=88') });
  assert.deepStrictEqual(visto.map(m => [m.n, !!m.parte]), [[3, false], [1, true], [1, true], [1, true], [1, false]]);
  // un corte breve no reinicia la duración del directo
  const inicio = st.stats.start; assert.ok(inicio); await di({ tiktok: 'disconnected' }); await pausa(700);
  assert.strictEqual(st.status.tiktok, 'en directo'); assert.strictEqual(st.stats.start, inicio, 'un corte reinicia el resumen'); assert.strictEqual(st.stats.end, 0);
  // conexiones muertas: si no llega nada, se rehacen solas
  const n = (await ver()); await pausa(2200); v = await ver();
  assert.ok(v.irc.length > n.irc.length && v.irc.filter(c => c.viva).length === 1, 'Twitch no se reconecta tras un corte silencioso');
  assert.ok(v.tk.length > n.tk.length && v.tk.filter(c => c.abierta).length === 1, 'TikTok no se reconecta tras un corte silencioso');
  // YouTube: termina el directo
  assert.strictEqual(st.status.youtube, 'en directo'); await di({ espera: 1500 });
  for (let i = 0; i < 20; i++) srv.send({ youtube: 'error', d: new Error('x') }); await pausa(150);
  assert.strictEqual(st.status.youtube, 'esperando directo', 'no nota que el directo de YouTube ha terminado');
  // cambiar de cuenta mientras aún está conectando: la vieja no se queda abierta
  await di({ espera: 400 }); await post('/config', { ...st.cfg, tiktok: 'uno', youtube: '@uno' }); await pausa(100); await post('/config', { ...st.cfg, tiktok: 'dos', youtube: '@dos' }); await pausa(1000);
  v = await ver(); assert.deepStrictEqual([v.tk.filter(c => c.abierta).map(c => c.u), v.yt.filter(c => c.abierta).map(c => c.id.handle)], [['dos'], ['@dos']], 'queda abierta la cuenta anterior');
  // sin internet, la sesión de Twitch no ha caducado: reintenta sola
  srv.kill('SIGKILL'); await pausa(200);
  // likes sin parar durante 5 s y se cierra: lo contado sigue ahí
  await abrir(); await di({ sesion: 'sin internet' });
  await post('/timer/stop'); for (let i = 1; i <= 25; i++) { srv.send({ tiktok: 'like', d: { user, total: i, common: { msgId: 'l' + i } } }); await pausa(200); }
  assert.ok(JSON.parse(fs.readFileSync(path.join(D, 'stats.json'))).likes >= 10, 'con likes sin parar no se guarda nada');
  srv.send({ tiktok: 'like', d: { user, total: 99, common: { msgId: 'fin' } } }); await pausa(50); await post('/quit'); await pausa(400);
  assert.strictEqual(JSON.parse(fs.readFileSync(path.join(D, 'stats.json'))).likes, 99, 'al cerrar se pierde lo último');
  await b2();
  console.log('ok');
})().catch(e => { console.error('FALLO', e.message); process.exitCode = 1; }).finally(() => { srv?.kill('SIGKILL'); ws?.terminate(); fs.rmSync(copia, { force: true }); fs.rmSync(datos, { recursive: true, force: true }); process.exit(); });
async function b2() { // la sesión de Twitch: sin internet al arrancar → reintenta; cuando Twitch dice que no vale → caducada
  await abrir(); await pausa(200); const antes = (await ver()).es; assert.ok(antes >= 1);
  await di({ sesion: 'sin internet' }); await post('/config', { ...st.cfg }); // y se cae la conexión de eventos
  srv.send({ eventsub: 'cae' }); await pausa(5600);
  assert.match(st.auth.msg, /reintentando/, 'un corte de internet da la sesión por caducada: ' + st.auth.msg);
  await di({ sesion: 'ok' }); await pausa(700); assert.ok((await ver()).es > antes, 'no vuelve a conectar los eventos de Twitch');
  await di({ sesion: 'caducada' }); srv.send({ eventsub: 'cae' }); await pausa(5400); assert.match(st.auth.msg, /caducado/);
}
