// Amostra de jogos do rank da pessoa, com a chave pessoal dela na API da Riot.
// Lê devagar, nunca durante uma partida, e guarda só somas por rota e por campeão: nem nomes nem contas.
const fs = require('fs'), path = require('path');
const ZONA = { EUW: ['euw1', 'europe'], EUNE: ['eun1', 'europe'], TR: ['tr1', 'europe'], RU: ['ru', 'europe'], ME: ['me1', 'europe'], NA: ['na1', 'americas'], BR: ['br1', 'americas'], LAN: ['la1', 'americas'], LAS: ['la2', 'americas'], KR: ['kr', 'asia'], JP: ['jp1', 'asia'], OCE: ['oc1', 'sea'], SG: ['sg2', 'sea'], TW: ['tw2', 'sea'], VN: ['vn2', 'sea'] };
const TIERS = ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND', 'MASTER', 'GRANDMASTER', 'CHALLENGER'], DIV = ['I', 'II', 'III', 'IV'];
const ROTAS = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'], RITMO = +process.env.ROTA_RITMO || 2600, MAX_DIA = +process.env.ROTA_MAX_DIA || 600, MAX = 3000; // cerca de 45 pedidos em cada 2 minutos; a Riot deixa 100
const EPICO = l => l[Math.floor(Math.random() * l.length)], versaoDe = v => String(v || '').split('.').slice(0, 2).join('.'), maior = (a, b) => { const [x, y] = [a, b].map(v => v.split('.').map(Number)); return x[0] - y[0] || x[1] - y[1]; };
const RX = /^RGAPI-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const S = require('./selva.js');
const vazia = (tier, patch = '') => ({ tier, patch, n: 0, vistos: [], medias: {}, builds: {}, selva: {}, dia: '', hoje: 0 });
// Junta uma partida às somas. Devolve false se não servir.
function juntar(a, m) {
  const i = m && m.info; if (!i || i.queueId !== 420 || !Array.isArray(i.participants) || i.participants.length !== 10 || i.gameDuration < 600) return false;
  const v = versaoDe(i.gameVersion); if (!v) return false; if (a.patch && a.patch !== v) { if (maior(v, a.patch) < 0) return false; Object.assign(a, { n: 0, medias: {}, builds: {}, vistos: [] }); } a.patch = v;
  const min = i.gameDuration / 60;
  for (const p of i.participants) {
    const r = p.teamPosition; if (!ROTAS.includes(r)) continue; const s = a.medias[r] ||= { n: 0, csm: 0, visaom: 0, danom: 0, ourom: 0, d: 0, ka: 0 };
    s.n++; s.csm += (p.totalMinionsKilled + p.neutralMinionsKilled) / min; s.visaom += p.visionScore / min; s.danom += p.totalDamageDealtToChampions / min; s.ourom += p.goldEarned / min; s.d += p.deaths; s.ka += p.kills + p.assists;
    const [e1, e2] = (p.perks && p.perks.styles) || [], sp = (p.perks && p.perks.statPerks) || {}; if (!e1 || !e2) continue;
    const ru = [...e1.selections.map(x => x.perk), ...e2.selections.map(x => x.perk), sp.offense, sp.flex, sp.defense]; if (ru.length !== 9 || !ru.every(Boolean)) continue;
    const c = a.builds[p.championId + ',' + r] ||= { n: 0, v: 0, r: {} }; c.n++; if (p.win) c.v++;
    const k = [ru[0], e1.style, e2.style].join(), b = c.r[k] ||= { n: 0, v: 0, p: {}, i: {}, f: {} }; b.n++; if (p.win) b.v++;
    const mais = (o, x) => { o[x] = (o[x] || 0) + 1; }; mais(b.p, ru.join()); mais(b.f, [p.summoner1Id, p.summoner2Id].sort((x, y) => x - y).join()); for (const x of new Set([0, 1, 2, 3, 4, 5].map(n => p['item' + n]).filter(Boolean))) mais(b.i, x);
  }
  a.n++; return true;
}
const top = o => Object.entries(o).sort((a, b) => b[1] - a[1]).map(x => x[0]);
// As builds mais jogadas de um campeão numa rota, com pelo menos 20 jogos na amostra.
function buildsDe(a, id, rota, itens) {
  const c = a && a.builds[id + ',' + rota]; if (!c || c.n < 20) return [];
  return Object.entries(c.r).filter(([, b]) => b.n >= 5 && b.n / c.n >= .08).sort((x, y) => y[1].n - x[1].n).slice(0, 4).map(([k, b]) => {
    const [, estilo, segundo] = k.split(',').map(Number), it = top(b.i).map(Number).filter(i => itens[i]), bt = it.find(i => itens[i].botas && itens[i].ouro > 300), f = it.filter(i => itens[i].final && !itens[i].botas);
    return { runa: { estilo, segundo, runas: top(b.p)[0].split(',').map(Number) }, feiticos: top(b.f)[0].split(',').map(Number), plano: [f[0], bt, ...f.slice(1, 5)].filter(Boolean), extra: f.slice(5, 11), n: b.n, v: b.v, uso: b.n / c.n };
  });
}
function mediaDe(a, rota) { const s = a && a.medias[rota]; if (!s || s.n < 100) return null; const o = { n: s.n }; for (const k of ['csm', 'visaom', 'danom', 'ourom', 'd', 'ka']) o[k] = s[k] / s.n; return o; }

