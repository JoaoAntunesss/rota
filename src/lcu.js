// Ligação ao cliente do LoL deste PC. Só fala com 127.0.0.1; a palavra-passe do lockfile nunca sai daqui.
const fs = require('fs'), path = require('path'), https = require('https');
const agente = new https.Agent({ rejectUnauthorized: false, keepAlive: true, maxSockets: 4 }); // certificado próprio do cliente, só para 127.0.0.1

function pedir(porta, caminho, { metodo = 'GET', corpo, chave, espera = 6000 } = {}) {
  return new Promise((ok, nao) => {
    const dados = corpo === undefined ? null : JSON.stringify(corpo);
    const r = https.request({ host: '127.0.0.1', port: porta, path: caminho, method: metodo, agent: agente, timeout: espera,
      headers: { Accept: 'application/json', ...(chave && { Authorization: 'Basic ' + Buffer.from('riot:' + chave).toString('base64') }), ...(dados && { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(dados) }) } }, res => {
      let t = ''; res.setEncoding('utf8'); res.on('data', d => t += d); res.on('error', nao);
      res.on('end', () => {
        let j = null; try { j = t ? JSON.parse(t) : null; } catch {}
        if (res.statusCode >= 200 && res.statusCode < 300) return ok(j);
        const e = new Error((j && j.message) || 'HTTP ' + res.statusCode); e.codigo = res.statusCode; nao(e);
      });
    });
    r.on('timeout', () => r.destroy(new Error('sem resposta'))); r.on('error', nao); if (dados) r.write(dados); r.end();
  });
}

function pastas(manual) {
  const l = []; if (process.env.ROTA_LOL) l.push(process.env.ROTA_LOL); if (manual) l.push(manual);
  try {
    const y = fs.readFileSync(path.join(process.env.ProgramData || 'C:\\ProgramData', 'Riot Games', 'Metadata', 'league_of_legends.live', 'league_of_legends.live.product_settings.yaml'), 'utf8');
    const m = y.match(/product_install_full_path:\s*"?([^"\r\n]+)"?/); if (m) l.push(m[1].trim());
  } catch {}
  for (const d of 'CDEFGH') l.push(`${d}:\\Riot Games\\League of Legends`, `${d}:\\Games\\League of Legends`, `${d}:\\Jogos\\Riot Games\\League of Legends`);
  return [...new Set(l)];
}

class LCU {
  constructor() { this.sessao = null; }
  procurar(manual) {
    for (const p of pastas(manual)) try {
      const [, , porta, chave] = fs.readFileSync(path.join(p, 'lockfile'), 'utf8').trim().split(':');
      if (porta && chave) { this.sessao = { porta: +porta, chave }; this.pasta = p; return true; }
    } catch {}
    this.sessao = null; return false;
  }
  p(caminho, op) { if (!this.sessao) return Promise.reject(new Error('O cliente do LoL não está aberto.')); return pedir(this.sessao.porta, caminho, { ...op, chave: this.sessao.chave }); }
  async tenta(caminho, vazio = null) { try { return await this.p(caminho); } catch { return vazio; } }

  eu() { return this.p('/lol-summoner/v1/current-summoner'); }
  fase() { return this.p('/lol-gameflow/v1/gameflow-phase'); }
  rank(puuid) { return this.tenta('/lol-ranked/v1/ranked-stats/' + encodeURIComponent(puuid)); }
  async historico(puuid, n = 20) { const h = await this.tenta(`/lol-match-history/v1/products/lol/${encodeURIComponent(puuid)}/matches?begIndex=0&endIndex=${n - 1}`); return (h && h.games && h.games.games) || []; }
  pessoa(puuid) { return this.tenta('/lol-summoner/v2/summoners/puuid/' + encodeURIComponent(puuid)); }
  // Modo leve do próprio cliente (Low Spec Mode). Não mexe na opção que o fecha: a Riot liga-a ao erro VAN 7003.
  async leve(sim) {
    const u = '/lol-settings/v1/local/lol-user-experience', a = await this.tenta(u); if (!a || !a.data) return null; if (!!a.data.potatoModeEnabled === sim) return false;
    await this.p(u, { metodo: 'PATCH', corpo: { schemaVersion: a.schemaVersion, data: { ...a.data, potatoModeEnabled: sim } } }); const d = await this.tenta(u); return !!(d && d.data && !!d.data.potatoModeEnabled === sim);
  }
  janela(como) { return this.sessao ? this.p('/riotclient/ux-' + como, { metodo: 'POST' }).then(() => true, () => false) : Promise.resolve(false); }
  jogo(id) { return this.tenta('/lol-match-history/v1/games/' + id); }
  async procurarJogador(nome, tag) { const r = await this.tenta(`/lol-summoner/v1/alias/lookup?gameName=${encodeURIComponent(nome)}&tagLine=${encodeURIComponent(tag)}`); return r && r.puuid; }
  runasRiot(campeao, posicao, mapa) { return this.tenta(`/lol-perks/v1/recommended-pages/champion/${campeao}/position/${posicao || 'NONE'}/map/${mapa || 11}`, []); }

  // Escreve numa página com o nosso prefixo. Nunca apaga páginas que não sejam nossas.
  async porRunas(nome, r) {
    const corpo = { name: ('AW Runes · ' + nome).slice(0, 25), primaryStyleId: r.estilo, subStyleId: r.segundo, selectedPerkIds: r.runas, current: true };
    const paginas = await this.p('/lol-perks/v1/pages');
    const nossa = paginas.find(p => p.isDeletable !== false && /^(AW Runes|Rota) · /.test(p.name));
    if (nossa) await this.p('/lol-perks/v1/pages/' + nossa.id, { metodo: 'DELETE' });
    else {
      const inv = await this.tenta('/lol-perks/v1/inventory');
      if (inv && paginas.filter(p => p.isDeletable !== false).length >= inv.ownedPageCount) throw new Error('Não tens nenhuma página de runas livre. Apaga uma no cliente e tenta outra vez.');
    }
    await this.p('/lol-perks/v1/pages', { metodo: 'POST', corpo });
  }
  porFeiticos([a, b]) { return this.p('/lol-champ-select/v1/session/my-selection', { metodo: 'PATCH', corpo: { spell1Id: a, spell2Id: b } }); }
  // Junta o nosso conjunto aos da pessoa; os dela ficam como estavam.
  async porItens(campeao, titulo, blocos) {
    const eu = await this.eu(), u = `/lol-item-sets/v1/item-sets/${eu.summonerId}/sets`, atual = await this.p(u);
    if (!atual || !Array.isArray(atual.itemSets)) throw new Error('O cliente não devolveu os teus conjuntos de itens.');
    const uid = 'rota-' + campeao;
    const nosso = { uid, title: titulo, type: 'custom', map: 'any', mode: 'any', sortrank: 0, startedFrom: 'blank', associatedChampions: [campeao], associatedMaps: [], preferredItemSlots: [],
      blocks: blocos.map(b => ({ type: b.nome, items: b.itens.map(i => ({ id: String(i), count: 1 })) })) };
    await this.p(u, { metodo: 'PUT', corpo: { ...atual, itemSets: [nosso, ...atual.itemSets.filter(s => s.uid !== uid)] } });
  }
}
// Dados que o próprio jogo publica no PC durante a partida.
const aoVivo = () => pedir(+(process.env.ROTA_VIVO || 2999), '/liveclientdata/allgamedata', { espera: 2500 });
module.exports = { LCU, aoVivo };
