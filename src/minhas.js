// As builds da pessoa: runas, feitiços e itens, guardados só neste PC. Um código em texto serve para as passar a um amigo.
const fs = require('fs'), path = require('path');
const FRAGS = [[5008, 5005, 5007], [5008, 5010, 5001], [5011, 5013, 5001]], PRE = 'AWR1.', BLOCOS = ['inicio', 'plano', 'extra'], RT = ['', 'TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY', 'ARAM'];
function runasValidas(r, dados) {
  const a = r && dados.estilos.find(s => s.id === r.estilo), b = r && dados.estilos.find(s => s.id === r.segundo); if (!a || !b || a === b || !Array.isArray(r.runas) || r.runas.length !== 9) return false;
  if (!a.filas.every((f, i) => f.some(x => x.id === r.runas[i]))) return false; const l = r.runas.slice(4, 6).map(id => b.filas.findIndex((f, i) => i && f.some(x => x.id === id)));
  return l[0] > 0 && l[1] > 0 && l[0] !== l[1] && FRAGS.every((f, i) => f.includes(r.runas[6 + i]));
}
function limpar(b, dados) { // só fica o que existe no jogo; devolve null se a build não servir
  if (!b || !dados.campeoes.some(c => c.id === b.campeao) || !runasValidas(b.runa, dados)) return null; const it = l => (Array.isArray(l) ? l : []).map(Number).filter(i => dados.itens[i]).slice(0, 12), f = (Array.isArray(b.feiticos) ? b.feiticos : []).map(Number).filter(i => dados.feiticos[i]);
  return { campeao: b.campeao, rota: RT.includes(b.rota) ? b.rota : '', nome: String(b.nome || 'A minha build').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 32) || 'A minha build', runa: { estilo: b.runa.estilo, segundo: b.runa.segundo, runas: b.runa.runas.map(Number) }, feiticos: f.length === 2 && f[0] !== f[1] ? f : [], itens: Object.fromEntries(BLOCOS.map(k => [k, it(b.itens && b.itens[k])])) };
}
class Minhas {
  constructor(pasta) { this.f = path.join(pasta, 'minhas.json'); try { this.l = JSON.parse(fs.readFileSync(this.f, 'utf8')); if (!Array.isArray(this.l)) this.l = []; } catch { this.l = []; } }
  gravar() { fs.mkdirSync(path.dirname(this.f), { recursive: true }); fs.writeFileSync(this.f + '.tmp', JSON.stringify(this.l)); fs.renameSync(this.f + '.tmp', this.f); }
  por(b, dados) {
    const x = limpar(b, dados); if (!x) return null; const v = this.l.find(i => i.id === b.id), n = { ...x, id: v ? v.id : Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36), sempre: !!b.sempre, q: Date.now() };
    if (n.sempre) for (const i of this.l) if (i.campeao === n.campeao && i.rota === n.rota) i.sempre = false; // só uma automática por campeão e rota
    this.l = [n, ...this.l.filter(i => i !== v)].slice(0, 300); this.gravar(); return n;
  }
  tirar(id) { this.l = this.l.filter(i => i.id !== id); this.gravar(); }
  de(campeao, rota) { return this.l.filter(b => b.campeao === campeao && (!b.rota || b.rota === rota)).sort((a, b) => b.sempre - a.sempre || b.q - a.q); }
  codigo(id) { const b = this.l.find(i => i.id === id); if (!b) return ''; return PRE + Buffer.from(JSON.stringify([b.campeao, b.rota, b.nome, b.runa.estilo, b.runa.segundo, b.runa.runas, b.feiticos, BLOCOS.map(k => b.itens[k])])).toString('base64url'); }
}
function lerCodigo(t, dados) {
  const m = /(?:AWR1|ROTA1)\.([\w-]{20,3000})/.exec(String(t)); if (!m) return null;
  try { const [campeao, rota, nome, estilo, segundo, runas, feiticos, it] = JSON.parse(Buffer.from(m[1], 'base64url').toString('utf8')); return limpar({ campeao, rota, nome, runa: { estilo, segundo, runas }, feiticos, itens: Object.fromEntries(BLOCOS.map((k, i) => [k, it[i]])) }, dados); } catch { return null; }
}
module.exports = { Minhas, limpar, lerCodigo, runasValidas, FRAGS };
