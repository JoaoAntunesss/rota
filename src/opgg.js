// Builds por campeão, do servidor público do OP.GG. Pede só o que a pessoa abre e guarda 12 horas.
// Condições do OP.GG: citar a fonte e não abusar dos pedidos.
const fs = require('fs'), path = require('path');
const URL_ = process.env.ROTA_OPGG || 'https://mcp-api.op.gg/mcp', VALE = 12 * 36e5;
const LANE = { TOP: 'top', JUNGLE: 'jungle', MIDDLE: 'mid', BOTTOM: 'adc', UTILITY: 'support' }, DE = Object.fromEntries(Object.entries(LANE).map(([a, b]) => [b, a]));
const ELOS = ['emerald_plus', 'all', 'iron', 'bronze', 'silver', 'gold', 'platinum', 'emerald', 'diamond', 'diamond_plus', 'master', 'master_plus', 'grandmaster', 'challenger'];

// A resposta vem em texto: linhas "class Nome: campo,campo" e depois Nome(valor,valor,[...]).
function ler(t) {
  try { return JSON.parse(t); } catch {}
  const cl = {}, l = t.split('\n'); let i = 0;
  for (; i < l.length; i++) { const m = /^\s*class\s+(\w+)\s*:\s*(.*)$/.exec(l[i]); if (m) cl[m[1]] = m[2].split(',').map(x => x.trim()); else if (l[i].trim()) break; }
  const s = l.slice(i).join('\n'), re = /\s*(?:("(?:[^"\\]|\\.)*")|(-?\d+(?:\.\d+)?(?:e[+-]?\d+)?)|([A-Za-z_]\w*)|([()[\],]))/iy, tk = []; let m;
  while ((m = re.exec(s))) tk.push(m[1] !== undefined ? { v: JSON.parse(m[1]) } : m[2] !== undefined ? { v: +m[2] } : m[3] ? { id: m[3] } : { s: m[4] });
  let p = 0; const ate = f => { const a = []; while (p < tk.length && tk[p].s !== f) { if (tk[p].s === ',') { p++; continue; } a.push(val()); } p++; return a; };
  function val() {
    const k = tk[p++]; if (!k) throw new Error('resposta cortada'); if ('v' in k) return k.v; if (k.s === '[') return ate(']');
    if (k.id) { if (tk[p] && tk[p].s === '(') { p++; const a = ate(')'), c = cl[k.id]; return c ? Object.fromEntries(c.map((n, j) => [n, a[j] ?? null])) : a; } return { true: true, false: false }[k.id.toLowerCase()] ?? (/^(null|none)$/i.test(k.id) ? null : k.id); }
    throw new Error('resposta inesperada');
  }
  return val();
}
let vez = Promise.resolve(), n = 0;
function chamar(nome, args) { // um pedido de cada vez
  const f = async () => {
    const r = await fetch(URL_, { method: 'POST', signal: AbortSignal.timeout(12000), headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: ++n, method: 'tools/call', params: { name: nome, arguments: { ...args, client_app: 'AWRunes/0.10 (awdigital.pt)' } } }) });
    if (!r.ok) throw Object.assign(new Error('O OP.GG respondeu ' + r.status), { rede: true });
    let t = await r.text(); if (/^\s*(event|data|id):/.test(t)) t = t.split('\n').filter(x => x.startsWith('data:')).pop().slice(5);
    const j = JSON.parse(t); if (j.error) throw new Error(j.error.message); const c = ((j.result || {}).content || [])[0] || {}; if (j.result.isError) throw new Error(String(c.text).slice(0, 160)); return ler(c.text || '');
  };
  const p = vez.then(f, f); vez = p.catch(() => {}); return p;
}
const CAMPOS = ['data.summary.average_stats.{play,win_rate,pick_rate,ban_rate,tier,rank}', 'data.summary.positions[].name', 'data.summary.positions[].stats.{play,win_rate,pick_rate,role_rate,ban_rate}', 'data.summary.positions[].stats.tier_data.{tier,rank}',
  'data.strong_counters[].{champion_id,play,win}', 'data.weak_counters[].{champion_id,play,win}', ...['core_items', 'boots', 'starter_items', 'summoner_spells', 'skill_masteries'].map(k => `data.${k}.{ids[],pick_rate,play,win}`), ...['fourth', 'fifth', 'sixth'].map(k => `data.${k}_items[].{ids[],pick_rate,play,win}`),
  'data.runes.{primary_page_id,primary_rune_ids[],secondary_page_id,secondary_rune_ids[],stat_mod_ids[],pick_rate,play,win}', 'data.skills.{order[],pick_rate,play,win}'];
