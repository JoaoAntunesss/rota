// Tracker: sessão, evolução, LP por jogo, aliados e rivais. Contas feitas só com jogos do próprio cliente.
const { medias } = require('./analise.js');
const TIERS = ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND', 'MASTER', 'GRANDMASTER', 'CHALLENGER'], DIV = { IV: 0, III: 100, II: 200, I: 300 };
// Só serve para saber quantos LP mudaram entre dois jogos, mesmo quando se sobe de divisão.
const total = q => { if (!q || !TIERS.includes(q.tier)) return null; const t = TIERS.indexOf(q.tier); return t >= 7 ? 2800 + q.leaguePoints : t * 400 + (DIV[q.division] || 0) + q.leaguePoints; };
function registarLP(l, solo, hist) { // hist: do mais recente para o mais antigo
  const abs = total(solo), r = hist.filter(p => p.fila === 420); if (abs === null || !r.length) return l;
  const u = l[l.length - 1], novo = { jogo: r[0].jogo, q: r[0].quando, abs, tier: solo.tier, div: solo.division, lp: solo.leaguePoints };
  if (!u) return [novo];
  if (u.jogo === r[0].jogo) { if (u.abs === abs) return l; return [...l.slice(0, -1), { ...u, ...novo, ...(u.ant !== undefined && { dif: abs - u.ant }) }]; } // o cliente às vezes só atualiza os LP uns segundos depois
  const n = r.findIndex(p => p.jogo === u.jogo); return [...l, { ...novo, ant: u.abs, dif: abs - u.abs, n: n < 0 ? r.length : n }].slice(-300);
}
function sessao(l, lp) { // jogos seguidos com menos de 3 horas entre eles
  if (!l.length) return null; let i = 1; while (i < l.length && l[i - 1].quando - (l[i].quando + l[i].min * 6e4) < 108e5) i++;
  const s = l.slice(0, i), resto = l.slice(i), ids = new Set(s.map(p => p.jogo)), d = lp.filter(x => ids.has(x.jogo) && x.dif !== undefined && x.n === 1), m = medias(s), r = medias(resto);
  let dica = null;
  if (r && r.n >= 5) { const c = [['Morreste mais do que é costume. Joga mais recuado quando não vês o jungler deles.', (m.d - r.d) / (r.d || 1)], ['O farm ficou abaixo do teu normal. Tenta não perder vagas entre lutas.', (r.csm - m.csm) / (r.csm || 1)], ['Puseste menos visão do que é costume. Leva uma Control Ward em cada ida à base.', (r.visaom - m.visaom) / (r.visaom || 1)], ['Fizeste menos dano do que é costume. Chega mais cedo às lutas da equipa.', (r.danom - m.danom) / (r.danom || 1)]].sort((a, b) => b[1] - a[1])[0]; if (c[1] > .12) dica = c[0]; }
  return { recente: Date.now() - s[0].quando < 144e5, m, normal: r, lp: d.length ? d.reduce((a, x) => a + x.dif, 0) : null, jogos: s.map(p => p.jogo), res: s.map(p => p.ganhou).reverse(), dica };
}
const porRota = l => { const m = {}; for (const p of l) if (p.rota) (m[p.rota] ||= []).push(p); return Object.entries(m).map(([rota, x]) => ({ rota, ...medias(x) })).sort((a, b) => b.n - a.n); };
function gente(jogos, eu) {
  const al = {}, ri = {};
  for (const j of Object.values(jogos)) { const e = j.find(p => p.puuid === eu); if (!e) continue; for (const p of j) if (p !== e && p.nome) { const o = (p.equipa === e.equipa ? al : ri), x = o[p.nome + '#' + p.tag] ||= { nome: p.nome, tag: p.tag, n: 0, v: 0 }; x.n++; if (e.ganhou) x.v++; } }
  const f = o => Object.values(o).filter(x => x.n >= 2).sort((a, b) => b.n - a.n || b.v - a.v).slice(0, 6); return { aliados: f(al), rivais: f(ri) };
}
function contra(jogos, eu) { // o campeão que esteve na minha rota, do outro lado
  const m = {}; for (const j of Object.values(jogos)) { const e = j.find(p => p.puuid === eu); if (!e || !e.rota) continue; const r = j.find(p => p.equipa !== e.equipa && p.rota === e.rota); if (!r) continue; const x = m[r.campeao] ||= { campeao: r.campeao, n: 0, v: 0 }; x.n++; if (e.ganhou) x.v++; }
  return Object.values(m).filter(x => x.n >= 2).sort((a, b) => b.n - a.n || b.v - a.v).slice(0, 6);
}
const serie = l => l.slice(0, 30).reverse().map(p => ({ jogo: p.jogo, campeao: p.campeao, ganhou: p.ganhou, kda: (p.k + p.a) / Math.max(1, p.d), csm: p.cs / p.min, visaom: p.visao / p.min, danom: p.dano / p.min }));
module.exports = { registarLP, sessao, porRota, gente, contra, serie, total };
