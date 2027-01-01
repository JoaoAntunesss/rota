// Totais por rank feitos pela AW (servidor/recolher.js), para quem não tem chave. Só lê: não envia nada além do pedido.
const fs = require('fs'), path = require('path');
const ORIGEM = process.env.ROTA_NUVEM || ''; // vazio até a Riot aprovar a chave de produção
const ROTAS = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'], CAMPOS = ['n', 'csm', 'visaom', 'danom', 'ourom', 'd', 'ka'], num = v => typeof v === 'number' && isFinite(v) && v >= 0, ids = (l, min, max) => Array.isArray(l) && l.length >= min && l.length <= max && l.every(x => Number.isInteger(x) && x > 0);
// Só entra o que tem a forma certa; o resto é ignorado.
function limpar(j, tier) {
  if (!j || j.v !== 1 || j.tier !== tier || !num(j.n) || !/^\d+\.\d+$/.test(j.patch)) return null; const o = { tier, patch: j.patch, n: j.n, medias: {}, builds: {} };
  for (const r of ROTAS) { const m = (j.medias || {})[r]; if (m && CAMPOS.every(k => num(m[k]))) o.medias[r] = Object.fromEntries(CAMPOS.map(k => [k, m[k]])); }
  for (const [k, l] of Object.entries(j.builds || {})) { const [id, r] = k.split(','); if (!/^\d+$/.test(id) || !ROTAS.includes(r) || !Array.isArray(l)) continue; const b = l.slice(0, 4).filter(x => x && x.runa && num(x.runa.estilo) && num(x.runa.segundo) && ids(x.runa.runas, 9, 9) && ids(x.feiticos, 2, 2) && ids(x.plano, 0, 6) && ids(x.extra, 0, 6) && num(x.n) && num(x.v) && x.v <= x.n && num(x.uso) && x.uso <= 1).map(x => ({ runa: { estilo: x.runa.estilo, segundo: x.runa.segundo, runas: x.runa.runas }, feiticos: x.feiticos, plano: x.plano, extra: x.extra, n: x.n, v: x.v, uso: x.uso })); if (b.length) o.builds[k] = b; }
  o.selva = require('./selva.js').limpar(j.selva);
  return o;
}
class Nuvem {
  constructor(pasta, aviso) { this.pasta = pasta; this.aviso = aviso; this.d = null; this.quando = {}; }
  f(t) { return path.join(this.pasta, `nuvem-${t.toLowerCase()}.json`); }
  ligada() { return !!ORIGEM; }
  // Devolve o que há e, no máximo de 6 em 6 horas, vai ver se há mais novo.
  de(t) {
    if (!ORIGEM || !t) return null; if (!this.d || this.d.tier !== t) { try { this.d = limpar(JSON.parse(fs.readFileSync(this.f(t), 'utf8')), t); } catch { this.d = null; } }
    if (!(Date.now() - (this.quando[t] || 0) < 6 * 36e5)) { this.quando[t] = Date.now(); this.buscar(t).catch(() => { this.quando[t] = Date.now() - 5.5 * 36e5; }); } return this.d;
  }
  async buscar(t) { const r = await fetch(`${ORIGEM}/${t.toLowerCase()}.json`, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error('nuvem ' + r.status); const s = await r.text(); if (s.length > 4e6) throw new Error('grande de mais'); const d = limpar(JSON.parse(s), t); if (!d) throw new Error('forma errada'); fs.writeFileSync(this.f(t), s); this.d = d; this.aviso(); }
  apagar() { for (const n of fs.readdirSync(this.pasta)) if (/^nuvem-[a-z]+\.json$/.test(n)) fs.rmSync(path.join(this.pasta, n), { force: true }); this.d = null; this.quando = {}; }
}
module.exports = { Nuvem, limpar };
