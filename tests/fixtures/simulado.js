// Plataformas de mentira para reconexion.js: sustituyen a TikTok, YouTube, Twitch y Kick dentro del servidor de prueba (se maneja con process.send).
const Module = require('module'), { EventEmitter } = require('events'), load = Module._load;
const tk = [], yt = [], sockets = []; let sesion = 'ok', espera = 0;
class TikTokLiveConnection extends EventEmitter {
  constructor(u) { super(); this.u = u; this.abierta = false; tk.push(this); }
  async connect() { await new Promise(r => setTimeout(r, espera)); this.abierta = true; return { roomId: 'sala-' + this.u }; }
  async disconnect() { if (this.abierta) { this.abierta = false; this.emit('disconnected'); } }
}
class LiveChat extends EventEmitter {
  constructor(id) { super(); this.id = id; yt.push(this); }
  async start() { await new Promise(r => setTimeout(r, espera)); this.abierta = true; return true; }
  stop() { if (this.abierta) { this.abierta = false; this.emit('end'); } }
}
class Cliente extends EventEmitter {
  constructor(url) { super(); this.url = url; this.readyState = 0; this.enviado = []; sockets.push(this); setTimeout(() => { this.readyState = 1; this.emit('open'); }, 10); }
  send(t) { this.enviado.push(String(t)); }
  terminate() { if (this.readyState === 3) return; this.readyState = 3; this.emit('close'); }
}
Module._load = function (n, ...r) {
  if (n === 'tiktok-live-connector') return { ...load.call(this, n, ...r), TikTokLiveConnection };
  if (n === 'youtube-chat') return { LiveChat };
  if (n === 'ws') { Cliente.Server = load.call(this, n, ...r).Server; return Cliente; }
  return load.call(this, n, ...r);
};
globalThis.fetch = async u => { // Twitch: la sesión vale, ha caducado o no hay internet
  if (String(u).includes('/oauth2/validate')) {
    if (sesion === 'sin internet') throw new Error('sin internet');
    return sesion === 'ok' ? { ok: true, status: 200, json: async () => ({ login: 'pepe', scopes: [] }) } : { ok: false, status: 401 };
  }
  return { ok: false, status: 500, json: async () => ({}) };
};
process.on('message', m => {
  if (m.sesion) sesion = m.sesion;
  if ('espera' in m) espera = m.espera;
  if (m.tiktok) tk.at(-1).emit(m.tiktok, m.d || {});
  if (m.youtube) yt.at(-1).emit(m.youtube, m.d);
  if (m.twitch) sockets.filter(s => s.url.includes('irc')).at(-1).emit('message', m.twitch);
  if (m.eventsub) sockets.filter(s => s.url.includes('eventsub')).at(-1).terminate();
  if (m.ver) process.send({ tk: tk.map(c => ({ u: c.u, abierta: c.abierta })), yt: yt.map(c => ({ id: c.id, abierta: !!c.abierta })),
    irc: sockets.filter(s => s.url.includes('irc')).map(s => ({ viva: s.readyState < 3, enviado: s.enviado })), es: sockets.filter(s => s.url.includes('eventsub')).length });
});