const nomes = c => { const s = c.nomeEn.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/&.*$/, '').trim(), u = x => x.replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, ''); return [...new Set([u(s.replace(/['.]/g, '')), u(s), c.chave.toUpperCase(), c.chave.replace(/([a-z])([A-Z])/g, '$1_$2').toUpperCase()])]; };
const um = o => Array.isArray(o) ? o[0] : o, par = o => { o = um(o); return o && o.ids && o.ids.length ? { ids: o.ids, n: o.play || 0, v: o.win || 0, pr: o.pick_rate ?? null } : null; };
const lista = a => (a || []).filter(o => o && o.ids && o.ids[0]).map(o => ({ id: o.ids[0], n: o.play || 0, v: o.win || 0, pr: o.pick_rate ?? null }));
function arrumar(d, lane, rota) { // rota: 'ARAM', quando não há rotas
  const ps = (d.summary && d.summary.positions) || [], pos = ps.find(p => String(p.name).toLowerCase() === lane), s = (pos && pos.stats) || (d.summary && d.summary.average_stats) || {}, r = um(d.runes), sk = um(d.skills), mx = par(d.skill_masteries);
  const duelo = a => (a || []).filter(c => c && c.play >= 30).map(c => ({ id: c.champion_id, n: c.play, v: c.win })).slice(0, 5);
  const runas = r && r.primary_rune_ids ? [...r.primary_rune_ids, ...(r.secondary_rune_ids || []), ...(r.stat_mod_ids || [])] : [];
  return { rota: rota || DE[lane], jogos: s.play || 0, wr: s.win_rate ?? null, pr: s.pick_rate ?? null, br: s.ban_rate ?? null, tier: (s.tier_data || s).tier ?? null,
    rotas: ps.map(p => ({ rota: DE[String(p.name).toLowerCase()], parte: (p.stats || {}).role_rate || 0 })).filter(p => p.rota).sort((a, b) => b.parte - a.parte),
    core: par(d.core_items), botas: par(d.boots), inicio: par(d.starter_items), feiticos: par(d.summoner_spells), depois: [lista(d.fourth_items), lista(d.fifth_items), lista(d.sixth_items)],
    runas: runas.length === 9 ? { estilo: r.primary_page_id, segundo: r.secondary_page_id, runas, n: r.play || 0, v: r.win || 0, pr: r.pick_rate ?? null } : null,
    ordem: (sk && sk.order) || [], max: mx ? mx.ids : [], fortes: duelo(d.strong_counters), fracos: duelo(d.weak_counters) };
}
class Builds {
  constructor(pasta) { this.f = path.join(pasta, 'builds.json'); try { this.c = JSON.parse(fs.readFileSync(this.f, 'utf8')); } catch { this.c = {}; } this.voo = {}; }
  tem(k, patch, velho) { const x = this.c[k]; return x && x.d && (velho || (x.patch === patch && Date.now() - x.q < VALE)) ? x.d : null; }
  por(k, d, patch) { this.c[k] = { q: Date.now(), patch, d }; const ks = Object.keys(this.c).sort((a, b) => this.c[b].q - this.c[a].q).slice(0, 500); this.c = Object.fromEntries(ks.map(x => [x, this.c[x]])); try { fs.writeFileSync(this.f, JSON.stringify(this.c)); } catch {} return d; }
  async buscar(k, patch, f) {
    const g = this.tem(k, patch); if (g) return g;
    return this.voo[k] ||= f().then(d => this.por(k, d, patch)).catch(e => { const v = this.tem(k, patch, true); if (v) return { ...v, antigo: true }; throw e; }).finally(() => delete this.voo[k]);
  }
  chave(c, rota, elo) { return ['2', c.id, rota, elo].join(); } // 2: já com a percentagem de uso
  guardado(c, rota, elo, patch) { if (rota === 'ARAM') elo = 'all'; return this.tem(this.chave(c, rota, elo), patch); }
  campeao(c, rota, elo, patch) {
    const aram = rota === 'ARAM'; if (aram) elo = 'all'; else if (!ELOS.includes(elo)) elo = 'emerald_plus';
    return this.buscar(this.chave(c, rota, elo), patch, async () => {
      let erro; const certo = this.c.nomes && this.c.nomes.d && this.c.nomes.d[c.id];
      for (const nome of certo ? [certo] : nomes(c)) try { const r = await chamar('lol_get_champion_analysis', aram ? { champion: nome, position: 'mid', game_mode: 'aram', desired_output_fields: CAMPOS.filter(x => !x.includes('counters')) } : { champion: nome, position: LANE[rota], game_mode: 'ranked', tier: elo, desired_output_fields: CAMPOS }), d = arrumar(r.data || {}, LANE[rota], aram && 'ARAM'); if (!d.jogos && !d.runas) throw new Error('sem dados'); this.por('nomes', { ...((this.c.nomes || {}).d || {}), [c.id]: nome }, 'x'); this.c.nomes.q = 9e15; return d; } catch (e) { erro = e; if (e.rede || e.name === 'TimeoutError' || e instanceof TypeError) break; }
      throw erro;
    });
  }
  melhores(rota, patch, porNome) {
    const l = LANE[rota]; return this.buscar('rota,' + rota, patch, async () => { const r = await chamar('lol_list_lane_meta_champions', { position: l, desired_output_fields: [`data.positions.${l}[].{champion,play,win,role_rate}`] });
      const x = (((r.data || {}).positions || {})[l] || []).map(q => ({ id: porNome(q.champion), n: q.play, v: q.win, parte: q.role_rate })).filter(q => q.id && q.n >= 500 && q.v); if (!x.length) throw new Error('sem dados'); return x.sort((a, b) => b.v / b.n - a.v / a.n); });
  }
}
module.exports = { Builds, ler, arrumar, nomes, ELOS };
