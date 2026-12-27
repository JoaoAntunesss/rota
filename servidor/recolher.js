// Junta jogos de todos os ranks com a chave da AW, guardada como segredo, e escreve só totais.
// Uso: RIOT_KEY=... node servidor/recolher.js <pasta do estado> <pasta de saída> [minutos]
const fs = require('fs'), path = require('path'), { Riot, resumoPublico, TIERS } = require('../src/riot.js'), { carregar } = require('../src/dados.js');
const [, , ESTADO, SAIDA, MIN = '25'] = process.argv, REGIOES = (process.env.REGIOES || 'EUW').split(',');
const dorme = ms => new Promise(r => setTimeout(r, ms));
async function correr() {
  const chave = process.env.RIOT_KEY || ''; if (!ESTADO || !SAIDA) throw new Error('Faltam as pastas.'); if (!chave) throw new Error('Falta o segredo RIOT_KEY.');
  fs.mkdirSync(ESTADO, { recursive: true }); fs.mkdirSync(SAIDA, { recursive: true }); const dados = await carregar(ESTADO, 'en_GB'), fim = Date.now() + +MIN * 60000;
  const nDe = t => { try { return JSON.parse(fs.readFileSync(path.join(ESTADO, `amostra-${t.toLowerCase()}.json`), 'utf8')).n; } catch { return 0; } };
  const ordem = TIERS.map(t => [t, nDe(t)]).sort((a, b) => a[1] - b[1]).map(x => x[0]); let recusada = false; // primeiro os ranks com menos jogos
  for (const [i, t] of ordem.entries()) {
    const ate = Date.now() + (fim - Date.now()) / (ordem.length - i), regiao = REGIOES[Math.floor(Math.random() * REGIOES.length)], r = new Riot(ESTADO, null, { pode: () => true, tier: () => t, regiao: async () => regiao, aviso() {} }); const p = r.por(chave); if (p.erro) throw new Error('A RIOT_KEY não tem a forma de uma chave da Riot.');
    while (Date.now() < ate) { const ms = await r.passo(); if (r.estado === 'invalida') { recusada = true; break; } if (r.estado === 'pausa') break; await dorme(Math.min(ms, Math.max(0, ate - Date.now()))); }
    r.gravar(); if (recusada) break; const a = r.a || { n: 0 }; console.log(`${t}: ${a.n} jogos, patch ${a.patch || '-'}, ${regiao}`); if (a.n) { const f = path.join(SAIDA, t.toLowerCase() + '.json'); fs.writeFileSync(f + '.tmp', JSON.stringify(resumoPublico(a, dados.itens))); fs.renameSync(f + '.tmp', f); }
  }
  if (recusada) throw new Error('A Riot recusou a chave. Vê se acabou o prazo.');
}
correr().catch(e => { console.error(e.message); process.exitCode = 1; });
