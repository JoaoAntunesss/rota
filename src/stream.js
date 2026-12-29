// Painéis para a stream: uma página local que o OBS e os outros programas mostram como "fonte de navegador".
// Só responde a este PC e só leva dados da própria pessoa: nem nomes, nem os outros jogadores.
const http = require('http'), fs = require('fs'), path = require('path'), { createHash } = require('crypto');
const UI = path.join(__dirname, '..', 'ui'), PORTA = +process.env.ROTA_STREAM || 47810, TIPO = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', webp: 'image/webp' };
const LIVRES = /^(stream\.(html|css|js)|streamvista\.js|comum\.js|ingles\.js|temas\.css|fonts\/[\w-]+\.woff2|img\/rank\/[a-z]+\.webp)$/;
const PECAS = { rank: ['Rank', 360, 92, 20, 90], build: ['Build', 360, 172, 20, 192], jogos: ['Matches', 360, 112, 20, 192] }; // nome, largura, altura e lugar num ecrã de 1080; a build e os jogos nunca aparecem ao mesmo tempo
class Stream {
  constructor(ctx) { this.ctx = ctx; this.l = new Set(); this.ultimo = ''; this.erro = ''; }
  url(p) { return `http://127.0.0.1:${PORTA}/stream.html?p=${p}`; }
  resumo() { return { ligada: !!this.s, erro: this.erro, vistos: this.l.size, links: Object.fromEntries(Object.keys(PECAS).map(p => [p, this.url(p)])), tam: Object.fromEntries(Object.entries(PECAS).map(([p, x]) => [p, [x[1], x[2]]])) }; }
  ligar() {
    if (this.s) return Promise.resolve(true); this.erro = '';
    return new Promise(ok => { const s = http.createServer((q, r) => this.serve(q, r)); s.on('error', e => { this.s = null; this.erro = e.code === 'EADDRINUSE' ? 'Outro programa está a usar a porta dos painéis.' : 'Não consegui ligar os painéis.'; ok(false); }); s.listen(PORTA, '127.0.0.1', () => { this.s = s; this.bate = setInterval(() => { for (const r of this.l) r.write(':\n\n'); }, 20000); ok(true); }); });
  }
  desligar() { if (!this.s) return; clearInterval(this.bate); for (const r of this.l) r.end(); this.l.clear(); this.s.close(); this.s = null; }
  serve(q, r) {
    const fim = (c, t = '') => { r.writeHead(c); r.end(t); }, u = new URL(q.url, 'http://x').pathname.slice(1);
    if (![`127.0.0.1:${PORTA}`, `localhost:${PORTA}`].includes(q.headers.host) || q.method !== 'GET') return fim(403); // um site qualquer não chega aqui por outro nome
    const cab = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Cross-Origin-Resource-Policy': 'same-origin' };
    if (u === 'dados') { r.writeHead(200, { ...cab, 'Content-Type': 'application/json' }); return r.end(JSON.stringify(this.ctx.dados())); }
    if (u === 'estado') { r.writeHead(200, { ...cab, 'Content-Type': 'text/event-stream' }); r.write(`retry: 3000\ndata: ${JSON.stringify(this.ctx.estado())}\n\n`); this.l.add(r); this.ctx.mudou(); return q.on('close', () => { if (this.l.delete(r)) this.ctx.mudou(); }); }
    if (!LIVRES.test(u)) return fim(404);
    fs.readFile(path.join(UI, u), (e, d) => { if (e) return fim(404); r.writeHead(200, { ...cab, 'Content-Type': TIPO[u.split('.').pop()] + '; charset=utf-8', 'Content-Security-Policy': `default-src 'none';script-src 'self';style-src 'self' 'unsafe-inline';font-src 'self';connect-src 'self';frame-ancestors 'none';img-src 'self' data: ${this.ctx.imagens()}` }); r.end(d); });
  }
  enviar() { if (!this.l.size) return; const t = JSON.stringify(this.ctx.estado()); if (t === this.ultimo) return; this.ultimo = t; for (const r of this.l) r.write(`data: ${t}\n\n`); }
}
// ---- OBS ----
// O OBS traz de origem um servidor (Ferramentas, Definições do servidor WebSocket) por onde se criam fontes.
const sha = t => createHash('sha256').update(t).digest('base64'), nomeF = p => 'AW Runes ' + PECAS[p][0];
class Obs {
  constructor(pasta, cofre) { this.f = path.join(pasta, 'obs.bin'); this.cofre = cofre; this.c = { senha: '', porta: 4455 }; try { if (cofre) this.c = { ...this.c, ...JSON.parse(cofre.decifrar(fs.readFileSync(this.f))) }; } catch {} this.tem = fs.existsSync(this.f); }
  guardar(c) { this.c = c; this.tem = true; try { if (this.cofre) fs.writeFileSync(this.f, this.cofre.cifrar(JSON.stringify(c))); } catch {} }
  esquecer() { this.c = { senha: '', porta: 4455 }; this.tem = false; fs.rmSync(this.f, { force: true }); }
  // abre a ligação, faz o que se pede e fecha-a: não fica nada ligado ao OBS
  usar(c, faz) {
    return new Promise((ok, mal) => {
      const w = new WebSocket(`ws://127.0.0.1:${c.porta}`), esp = new Map(); let n = 0, pronto = false; const erro = t => { clearTimeout(tm); mal(new Error(t)); try { w.close(); } catch {} }, tm = setTimeout(() => erro('O OBS não respondeu a tempo.'), 8000);
      const pede = (requestType, requestData) => new Promise((o, m) => { const requestId = String(++n); esp.set(requestId, [o, m]); w.send(JSON.stringify({ op: 6, d: { requestType, requestId, requestData } })); });
      w.onerror = () => pronto || erro('Não encontrei o OBS. Abre-o e liga o servidor WebSocket.');
      w.onclose = e => erro(e.code === 4009 ? 'A palavra-passe do OBS não está certa.' : pronto ? 'O OBS fechou a ligação.' : 'Não encontrei o OBS. Abre-o e liga o servidor WebSocket.');
      w.onmessage = async e => { let m; try { m = JSON.parse(e.data); } catch { return; }
        if (m.op === 0) { const a = m.d.authentication; if (a && !c.senha) return erro('O OBS pede uma palavra-passe. Copia-a de lá.'); w.send(JSON.stringify({ op: 1, d: { rpcVersion: 1, eventSubscriptions: 0, ...(a && { authentication: sha(sha(c.senha + a.salt) + a.challenge) }) } })); }
        if (m.op === 2) { pronto = true; try { const r = await faz(pede); clearTimeout(tm); ok(r); w.close(); } catch (x) { erro(x.message); } }
        if (m.op === 7) { const x = esp.get(m.d.requestId); esp.delete(m.d.requestId); if (x) m.d.requestStatus.result ? x[0](m.d.responseData || {}) : x[1](new Error('O OBS recusou: ' + (m.d.requestStatus.comment || m.d.requestStatus.code))); } };
    });
  }
  nossas = async pede => { const { inputs } = await pede('GetInputList', { inputKind: 'browser_source' }); return Object.keys(PECAS).filter(p => inputs.some(i => i.inputName === nomeF(p))); };
  // Na cena que está à vista. O que já lá estiver fica onde a pessoa o pôs.
  adicionar(pecas, url, c = this.c) {
    return this.usar(c, async pede => {
      const ja = await this.nossas(pede), v = await pede('GetVideoSettings'), s = await pede('GetCurrentProgramScene'), sceneName = s.sceneName || s.currentProgramSceneName, { sceneItems } = await pede('GetSceneItemList', { sceneName }), z = v.baseHeight / 1080;
      for (const p of pecas) {
        const [, width, height, x, y] = PECAS[p], inputName = nomeF(p), inputSettings = { url: url(p), width, height, shutdown: false, restart_when_active: false }; let id = null;
        if (!ja.includes(p)) id = (await pede('CreateInput', { sceneName, inputName, inputKind: 'browser_source', inputSettings, sceneItemEnabled: true })).sceneItemId;
        else { await pede('SetInputSettings', { inputName, inputSettings, overlay: true }); await pede('PressInputPropertiesButton', { inputName, propertyName: 'refreshnocache' }); if (!sceneItems.some(i => i.sourceName === inputName)) id = (await pede('CreateSceneItem', { sceneName, sourceName: inputName, sceneItemEnabled: true })).sceneItemId; }
        if (id !== null) await pede('SetSceneItemTransform', { sceneName, sceneItemId: id, sceneItemTransform: { positionX: x * z, positionY: y * z, scaleX: z, scaleY: z } });
      }
      return sceneName;
    });
  }
  tirar(c = this.c) { return this.usar(c, async pede => { const l = await this.nossas(pede); for (const p of l) await pede('RemoveInput', { inputName: nomeF(p) }); return l.length; }); }
  // Se o OBS abriu antes da app, os painéis dele ficaram vazios: manda-os carregar outra vez.
  acordar() { return this.usar(this.c, async pede => { const l = await this.nossas(pede); for (const p of l) await pede('PressInputPropertiesButton', { inputName: nomeF(p), propertyName: 'refreshnocache' }); return l.length; }); }
}
module.exports = { Stream, Obs, PECAS };
