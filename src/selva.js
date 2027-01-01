// Caminhos da selva: por que campos e por que ordem se começa o jogo.
// Tira-se da posição minuto a minuto que a Riot dá de cada partida, e guardam-se só somas por campeão.
const fs = require('fs'), path = require('path');
// Campos da equipa azul, em unidades do mapa. Os da vermelha são os mesmos, do outro lado.
const L = 14870, CAMPOS = { A: [3800, 7900], G: [2100, 8450], W: [3800, 6500], P: [7000, 5400], V: [7770, 4000], K: [8400, 2700] };
const lugar = (k, eq) => { const [x, y] = CAMPOS[k]; return eq === 200 ? [L - x, L - y] : [x, y]; };
// Os que se reconhecem. Seis campos é a volta inteira; com três ou quatro a pessoa ataca mais cedo.
// Com uma posição por minuto não dá para separar trocas entre dois campos colados (Azul e Gromp, por exemplo): contam como o mesmo.
const CAMINHOS = ['VKPWAG', 'PVKWAG', 'AGWPVK', 'GAWPVK', 'WAGPVK', 'VPWA', 'AWPV', 'VKPA', 'VAG', 'AGV'];
// A metade do azul é a de cima para a equipa azul, e a de baixo para a vermelha.
const ALTO = 'AGW', fimEm = (c, eq) => ALTO.includes(c.at(-1)) === (eq === 100) ? 'cima' : 'baixo';
const base = (q, eq) => q === 'cedo' ? 'VAG' : ['VKPWAG', 'AGWPVK'].find(c => fimEm(c, eq) === q);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// frames: a linha do tempo da partida. Devolve o caminho mais parecido com o que o jogador fez, ou null se não der para dizer.
function ler(frames, id, eq) {
  const em = m => { const f = (frames || [])[m], p = f && (f.participantFrames || {})[id] || f && Object.values(f.participantFrames || {}).find(x => x.participantId === id); return p && p.position && Number.isFinite(p.position.x) ? { p: [p.position.x, p.position.y], n: Math.round((p.jungleMinionsKilled || 0) / 4) } : null; };
  const a = em(1), b = em(2), c = em(3); if (!a || !b || !c || b.n < 2 || c.n < b.n) return null;
  const prim = Object.keys(CAMPOS).map(k => [dist(a.p, lugar(k, eq)), k]).sort((x, y) => x[0] - y[0])[0]; if (prim[0] > 1300) return null; // não estava em nenhum campo seu: invadiu, ou chegou tarde
  // Entre campos conta-se a distância ao caminho que vai do último feito para o seguinte.
  const custo = (r, f) => { const de = r[Math.min(f.n, r.length) - 1], para = r[f.n]; if (!para) return r.length === 6 || f.n <= r.length ? Math.min(2600, dist(f.p, lugar(de, eq)) * .5) : 2600; const u = lugar(de, eq), v = lugar(para, eq), t = Math.max(0, Math.min(1, ((f.p[0] - u[0]) * (v[0] - u[0]) + (f.p[1] - u[1]) * (v[1] - u[1])) / (dist(u, v) ** 2))); return dist(f.p, [u[0] + t * (v[0] - u[0]), u[1] + t * (v[1] - u[1])]); };
  const l = CAMINHOS.filter(r => r[0] === prim[1] && (c.n >= 5 ? r.length === 6 : c.n <= 4 ? r.length <= 4 && r.length <= c.n + 1 || r.length === 6 : true)).map(r => ({ r, d: custo(r, b) + custo(r, c) + (c.n < 5 && r.length === 6 ? 900 : 0) })).sort((x, y) => x.d - y.d);
  return l[0] && l[0].d < 3400 ? l[0].r : null;
}
// s: { campeão: { caminho: [jogos, ganhos] } }
const CHAVES = CAMINHOS.flatMap(r => ['1' + r, '2' + r]), ch = (r, eq) => (eq === 200 ? '2' : '1') + r; // 1 azul, 2 vermelha: quem começa em baixo começa por campos diferentes
function juntar(s, campeao, r, ganhou, eq) { if (!r || !CAMINHOS.includes(r)) return false; const x = (s[campeao] ||= {})[ch(r, eq)] ||= [0, 0]; x[0]++; if (ganhou) x[1]++; return true; }
function mais(s, campeao, min, eq) { const l = Object.entries((s || {})[campeao] || {}).filter(x => x[0][0] === ch('', eq)).map(x => [x[0].slice(1), x[1]]), n = l.reduce((t, x) => t + x[1][0], 0); if (n < min) return null; const [r, [k, v]] = l.sort((a, b) => b[1][0] - a[1][0])[0]; return { r, n: k, de: n, v, uso: k / n }; }
const limpar = s => { const o = {}; for (const [c, l] of Object.entries(s && typeof s === 'object' ? s : {})) if (/^\d+$/.test(c) && l && typeof l === 'object') for (const r of CHAVES) { const x = l[r]; if (Array.isArray(x) && x.length === 2 && x.every(n => Number.isInteger(n) && n >= 0) && x[1] <= x[0] && x[0]) (o[c] ||= {})[r] = [x[0], x[1]]; } return o; };
const somar = (...l) => { const o = {}; for (const s of l) for (const [c, x] of Object.entries(s || {})) for (const [r, [n, v]] of Object.entries(x)) { const y = (o[c] ||= {})[r] ||= [0, 0]; y[0] += n; y[1] += v; } return o; };
const ESCOLHAS = ['usado', 'baixo', 'cima', 'cedo'], MIN = 8;
// O caminho a mostrar. Sem jogos que cheguem diz que é o de base, e não o mais usado.
function caminho(campeao, eq, quer, meus, todos) {
  const eu = mais(meus, campeao, 3, eq), vi = mais(todos, campeao, MIN, eq), faz = (c, x) => ({ passos: [...c], fim: fimEm(c, eq), ...x });
  if (quer === 'usado' || !ESCOLHAS.includes(quer)) { if (vi) return faz(vi.r, { fonte: 'usado', n: vi.n, de: vi.de, uso: vi.uso }); if (eu) return faz(eu.r, { fonte: 'teu', n: eu.n, de: eu.de, uso: eu.uso }); return faz(base('baixo', eq), { fonte: 'base' }); }
  return faz(base(quer, eq), { fonte: 'base' });
}
// Os jogos da própria pessoa, lidos do cliente do LoL: só ficam as somas e os números dos jogos já vistos.
class Selva {
  constructor(pasta) { this.f = path.join(pasta, 'selva.json'); this.zero(); try { const x = JSON.parse(fs.readFileSync(this.f, 'utf8')); this.d = { epoca: String(x.epoca || ''), vistos: (x.vistos || []).filter(Number.isInteger), meus: limpar(x.meus), todos: limpar(x.todos) }; } catch {} }
  zero() { this.d = { epoca: '', vistos: [], meus: {}, todos: {} }; }
  epoca(versao) { const e = String(versao || '').split('.')[0]; if (e && this.d.epoca !== e) { this.zero(); this.d.epoca = e; } } // a selva muda de época para época
  falta(jogo) { return !this.d.vistos.includes(jogo); }
  // gente: os jogadores pela ordem da partida, { campeao, equipa, rota, ganhou, eu }
  partida(jogo, frames, gente) {
    if (!this.falta(jogo)) return; this.d.vistos = [...this.d.vistos, jogo].slice(-600);
    gente.forEach((p, i) => { if (p.rota !== 'JUNGLE' || p.curto) return; const r = ler(frames, i + 1, p.equipa); if (juntar(this.d.todos, p.campeao, r, p.ganhou, p.equipa) && p.eu) juntar(this.d.meus, p.campeao, r, p.ganhou, p.equipa); });
  }
  gravar() { try { fs.writeFileSync(this.f + '.tmp', JSON.stringify(this.d)); fs.renameSync(this.f + '.tmp', this.f); } catch {} }
  apagar() { const e = this.d.epoca; this.zero(); this.d.epoca = e; fs.rmSync(this.f, { force: true }); }
}
module.exports = { Selva, ler, juntar, mais, limpar, somar, caminho, base, fimEm, lugar, CAMPOS, CAMINHOS, ESCOLHAS };
