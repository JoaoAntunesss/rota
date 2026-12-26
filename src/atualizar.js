// Atualizações pelas Releases do GitHub: descarrega dentro da app, confere o SHA-256 e só depois instala.
const { net } = require('electron'); const fs = require('fs'), path = require('path'), { createHash } = require('crypto'), { spawn } = require('child_process');
const REPO = 'JoaoAntunesss/rota', NOME = 'AW-Runes-Instalar.exe';
const API = process.env.ROTA_GH || 'https://api.github.com', LIGA = process.env.ROTA_GH ? process.env.ROTA_GH + '/' : `https://github.com/${REPO}/releases/download/`;
const maior = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
class Atualizar {
  // estado: parado, procura, baixa, pronta, atual, falhou
  constructor(pasta, versao, avisar) { Object.assign(this, { pasta: path.join(pasta, 'atualizacao'), versao, avisar, e: { estado: 'parado', versao: '', feito: 0, total: 0, erro: '' }, ctl: null }); }
  muda(m) { Object.assign(this.e, m); this.avisar(this.e); }
  async procurar() {
    if (['procura', 'baixa', 'pronta'].includes(this.e.estado)) return; this.ctl = new AbortController(); this.muda({ estado: 'procura', erro: '' });
    try {
      const r = await net.fetch(`${API}/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' }, signal: this.ctl.signal });
      if (r.status === 404) return this.muda({ estado: 'atual' }); if (!r.ok) throw new Error('O GitHub respondeu ' + r.status + '.');
      const j = await r.json(), v = String(j.tag_name || '').replace(/^v/, ''), a = (j.assets || []).find(x => x.name === NOME);
      if (!/^\d+\.\d+\.\d+$/.test(v) || !maior(v, this.versao)) { fs.rmSync(this.pasta, { recursive: true, force: true }); return this.muda({ estado: 'atual' }); }
      const soma = a && /^sha256:([0-9a-f]{64})$/.exec(a.digest || ''); if (!soma || !a.browser_download_url.startsWith(LIGA)) throw new Error('A versão nova ainda não está completa.');
      await this.baixar(a, v, soma[1]);
    } catch (e) { this.muda(this.ctl.signal.aborted ? { estado: 'parado' } : { estado: 'falhou', erro: e.message.startsWith('net::') ? 'Sem ligação à Internet.' : e.message }); }
  }
  async baixar(a, v, soma) {
    fs.mkdirSync(this.pasta, { recursive: true }); const f = path.join(this.pasta, `AW-Runes-${v}.exe`), h = createHash('sha256');
    if (fs.existsSync(f)) { for await (const p of fs.createReadStream(f)) h.update(p); if (h.digest('hex') === soma) { this.ficheiro = f; return this.muda({ estado: 'pronta', versao: v }); } }
    for (const x of fs.readdirSync(this.pasta)) fs.rmSync(path.join(this.pasta, x), { force: true });
    this.muda({ estado: 'baixa', versao: v, feito: 0, total: a.size });
    const r = await net.fetch(a.browser_download_url, { signal: this.ctl.signal }); if (!r.ok) throw new Error('A transferência falhou.');
    const s = createHash('sha256'), o = fs.createWriteStream(f + '.tmp'), le = r.body.getReader(); let n = 0, t = 0;
    try { for (;;) { const { done, value } = await le.read(); if (done) break; s.update(value); n += value.length; if (!o.write(value)) await new Promise(k => o.once('drain', k)); if (Date.now() - t > 200) { t = Date.now(); this.muda({ feito: n }); } } }
    finally { await new Promise(k => o.end(k)); }
    if (s.digest('hex') !== soma) { fs.rmSync(f + '.tmp', { force: true }); throw new Error('O ficheiro chegou estragado. Tenta outra vez.'); }
    fs.renameSync(f + '.tmp', f); this.ficheiro = f; this.muda({ estado: 'pronta', feito: n });
  }
  parar() { if (this.ctl && this.e.estado === 'baixa') this.ctl.abort(); } // começou um jogo: a rede é do jogo
  instalar(abrir) { if (this.e.estado !== 'pronta' || this.foi) return false; this.foi = true; if (process.env.ROTA_GH) fs.writeFileSync(this.ficheiro + '.instalou', String(abrir)); else spawn(this.ficheiro, ['/S', ...(abrir ? ['/ABRIR'] : [])], { detached: true, stdio: 'ignore' }).unref(); return true; }
}
module.exports = { Atualizar, maior };
