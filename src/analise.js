// Contas feitas com os jogos que o cliente mostra: médias, etiquetas, builds e resumo do fim.
const media = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
function rotaDe(t = {}) {
  const l = t.lane, r = t.role;
  if (l === 'JUNGLE') return 'JUNGLE'; if (l === 'TOP') return 'TOP'; if (l === 'MIDDLE' || l === 'MID') return 'MIDDLE';
  if (l === 'BOTTOM' || l === 'BOT') return /SUPPORT/.test(r || '') ? 'UTILITY' : 'BOTTOM'; return '';
}
function participante(j, p) {
  const s = p.stats || {}, min = Math.max(1, (j.gameDuration || 60) / 60);
  return { jogo: j.gameId, quando: j.gameCreation, fila: j.queueId, mapa: j.mapId, min, campeao: p.championId, equipa: p.teamId, rota: rotaDe(p.timeline), ganhou: !!s.win, k: s.kills || 0, d: s.deaths || 0, a: s.assists || 0,
    cs: (s.totalMinionsKilled || 0) + (s.neutralMinionsKilled || 0), ouro: s.goldEarned || 0, visao: s.visionScore || 0, dano: s.totalDamageDealtToChampions || 0,
    itens: [0, 1, 2, 3, 4, 5].map(i => s['item' + i]).filter(Boolean), feiticos: [p.spell1Id, p.spell2Id], curto: min < 5, nivel: s.champLevel || 0,
    runas: { estilo: s.perkPrimaryStyle, segundo: s.perkSubStyle, runas: [0, 1, 2, 3, 4, 5].map(i => s['perk' + i]).concat([0, 1, 2].map(i => s['statPerk' + i])) } };
}
// No histórico, cada jogo traz só o próprio jogador.
const doHistorico = l => l.map(j => j.participants && j.participants[0] && participante(j, j.participants[0])).filter(p => p && !p.curto);
function medias(l) {
  if (!l.length) return null;
  return { n: l.length, vitorias: l.filter(p => p.ganhou).length, k: media(l.map(p => p.k)), d: media(l.map(p => p.d)), a: media(l.map(p => p.a)), csm: media(l.map(p => p.cs / p.min)), visaom: media(l.map(p => p.visao / p.min)), danom: media(l.map(p => p.dano / p.min)), ourom: media(l.map(p => p.ouro / p.min)) };
}
function porCampeao(l) {
  const m = {}; for (const p of l) (m[p.campeao] ||= []).push(p);
  return Object.entries(m).map(([c, x]) => ({ campeao: +c, ...medias(x) })).sort((a, b) => b.n - a.n || b.vitorias - a.vitorias);
}
// Regras da Riot: destacar o que é bom pode-se, dar má imagem de outro jogador não. Por isso não há séries de derrotas nem "nunca joga isto".
function etiquetas(l, campeao) {
  const e = []; if (!l.length) return e;
  let s = 1; while (s < l.length && l[s].ganhou === l[0].ganhou) s++;
  if (s >= 3 && l[0].ganhou) e.push({ t: `${s} vitórias seguidas`, bom: true });
  const c = l.filter(p => p.campeao === campeao);
  if (c.length >= Math.max(4, l.length * .4)) e.push({ t: 'Joga muito este campeão', bom: true });
  else if (c.length) e.push({ t: `${c.length} ${c.length === 1 ? 'jogo recente' : 'jogos recentes'} com ele` });
  return e;
}
function resumo(p, outros, todos) {
  const m = medias(outros.filter(o => o.rota === p.rota).length >= 3 ? outros.filter(o => o.rota === p.rota) : outros); if (!m) return null;
  const n = (x, c = 1) => x.toFixed(c).replace('.', ','), l = [];
  const junta = (nome, v, ref, mais, txt) => { const r = ref ? (v - ref) / ref : 0; l.push({ nome, valor: txt(v), media: txt(ref), dif: mais ? r : -r }); };
  if (p.rota !== 'UTILITY') junta('CS por minuto', p.cs / p.min, m.csm, true, v => n(v));
  junta('Mortes', p.d, m.d, false, v => n(v, v % 1 ? 1 : 0));
  junta('Visão por minuto', p.visao / p.min, m.visaom, true, v => n(v, 2));
  junta('Dano por minuto', p.dano / p.min, m.danom, true, v => n(v, 0));
  junta('Ouro por minuto', p.ouro / p.min, m.ourom, true, v => n(v, 0));
  let part = null; if (todos) { const eq = todos.filter(x => x.equipa === p.equipa).reduce((a, x) => a + x.k, 0); if (eq) part = Math.round((p.k + p.a) / eq * 100); }
  l.sort((a, b) => b.dif - a.dif);
  return { base: m.n, part, linhas: l, bem: l.filter(x => x.dif > .08).slice(0, 2), melhorar: l.filter(x => x.dif < -.08).reverse().slice(0, 2).sort((a, b) => a.dif - b.dif) };
}
// Nota de 0 a 10 dentro do próprio jogo: cada um é comparado com quem fez a mesma rota (ou com a média de todos).
// Conta abates e assistências por morte, participação, dano, CS, visão e ouro; ganhar vale um pouco. É uma conta da app, não da Riot.
function notas(l) {
  if (l.length < 2) return l.map(() => null); const ab = {}; for (const p of l) ab[p.equipa] = (ab[p.equipa] || 0) + p.k;
  const M = { kda: p => (p.k + p.a + 1) / (p.d + 1), part: p => (p.k + p.a) / Math.max(1, ab[p.equipa]), dano: p => p.dano, cs: p => p.cs, visao: p => p.visao, ouro: p => p.ouro };
  const PESO = r => r === 'UTILITY' ? { kda: 1.5, part: 1.3, dano: .5, cs: 0, visao: 1.2, ouro: .3 } : { kda: 1.5, part: 1, dano: 1.1, cs: r === 'JUNGLE' ? .5 : .8, visao: .4, ouro: .6 };
  const v = l.map(p => { const w = PESO(p.rota), rivais = p.rota ? l.filter(x => x.rota === p.rota) : [], base = rivais.length === 2 ? rivais : l; let s = p.ganhou ? 5.6 : 4.6;
    for (const k in w) { const ref = media((['dano', 'cs', 'visao', 'ouro'].includes(k) ? base : l).map(M[k])); if (ref > 0) s += w[k] * Math.max(-1.3, Math.min(1.3, Math.log2(Math.max(.05, M[k](p) / ref)))); } return Math.max(0, Math.min(10, s)); });
  const ord = v.map((x, i) => i).sort((a, b) => v[b] - v[a]), melhor = g => ord.find(i => l[i].ganhou === g), a = melhor(true), b = melhor(false);
  return v.map((x, i) => ({ nota: Math.round(x * 10) / 10, pos: ord.indexOf(i) + 1, mvp: i === a, ace: i === b }));
}
// O que cada equipa fez no mapa.
const equipas = j => Object.fromEntries(((j && j.teams) || []).map(e => [e.teamId, { torres: e.towerKills || 0, dragoes: e.dragonKills || 0, baroes: e.baronKills || 0 }]));
function contar(l, chave) { const m = new Map(); for (const p of l) { const k = chave(p); if (!k) continue; const x = m.get(k) || { n: 0, v: 0, p }; x.n++; if (p.ganhou) x.v++; m.set(k, x); } return [...m.values()].sort((a, b) => b.n - a.n || b.v - a.v); }
// Builds vistas nos jogos guardados neste PC (os da pessoa e os de quem jogou com ela).
function builds(l, itens) {
  const val = l.filter(p => p.runas.runas.slice(0, 6).every(Boolean));
  const conta = {}; for (const p of l) for (const i of new Set(p.itens)) { const x = conta[i] ||= { id: i, n: 0, v: 0 }; x.n++; if (p.ganhou) x.v++; }
  const it = Object.values(conta).sort((a, b) => b.n - a.n || b.v - a.v);
  return { n: l.length, v: l.filter(p => p.ganhou).length,
    runas: contar(val, p => [p.runas.runas[0], p.runas.estilo, p.runas.segundo].join()).slice(0, 2).map(x => ({ ...x.p.runas, n: x.n, v: x.v })),
    itens: it.filter(i => itens[i.id] && itens[i.id].final).slice(0, 8), botas: it.filter(i => itens[i.id] && itens[i.id].botas && itens[i.id].ouro > 300).slice(0, 2),
    feiticos: (contar(l, p => [...p.feiticos].sort((a, b) => a - b).join())[0] || {}).p?.feiticos || null };
}

