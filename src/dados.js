// Dados estáticos do jogo (Data Dragon): campeões, itens, runas e feitiços.
const fs = require('fs'), path = require('path');
const BASE = process.env.ROTA_DD || 'https://ddragon.leagueoflegends.com';
const FORMATO = 2; // muda quando se passa a guardar mais campos
const GUARDADOS = path.join(__dirname, '..', 'dados');

function resumir(versao, champ, item, runas, feit) {
  const campeoes = Object.values(champ.data).map(c => ({ id: +c.key, chave: c.id, nome: c.name, tags: c.tags, ad: c.info.attack, ap: c.info.magic })).sort((a, b) => a.nome.localeCompare(b.nome));
  const itens = {};
  for (const [id, i] of Object.entries(item.data)) itens[id] = { nome: i.name, ouro: i.gold.total, de: (i.from || []).map(Number), final: !i.into && i.gold.total >= 2000, botas: (i.tags || []).includes('Boots'), loja: !!(i.gold.purchasable && i.inStore !== false && !i.requiredAlly && !i.requiredChampion && i.maps && (i.maps[11] || i.maps[12]) && +id < 10000) };
  const estilos = runas.map(s => ({ id: s.id, nome: s.name, img: s.icon, filas: s.slots.map(f => f.runes.map(r => ({ id: r.id, nome: r.name, img: r.icon }))) }));
  const feiticos = {};
  for (const f of Object.values(feit.data)) feiticos[f.key] = { nome: f.name, img: f.id };
  return { f: FORMATO, versao, campeoes, itens, estilos, feiticos };
}
async function json(url) { const r = await fetch(url, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(r.status + ' ' + url); return r.json(); }

async function carregar(pasta, lingua) {
  const local = () => {
    const f = path.join(pasta, `dados-${lingua}.json`);
    for (const p of [f, path.join(GUARDADOS, `${lingua}.json`)]) try { const d = JSON.parse(fs.readFileSync(p, 'utf8')); if (d.f === FORMATO) return d; } catch {}
    return null;
  };
  let d = local();
  try {
    const [v] = await json(BASE + '/api/versions.json');
    if (!d || d.versao !== v) {
      const u = `${BASE}/cdn/${v}/data/${lingua}/`;
      const p = await Promise.all(['champion', 'item', 'runesReforged', 'summoner'].map(n => json(u + n + '.json')));
      d = resumir(v, ...p);
      fs.mkdirSync(pasta, { recursive: true });
      fs.writeFileSync(path.join(pasta, `dados-${lingua}.json`), JSON.stringify(d));
    }
  } catch (e) { if (!d) throw e; }
  return { ...d, cdn: `${BASE}/cdn/${d.versao}/img/`, runasCdn: `${BASE}/cdn/img/` };
}
module.exports = { carregar, resumir };
