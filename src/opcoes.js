// Várias opções de runas para o mesmo campeão: por rank, as da pessoa e as que a Riot sugere. O estilo sai das próprias runas.
const LUTA = [8112, 9923, 8005, 8369, 8230], SEGURO = [8021, 8437, 8439, 8465, 8351], LONGE = [8214, 8229, 8992], LONGA = [8010, 8008, 8437], ESCALA = [8128, 8236, 9105, 8299, 8451];
function estilos(r) { // no máximo dois, do mais claro para o menos claro
  const k = r.runas[0], tem = l => r.runas.slice(0, 6).filter(x => l.includes(x)).length, e = [];
  if (LUTA.includes(k)) e.push('agressivo'); if (LONGE.includes(k)) e.push('distancia'); if (LONGA.includes(k)) e.push('longas'); if (SEGURO.includes(k) || r.segundo === 8400 || r.estilo === 8400) e.push('seguro'); if (tem(ESCALA) >= 1) e.push('escalar');
  return e.slice(0, 2);
}
const igual = (a, b) => a.runas.slice(0, 6).join() === b.runas.slice(0, 6).join();
function planoDe(o, base) {
  const c = o.core ? o.core.ids : base.nucleo, b = o.botas ? o.botas.ids[0] : base.botas[0], p = [...new Set([c[0], b, ...c.slice(1)])];
  for (const l of o.depois) { const x = l.find(i => !p.includes(i.id)); if (x && p.length < 6) p.push(x.id); }
  const extra = [...new Set(o.depois.flat().map(i => i.id))].filter(i => !p.includes(i)).slice(0, 8);
  return { feiticos: o.feiticos && o.feiticos.ids.length === 2 ? o.feiticos.ids : base.feiticos, plano: p, extra: extra.length ? extra : base.depois, inicio: o.inicio ? o.inicio.ids : base.inicio, ordem: o.ordem, max: o.max };
}
// g: { rota, base, riot, tiers: [[elo, dados do OP.GG]], meus, vistos }, minhas: builds guardadas
function opcoes(g, minhas) {
  const l = [], t0 = g.tiers.find(([, o]) => o && o.runas), it = g.vistos.n >= 5 ? g.vistos.itens.map(i => i.id) : [], fila = [...new Set([...it, ...g.base.nucleo, ...g.base.depois])];
  const geral = t0 ? planoDe(t0[1], g.base) : { feiticos: (g.meus.n >= 3 && g.meus.feiticos) || (g.riot[0] && g.riot[0].feiticos && g.riot[0].feiticos.length === 2 && g.riot[0].feiticos) || g.base.feiticos, plano: [...new Set([...fila.slice(0, 1), g.vistos.n >= 5 && g.vistos.botas[0] ? g.vistos.botas[0].id : g.base.botas[0], ...fila.slice(1, 5)])], extra: fila.slice(5, 11), inicio: g.base.inicio, ordem: [], max: [] };
  for (const b of minhas) l.push({ ...geral, k: 'm:' + b.id, tipo: 'minha', nome: b.nome, sempre: b.sempre, runa: b.runa, feiticos: b.feiticos.length ? b.feiticos : geral.feiticos, plano: b.itens.plano.length ? b.itens.plano : geral.plano, inicio: b.itens.inicio.length ? b.itens.inicio : geral.inicio, extra: b.itens.extra.length ? b.itens.extra : geral.extra });
  const vistas = [];
  for (const [elo, o] of g.tiers) if (o && o.runas) { const x = vistas.find(v => igual(v.runa, o.runas)); if (x) { x.elos.push(elo); continue; } const n = { ...planoDe(o, g.base), k: 'o:' + elo, tipo: 'opgg', elos: [elo], runa: o.runas, n: o.runas.n, v: o.runas.v, uso: o.runas.pr }; vistas.push(n); l.push(n); }
  (g.amostra || []).forEach((b, i) => { const p = b.plano.length >= 3 ? b.plano : geral.plano, x = l.find(z => z.tipo === 'opgg' && igual(z.runa, b.runa)); if (!x) l.push({ ...geral, k: 'a:' + i, tipo: 'amostra', runa: b.runa, n: b.n, v: b.v, uso: b.uso, plano: p, extra: b.extra.length ? b.extra : geral.extra, feiticos: b.feiticos.length === 2 ? b.feiticos : geral.feiticos }); });
  if (g.meus.n) g.meus.runas.forEach((r, i) => l.push({ ...geral, k: 'e:' + i, tipo: 'eu', runa: r, n: r.n, v: r.v, feiticos: g.meus.feiticos || geral.feiticos }));
  let q = 0; g.riot.slice(0, 3).forEach((r, i) => { if (!l.some(x => x.tipo !== 'minha' && igual(x.runa, r))) { q++; l.push({ ...geral, k: 'r:' + i, tipo: 'riot', runa: r, feiticos: r.feiticos && r.feiticos.length === 2 ? r.feiticos : geral.feiticos }); } });
  if (!t0) { if (!g.meus.runas.length) g.vistos.runas.forEach((r, i) => l.push({ ...geral, k: 'v:' + i, tipo: 'vista', runa: r, n: r.n, v: r.v })); if (l.filter(x => x.tipo !== 'minha').length < 2) g.base.runas.forEach((r, i) => l.push({ ...geral, k: 'b:' + i, tipo: 'base', runa: r })); }
  return l.map(x => ({ ...x, estilos: estilos(x.runa) }));
}
// A que se põe sozinha: a build marcada como "usar sempre"; se não houver, a que combina com o estilo pedido.
function escolher(l, estilo) {
  const m = l.find(x => x.sempre); if (m) return m; const r = l.filter(x => x.tipo !== 'minha');
  if (estilo === 'ganha') { const c = r.filter(x => x.n >= 300).sort((a, b) => b.v / b.n - a.v / a.n)[0]; if (c) return c; }
  else if (estilo === 'minhas') { const c = r.find(x => x.tipo === 'eu' && x.n >= 2); if (c) return c; }
  else if (estilo !== 'usada') { const c = r.find(x => x.estilos[0] === estilo) || r.find(x => x.estilos.includes(estilo)); if (c) return c; }
  return r[0] || l[0];
}
// As builds que se podem trocar durante o jogo: as da rota em que se está e a mais usada de cada outra rota do campeão.
function trocas(g, outras) {
  const t = (x, o) => ({ rota: x.rota, k: o.k, tipo: o.tipo, nome: o.nome || '', elos: o.elos, runa: o.runa, plano: o.plano, ordem: o.ordem, max: o.max, n: o.n, v: o.v, uso: o.uso });
  const l = g.opcoes.map(o => t(g, o)), ja = l.findIndex(o => o.k === g.melhor), m = l.splice(Math.max(0, ja), 1), q = x => x.plano.join();
  const r = [...m, ...l.filter((o, i) => q(o) !== q(m[0]) && l.findIndex(z => q(z) === q(o)) === i)].slice(0, 3); // durante o jogo só interessa trocar para itens diferentes
  for (const x of outras) { const o = x && (x.opcoes.find(z => z.tipo === 'opgg') || x.opcoes.find(z => z.k === x.melhor)); if (o) r.push(t(x, o)); }
  return r.slice(0, 5);
}
module.exports = { trocas, opcoes, escolher, estilos };