// ---- partida a decorrer ----
// Tempos da temporada de 2026 (segundos). No Swiftplay não há larvas nem Arauto, e o Barão e o Ancião vêm mais cedo.
const OBJ = [
  { id: 'dragao', nome: 'Dragão', ev: 'DragonKill', nasce: 300, volta: 300 },
  { id: 'larvas', nome: 'Larvas', ev: 'HordeKill', nasce: 480, some: 885, total: 3 },
  { id: 'arauto', nome: 'Arauto', ev: 'HeraldKill', nasce: 900, some: 1185, total: 1 },
  { id: 'barao', nome: 'Barão', ev: 'BaronKill', nasce: 1200, volta: 360 }];
const INICIO = [['onda', 'Tropas', 30], ['selva', 'Selva', 55], ['selva', 'Krugs e Gromp', 67], ['caranguejo', 'Caranguejo', 175]]; // primeira vez que nascem
const RIFT = ['CLASSIC', 'PRACTICETOOL', 'SWIFTPLAY'];
function dragoes(evs, equipaDe) { const q = {}; for (const e of evs) if (e.EventName === 'DragonKill' && e.DragonType !== 'Elder') { const k = equipaDe(e.KillerName); if (k) q[k] = (q[k] || 0) + 1; } return q; }
function objetivos(t, evs, equipaDe, modo = 'CLASSIC') {
  const l = [], rapido = modo === 'SWIFTPLAY', alma = Object.values(dragoes(evs, equipaDe)).some(n => n >= (rapido ? 2 : 4));
  for (const o of OBJ) {
    const m = evs.filter(e => e.EventName === o.ev), u = m[m.length - 1]; if (rapido && ['larvas', 'arauto'].includes(o.id)) continue;
    if (o.total && m.length >= o.total || o.some && t >= o.some) continue;
    let { nasce, volta, nome, id } = o; if (rapido && o.id === 'barao') nasce = 720;
    if (o.id === 'dragao') {
      const an = m.some(e => e.DragonType === 'Elder'); if (rapido ? t >= 900 || m.length >= 2 || an : alma || an) { nome = 'Dragão Ancião'; id = 'anciao'; volta = 360; }
      if (rapido && id === 'anciao') { const e = m.filter(e => e.DragonType === 'Elder').pop(); l.push({ id, nome, falta: Math.max(0, (e ? e.EventTime + 360 : 900) - t) }); continue; }
    }
    const em = u && volta ? u.EventTime + volta : nasce;
    l.push({ id, nome, falta: Math.max(0, em - t) });
  }
  if (!rapido) { const p = INICIO.find(x => x[2] > t); if (p) l.push({ id: p[0], nome: p[1], falta: p[2] - t, inicio: true }); }
  for (const e of evs) if (e.EventName === 'InhibKilled') { const f = e.EventTime + 300 - t; if (f > 0) l.push({ id: 'inibidor', nome: 'Inibidor ' + (/T1|Order/i.test(e.InhibKilled || '') ? 'azul' : 'vermelho'), falta: f }); }
  for (const [ev, id, nome, dura, elder] of [['BaronKill', 'barao', 'Efeito do Barão', 180], ['DragonKill', 'anciao', 'Efeito do Ancião', 150, true]]) { // quanto falta para acabar, e a quem pertence
    const u = evs.filter(e => e.EventName === ev && (!elder || e.DragonType === 'Elder')).pop(), de = u && equipaDe(u.KillerName), f = u ? u.EventTime + dura - t : 0; if (de && f > 0) l.push({ id, nome, falta: f, efeito: de });
  }
  return l.sort((a, b) => a.falta - b.falta);
}
// Quem está a jogar junto: dois da mesma equipa que estiveram do mesmo lado em pelo menos dois dos jogos recentes.
function juntos(l) { // l: [{ equipa, jogos: [[id, equipa]] }]; devolve o número do grupo de cada um, ou 0
  const g = l.map((_, i) => i), raiz = i => g[i] === i ? i : raiz(g[i]);
  for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) if (l[a].equipa === l[b].equipa) { const m = new Map(l[a].jogos); if (l[b].jogos.filter(([id, e]) => m.get(id) === e).length >= 2) g[raiz(b)] = raiz(a); }
  const n = {}; let c = 0; for (let i = 0; i < l.length; i++) (n[raiz(i)] ||= []).push(i);
  const r = l.map(() => 0); for (const x of Object.values(n)) if (x.length > 1) { c++; for (const i of x) r[i] = c; } return r;
}
// Diferença de ouro entre as equipas em cada minuto, do ponto de vista da equipa indicada (100 ou 200).
function ouroTempo(j, equipa) {
  const l = ((j && j.frames) || []).map(f => Object.entries(f.participantFrames || {}).reduce((s, [k, p]) => s + ((p.participantId || +k) <= 5 ? 1 : -1) * (p.totalGold || 0), 0));
  return l.length > 4 ? l.map(x => equipa === 200 ? -x : x) : null;
}
function aoVivo(v, dados, plano) {
  const t = v.gameData.gameTime, idp = p => p.riotId || p.summonerName, porChave = Object.fromEntries(dados.campeoes.map(c => [c.chave.toLowerCase(), c]));
  const meuId = v.activePlayer.riotId || v.activePlayer.summonerName;
  const js = v.allPlayers.map(p => {
    const c = porChave[String(p.rawChampionName || '').split('_').pop().toLowerCase()] || dados.campeoes.find(x => x.nome === p.championName);
    const itens = (p.items || []).map(i => i.itemID).filter(Boolean);
    return { id: idp(p), nome: p.riotIdGameName || p.summonerName, tag: p.riotIdTagLine || '', bot: !!p.isBot, campeao: c ? c.id : 0, equipa: p.team, rota: p.position || '', nivel: p.level, morto: !!p.isDead, k: p.scores.kills, d: p.scores.deaths, a: p.scores.assists, cs: p.scores.creepScore, visao: Math.round(p.scores.wardScore || 0), itens, valor: (p.items || []).reduce((s, i) => s + ((dados.itens[i.itemID] || {}).ouro || 0) * (i.count || 1), 0) };
  });
  const eu = js.find(p => p.id === meuId) || js[0], soma = (e, f) => js.filter(p => p.equipa === e).reduce((s, p) => s + f(p), 0), outro = eu.equipa === 'ORDER' ? 'CHAOS' : 'ORDER';
  const nomeEq = n => (js.find(p => p.nome === n || p.id === n) || {}).equipa, ouro = Math.floor(v.activePlayer.currentGold || 0), kE = soma(eu.equipa, p => p.k);
  let prox = null;
  for (const i of plano || []) if (!eu.itens.includes(i) && dados.itens[i]) { // desconta componentes que já tem
    const tem = [...eu.itens]; const desc = x => { let s = 0; for (const c of (dados.itens[x] || {}).de || []) { const k = tem.indexOf(c); if (k >= 0) { tem.splice(k, 1); s += dados.itens[c].ouro; } else s += desc(c); } return s; };
    const custa = dados.itens[i].ouro - desc(i); prox = { id: i, falta: Math.max(0, custa - ouro), parte: Math.min(1, ouro / Math.max(1, custa)) }; break;
  }
  const sr = v.gameData.mapNumber === 11 && RIFT.includes(v.gameData.gameMode), evs = (v.events && v.events.Events) || [], dr = dragoes(evs, nomeEq);
  const rival = eu.rota && js.find(p => p.equipa !== eu.equipa && p.rota === eu.rota);
  const ab = v.activePlayer.abilities || {}, sk = Object.fromEntries(['Q', 'W', 'E', 'R'].map(k => [k, (ab[k] || {}).abilityLevel || 0]));
  return { t, modo: v.gameData.gameMode, sr, sk, eu: { ...eu, ouro, csm: eu.cs / Math.max(1, t / 60), part: kE ? Math.round((eu.k + eu.a) / kE * 100) : 0 }, jogadores: js, difItens: soma(eu.equipa, p => p.valor) - soma(outro, p => p.valor), abates: [kE, soma(outro, p => p.k)], dragoes: sr ? [dr[eu.equipa] || 0, dr[outro] || 0] : null, rival: rival ? { campeao: rival.campeao, dif: eu.valor - rival.valor, cs: eu.cs - rival.cs } : null, objetivos: sr ? objetivos(t, evs, nomeEq, v.gameData.gameMode).map(o => o.efeito ? { ...o, efeito: o.efeito === eu.equipa ? 'nosso' : 'deles' } : o) : [], prox };
}
// Só a ordem fixa da build: a Riot não deixa que uma app decida pela pessoa durante o jogo.
function habilidade(h) {
  if (!h.max.length && !h.ordem.length) return null;
  return { max: h.max, ordem: h.ordem };
}
module.exports = { notas, equipas, habilidade, participante, doHistorico, medias, porCampeao, etiquetas, resumo, builds, aoVivo, objetivos, ouroTempo, juntos };