// O que se publica de uma amostra: médias e builds já feitas. Sem jogos, sem contas.
function resumoPublico(a, itens) {
  const r = (v, c = 3) => Math.round(v * 10 ** c) / 10 ** c, medias = {}, builds = {}; for (const k of ROTAS) { const m = mediaDe(a, k); if (m) medias[k] = Object.fromEntries(Object.entries(m).map(([x, v]) => [x, r(v)])); }
  for (const k of Object.keys(a.builds)) { const [id, rota] = k.split(','), l = buildsDe(a, +id, rota, itens); if (l.length) builds[k] = l.map(b => ({ ...b, uso: r(b.uso) })); }
  return { v: 1, tier: a.tier, patch: a.patch, n: a.n, quando: new Date().toISOString().slice(0, 10), medias, builds, selva: S.limpar(a.selva) };
}

class Riot {
  // cofre: { cifrar, decifrar } ou null; ctx: { pode, tier, regiao, aviso }
  constructor(pasta, cofre, ctx) { this.pasta = pasta; this.cofre = cofre; this.ctx = ctx; this.fila = []; this.linhas = []; this.jogadores = []; this.estado = 'sem'; this.a = null; this.chave = ''; try { if (cofre) this.chave = cofre.decifrar(fs.readFileSync(this.fk())); } catch {} if (this.chave) this.estado = 'pronta'; }
  fk() { return path.join(this.pasta, 'riot.bin'); }
  fa(t) { return path.join(this.pasta, `amostra-${t.toLowerCase()}.json`); }
  resumo() { return { tem: !!this.chave, estado: this.estado, n: this.a ? this.a.n : 0, tier: this.a ? this.a.tier : '', patch: this.a ? this.a.patch : '' }; }
  por(t) {
    t = String(t || '').trim(); if (!RX.test(t)) return { erro: 'Isto não parece uma chave da Riot. Começa por RGAPI.' };
    this.chave = t; this.estado = 'pronta'; this.fila = []; this.jogadores = []; try { if (this.cofre) fs.writeFileSync(this.fk(), this.cofre.cifrar(t)); } catch {} return { guardada: !!this.cofre };
  }
  tirar() { this.chave = ''; this.estado = 'sem'; this.fila = []; this.jogadores = []; fs.rmSync(this.fk(), { force: true }); }
  apagar() { for (const t of TIERS) fs.rmSync(this.fa(t), { force: true }); this.a = null; this.fila = []; this.linhas = []; }
  abrir(t) { if (this.a && this.a.tier === t) return; this.gravar(); this.fila = []; this.linhas = []; this.jogadores = []; try { const x = JSON.parse(fs.readFileSync(this.fa(t), 'utf8')); this.a = { ...vazia(t), ...x }; } catch { this.a = vazia(t); } }
  gravar() { if (!this.a || !this.mudou) return; this.mudou = false; try { fs.writeFileSync(this.fa(this.a.tier) + '.tmp', JSON.stringify(this.a)); fs.renameSync(this.fa(this.a.tier) + '.tmp', this.fa(this.a.tier)); } catch {} }
  async pedir(host, caminho) {
    const base = process.env.ROTA_RIOT || `https://${host}.api.riotgames.com`, r = await fetch(base + caminho, { headers: { 'X-Riot-Token': this.chave }, signal: AbortSignal.timeout(12000) });
    if (r.ok) return r.json(); const e = new Error('Riot ' + r.status); e.codigo = r.status; e.espera = +r.headers.get('retry-after') || 0; throw e;
  }
  // Um pedido de cada vez. Devolve quanto esperar até ao próximo.
  async passo() {
    if (!this.chave || this.estado === 'invalida') return 5000; if (!this.ctx.pode()) return 5000;
    const t = TIERS.includes(this.ctx.tier()) ? this.ctx.tier() : 'GOLD'; this.abrir(t); const a = this.a, hoje = new Date().toISOString().slice(0, 10); if (a.dia !== hoje) { a.dia = hoje; a.hoje = 0; }
    if (a.hoje >= MAX_DIA || a.n >= MAX) { this.estado = 'pausa'; this.gravar(); return 6e5; }
    const z = ZONA[String(await this.ctx.regiao() || '').toUpperCase()]; if (!z) { this.estado = 'regiao'; return 15000; }
    const chave = this.chave;
    try {
      if (this.linhas.length) { const { id, js } = this.linhas.shift(), m = await this.pedir(z[1], `/lol/match/v5/matches/${encodeURIComponent(id)}/timeline`), fr = m && m.info && m.info.frames; if (chave !== this.chave || a !== this.a) return RITMO; for (const p of js) if (S.juntar(a.selva, p.c, S.ler(fr, p.i, p.eq), p.v, p.eq)) this.mudou = true; }
      else if (this.fila.length) { const id = this.fila.shift(), m = await this.pedir(z[1], '/lol/match/v5/matches/' + encodeURIComponent(id)); if (chave !== this.chave || a !== this.a) return RITMO; a.vistos = [...a.vistos, id].slice(-MAX - 500); a.hoje++; if (juntar(a, m)) { this.mudou = true; if (a.n % 2) { const js = m.info.participants.map((p, i) => ({ r: p.teamPosition, c: p.championId, i: p.participantId || i + 1, eq: p.teamId || (i < 5 ? 100 : 200), v: !!p.win })).filter(p => p.r === 'JUNGLE'); if (js.length) this.linhas.push({ id, js }); } // de duas em duas partidas vê também os caminhos da selva
        if (a.n % 10 === 0) { this.gravar(); this.ctx.aviso(); } } }
      else if (this.jogadores.length) { const u = this.jogadores.pop(), l = await this.pedir(z[1], `/lol/match/v5/matches/by-puuid/${encodeURIComponent(u)}/ids?queue=420&count=4&startTime=${Math.floor(Date.now() / 1000) - 10 * 86400}`); this.fila = (Array.isArray(l) ? l : []).filter(x => !a.vistos.includes(x)).slice(0, 2); }
      else { const alto = TIERS.indexOf(t) >= 7, l = alto ? (await this.pedir(z[0], `/lol/league/v4/${t.toLowerCase()}leagues/by-queue/RANKED_SOLO_5x5`)).entries : await this.pedir(z[0], `/lol/league/v4/entries/RANKED_SOLO_5x5/${t}/${EPICO(DIV)}?page=${1 + Math.floor(Math.random() * 8)}`); this.jogadores = (l || []).map(x => x.puuid).filter(Boolean).sort(() => Math.random() - .5).slice(0, 40); if (!this.jogadores.length) return 30000; }
      if (this.estado !== 'ok') { this.estado = 'ok'; this.ctx.aviso(); } return RITMO;
    } catch (e) {
      if (chave !== this.chave) return RITMO; if ([401, 403].includes(e.codigo)) { this.estado = 'invalida'; this.ctx.aviso(); return 5000; }
      if (e.codigo === 429) return Math.max(10, e.espera || 120) * 1000 + 1000; if (e.codigo === 404) return RITMO; this.estado = 'falha'; this.ctx.aviso(); return 60000;
    }
  }
  async ciclo() { let ms = 5000; try { ms = await this.passo(); } catch {} setTimeout(() => this.ciclo(), ms).unref?.(); }
}
module.exports = { TIERS, resumoPublico, Riot, juntar, buildsDe, mediaDe, vazia, ZONA };
