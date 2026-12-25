const { app, BrowserWindow, ipcMain, globalShortcut, screen, Tray, Menu, dialog, shell, nativeImage } = require('electron');
const fs = require('fs'), path = require('path');
const { carregar } = require('./src/dados.js'), { LCU, aoVivo } = require('./src/lcu.js'), A = require('./src/analise.js'), { sugestao, rotaBase } = require('./src/base.js'), { Builds } = require('./src/opgg.js'), T = require('./src/tracker.js'), Ecra = require('./src/ecra.js'), { Atualizar } = require('./src/atualizar.js');
if (process.env.ROTA_PASTA) app.setPath('userData', process.env.ROTA_PASTA);
if (!app.requestSingleInstanceLock()) app.quit();
const PASTA = app.getPath('userData'), F = n => path.join(PASTA, n);
const ler = (n, d) => { try { return JSON.parse(fs.readFileSync(F(n), 'utf8')); } catch { return d; } };
const gravar = (n, v) => { fs.mkdirSync(PASTA, { recursive: true }); fs.writeFileSync(F(n) + '.tmp', JSON.stringify(v)); fs.renameSync(F(n) + '.tmp', F(n)); };
const CFG = { tema: 'aw', cor: '', imagem: '', lingua: 'en_GB', autoRunas: false, autoFeiticos: false, autoItens: false, atualiza: true, hud: true, quando: 'sempre', canto: 'esq', margem: 20, ecra: 0, leve: true, ritmo: 2, mini: false, ecraVisto: false, atalhos: { painel: 'Shift+Tab', janela: 'Control+X', mini: 'Control+Shift+M', hud: 'Control+Shift+H', canto: 'Control+Shift+K' }, opacidade: .9, escala: 1, blocos: { eu: true, objetivos: true, item: true, habilidade: true, sessao: true, equipas: false }, arranque: false, abreLol: true, avisouFecho: false, lol: '', elo: 'emerald_plus' };
let cfg = { ...CFG, ...ler('definicoes.json', {}) }; cfg.blocos = { ...CFG.blocos, ...cfg.blocos }; cfg.atalhos = { ...CFG.atalhos, ...cfg.atalhos }; if (cfg.atalhos.painel === 'Control+Shift+D') cfg.atalhos.painel = CFG.atalhos.painel;
if (cfg.leve) app.disableHardwareAcceleration(); // a placa gráfica fica toda para o jogo
let lps = ler('lp.json', {}); // LP depois de cada ranked, por conta
let jogos = ler('jogos.json', {}); // jogos já vistos, só neste PC
const builds = new Builds(PASTA), EN = Object.fromEntries(require('./dados/en_GB.json').campeoes.map(c => [c.id, c.nome]));
const liso = t => String(t).toLowerCase().replace(/&.*$/, '').replace(/[^a-z0-9]/g, ''), porNome = t => (dados.campeoes.find(c => liso(EN[c.id] || c.nome) === liso(t) || c.chave.toLowerCase() === liso(t)) || {}).id;
const elo = () => cfg.elo !== 'meu' ? cfg.elo : String((E.rank && E.rank.solo && E.rank.solo.tier !== 'NONE' && E.rank.solo.tier) || 'all').toLowerCase();
const lcu = new LCU(); let dados, janela, hud, quadro, tabuleiro, tinhaJanela = false, ecras = [], painelAberto = false, ultimoJogo = null;
const LOGIN = { name: 'Rota', args: ['--escondida'] };
// O Windows também deixa desligar isto no Gestor de Tarefas, por isso o que conta é o que ele diz.
const arranque = sim => {
  if (process.platform !== 'win32' || !app.isPackaged) return; app.setLoginItemSettings({ openAtLogin: false, name: 'pt.awdigital.rota' }); app.setLoginItemSettings({ ...LOGIN, openAtLogin: sim, enabled: sim });
};
const lerArranque = () => { if (process.platform === 'win32' && app.isPackaged) cfg.arranque = app.getLoginItemSettings(LOGIN).executableWillLaunchAtLogin; };
const E = { guardado: false, ligado: false, fase: 'None', eu: null, rank: null, historico: [], medias: null, campeoes: [], tracker: null, selecao: null, vivo: null, olheiro: {}, resumo: null, exemplo: false, aviso: '', ecra: null, nova: { estado: 'parado' }, app: app.getVersion() };
const nova = new Atualizar(PASTA, app.getVersion(), e => { E.nova = e; if (viva(janela)) janela.webContents.send('nova', e); });
const verNova = () => { if (cfg.atualiza && !naPartida && (app.isPackaged || process.env.ROTA_GH)) nova.procurar(); };

const enviar = () => {
  if (viva(janela)) janela.webContents.send('estado', { ...E, cfg, painel: painelAberto, ecras });
  if (viva(hud) || viva(quadro)) { const x = { vivo: E.vivo, olheiro: painelAberto ? E.olheiro : {}, exemplo: E.exemplo, painel: painelAberto, tracker: E.tracker && { sessao: E.tracker.sessao }, cfg: cfg.tema === 'meu' && painelAberto ? cfg : { ...cfg, imagem: '' } }; for (const j of [hud, quadro]) if (viva(j)) j.webContents.send('estado', x); }
};
const guardarCfg = () => gravar('definicoes.json', cfg);
const todosDe = c => Object.values(jogos).flat().filter(p => p.campeao === c && p.mapa === 11);

async function guia(id, rota, rapido) {
  const c = dados.campeoes.find(x => x.id === id); if (!c) return null; const livre = !rota; rota = rota || rotaBase(c);
  const cn = { ...c, nomeEn: EN[c.id] || c.nome }, el = elo(); let op = builds.guardado(cn, rota, el, dados.versao), falhaOp = '';
  if (!op && !rapido) try { op = await builds.campeao(cn, rota, el, dados.versao); } catch (e) { falhaOp = e.message; }
  if (op && livre && op.rotas[0] && op.rotas[0].rota !== rota && !rapido) return guia(id, op.rotas[0].rota); // a rota em que mais se joga
  const aram = rota === 'ARAM', vistos = aram ? [] : todosDe(id), meus = aram ? E.historico.filter(p => p.campeao === id && p.mapa === 12) : E.eu ? vistos.filter(p => p.puuid === E.eu.puuid) : [], base = sugestao(c, rota);
  let riot = []; if (E.ligado && !E.exemplo) { const r = await lcu.runasRiot(id, aram ? '' : rota, aram ? 12 : 11); if (Array.isArray(r)) riot = r.map(p => ({ estilo: p.primaryPerkStyleId, segundo: p.secondaryPerkStyleId, runas: (p.perks || []).map(x => x.id), feiticos: p.summonerSpellIds })).filter(p => p.runas.length === 9); }
  return { id, rota, base, riot, opgg: op, elo: el, falhaOp, porChegar: !op && !!rapido, vistos: A.builds(vistos, dados.itens), meus: A.builds(meus, dados.itens) };
}
function escolha(g) { // por ordem: OP.GG, as tuas (se já houver jogos), as da Riot, a base
  const o = g.opgg;
  if (o && o.runas) {
    const c = o.core ? o.core.ids : g.base.nucleo, b = o.botas ? o.botas.ids[0] : g.base.botas[0], p = [c[0], b, ...c.slice(1)];
    for (const l of o.depois) { const x = l.find(i => !p.includes(i.id)); if (x && p.length < 6) p.push(x.id); }
    const extra = [...new Set(o.depois.flat().map(i => i.id))].filter(i => !p.includes(i)).slice(0, 8);
    return { runa: { ...o.runas, fonte: 'OP.GG' }, feiticos: o.feiticos && o.feiticos.ids.length === 2 ? o.feiticos.ids : g.base.feiticos, plano: [...new Set(p)], extra: extra.length ? extra : g.base.depois, inicio: o.inicio ? o.inicio.ids : g.base.inicio, ordem: o.ordem, max: o.max };
  }
  const meu = g.meus.n >= 3 && g.meus.runas[0];
  const runa = meu ? { ...meu, fonte: 'as tuas' } : g.riot[0] ? { ...g.riot[0], fonte: 'sugeridas pela Riot' } : { ...g.base.runas[0], fonte: 'base por classe' };
  const f = (g.meus.n >= 3 && g.meus.feiticos) || (g.riot[0] && g.riot[0].feiticos && g.riot[0].feiticos.length === 2 && g.riot[0].feiticos) || g.base.feiticos;
  const it = g.vistos.n >= 5 ? g.vistos.itens.map(i => i.id) : [], fila = [...new Set([...it, ...g.base.nucleo, ...g.base.depois])];
  return { runa, feiticos: f, plano: [...fila.slice(0, 1), g.vistos.n >= 5 && g.vistos.botas[0] ? g.vistos.botas[0].id : g.base.botas[0], ...fila.slice(1, 5)], extra: fila.slice(5, 11), inicio: g.base.inicio, ordem: [], max: [] };
}
const nomeDe = id => (dados.campeoes.find(c => c.id === id) || { nome: '' }).nome;
async function importar(que, id, rota, runa) {
  if (E.exemplo) return { ok: false, msg: 'No modo de exemplo não há cliente para onde importar.' };
  if (!E.ligado) return { ok: false, msg: 'Abre primeiro o cliente do LoL.' };
  try {
    const g = await guia(id, rota), e = escolha(g);
    if (que === 'runas') await lcu.porRunas(nomeDe(id), runa || e.runa);
    if (que === 'feiticos') { if (E.fase !== 'ChampSelect') throw new Error('Os feitiços só dão para mudar na seleção de campeões.'); await lcu.porFeiticos(e.feiticos); }
    if (que === 'itens') await lcu.porItens(id, `Rota · ${nomeDe(id)}`, [{ nome: 'Início', itens: e.inicio }, { nome: 'Principais', itens: e.plano }, { nome: 'Conforme o jogo', itens: e.extra }, { nome: 'Botas', itens: g.base.botas }]);
    return { ok: true, msg: { runas: 'Runas postas no cliente.', feiticos: 'Feitiços postos na seleção.', itens: 'Itens postos na loja do jogo.' }[que] };
  } catch (e) { return { ok: false, msg: e.message }; }
}

// ---- ciclo ----
let mapaSel = 11, puuid = null, plano = [], habil = { ordem: [], max: [] }, autoFeito = 0, voltas = 0, partida = 0, naPartida = false;
async function carregarEu() {
  const eu = await lcu.eu(); puuid = eu.puuid;
  E.eu = { puuid, nome: eu.gameName || eu.displayName, tag: eu.tagLine || '', nivel: eu.summonerLevel, icone: eu.profileIconId };
  await atualizar();
}
function fazTracker() {
  const eu = E.eu.puuid, vis = new Set(E.historico.map(p => p.jogo)), velhos = Object.values(jogos).map(j => j.find(p => p.puuid === eu)).filter(p => p && !p.curto && !vis.has(p.jogo)), l = [...E.historico, ...velhos].sort((a, b) => b.quando - a.quando), lp = lps[eu] || [];
  E.tracker = { sessao: T.sessao(l, lp), serie: T.serie(l), lp: lp.slice(-40), rotas: T.porRota(l), campeoes: A.porCampeao(l).slice(0, 8), ...T.gente(jogos, eu) };
}
// Com o cliente fechado mostra-se a última conta, do que ficou neste PC.
function restaurar() { const u = ler('ultimo.json', null); if (!u || !u.eu) return; Object.assign(E, u, { guardado: true }); puuid = u.eu.puuid; fazTracker(); if (E.historico[0]) fazResumo(E.historico[0].jogo); }
async function atualizar() {
  E.guardado = false;
  const [r, h] = await Promise.all([lcu.rank(puuid), lcu.historico(puuid, 20)]);
  E.rank = r && r.queueMap ? { solo: r.queueMap.RANKED_SOLO_5x5, flex: r.queueMap.RANKED_FLEX_SR } : null;
  E.historico = A.doHistorico(h); { const sr = E.historico.filter(p => p.mapa === 11); E.medias = A.medias(sr.length ? sr : E.historico); } // o ARAM não entra nas médias E.campeoes = A.porCampeao(E.historico).slice(0, 6);
  const l0 = lps[puuid] || [], l1 = T.registarLP(l0, E.rank && E.rank.solo, E.historico); if (l1 !== l0) { lps[puuid] = l1; gravar('lp.json', lps); }
  fazTracker(); enviar();
  let novos = 0; // detalhe de cada jogo, devagar e uma vez só
  for (const p of E.historico) if (p.mapa === 11 && !jogos[p.jogo]) {
    const j = await lcu.jogo(p.jogo); if (!j) continue;
    const id = Object.fromEntries((j.participantIdentities || []).map(i => [i.participantId, i.player || {}]));
    jogos[p.jogo] = (j.participants || []).map(x => ({ ...A.participante(j, x), nome: (id[x.participantId] || {}).gameName || '', tag: (id[x.participantId] || {}).tagLine || '', puuid: (id[x.participantId] || {}).puuid === puuid ? puuid : undefined })); novos++;
    await new Promise(r => setTimeout(r, 250));
  }
  gravar('ultimo.json', { eu: E.eu, rank: E.rank, historico: E.historico, medias: E.medias, campeoes: E.campeoes });
  if (novos) { const ks = Object.keys(jogos).sort((a, b) => b - a).slice(0, 400); jogos = Object.fromEntries(ks.map(k => [k, jogos[k]])); gravar('jogos.json', jogos); fazTracker(); }
  if (E.historico[0]) fazResumo(E.historico[0].jogo); enviar();
}
function fazResumo(id) { const i = E.historico.findIndex(p => p.jogo === id); if (i < 0) return null; const p = E.historico[i]; return E.resumo = { jogo: id, ...p, ...(A.resumo(p, E.historico.filter((_, k) => k !== i), jogos[id]) || {}) }; }

async function verSelecao() {
  const s = await lcu.tenta('/lol-champ-select/v1/session'); if (!s) { E.selecao = null; return; }
  const eu = (s.myTeam || []).find(p => p.cellId === s.localPlayerCellId) || {}, fixo = await lcu.tenta('/lol-champ-select/v1/current-champion', 0);
  const id = fixo || eu.championId || eu.championPickIntent || 0, rota = { top: 'TOP', jungle: 'JUNGLE', middle: 'MIDDLE', bottom: 'BOTTOM', utility: 'UTILITY' }[String(eu.assignedPosition || '').toLowerCase()] || (s.benchEnabled || mapaSel === 12 ? 'ARAM' : '');
  if (!E.selecao) { const g = await lcu.tenta('/lol-gameflow/v1/session'); mapaSel = (g && ((g.map && g.map.id) || (g.gameData && g.gameData.queue && g.gameData.queue.mapId))) || 11; }
  const lista = l => (l || []).map(p => p.championId || 0);
  E.selecao = { id, fixo: !!fixo, rota: mapaSel === 12 ? 'ARAM' : rota, mapa: mapaSel, equipa: lista(s.myTeam), outros: lista(s.theirTeam), aviso: E.selecao && E.selecao.id === id ? E.selecao.aviso : '' };
  if (fixo && autoFeito !== fixo && [11, 12].includes(mapaSel)) {
    autoFeito = fixo; const r = [];
    for (const [q, on] of [['runas', cfg.autoRunas], ['feiticos', cfg.autoFeiticos], ['itens', cfg.autoItens]]) if (on) r.push((await importar(q, fixo, E.selecao.rota)).msg);
    if (E.selecao) E.selecao.aviso = r.join(' ');
  }
}
async function olhar(js) { // rank e jogos recentes de quem o jogo mostra; quem está anónimo fica anónimo
  const minha = ++partida;
  for (const p of js) {
    if (minha !== partida) return; if (p.bot) continue;
    if (!p.tag) { E.olheiro[p.id] = { anonimo: true }; continue; }
    if (E.olheiro[p.id]) continue; const u = await lcu.procurarJogador(p.nome, p.tag); if (!u) { E.olheiro[p.id] = { falhou: true }; continue; }
    const [r, h] = await Promise.all([lcu.rank(u), lcu.historico(u, 10)]), l = A.doHistorico(h).filter(x => x.fila), q = r && r.queueMap && r.queueMap.RANKED_SOLO_5x5;
    E.olheiro[p.id] = { rank: q && q.tier && q.tier !== 'NONE' ? { tier: q.tier, div: q.division, lp: q.leaguePoints, v: q.wins, d: q.losses } : null, medias: A.medias(l), etiquetas: A.etiquetas(l, p.campeao), recentes: l.map(x => x.ganhou) };
    enviar(); await new Promise(r => setTimeout(r, 150));
  }
}
async function verVivo() {
  let v; try { v = await aoVivo(); } catch { return false; }
  if (!v || !v.activePlayer || v.activePlayer.error || !v.allPlayers || !v.allPlayers.length) return false;
  let r = A.aoVivo(v, dados, plano);
  if (!naPartida) { naPartida = true; nova.parar(); E.olheiro = {}; plano = []; habil = { ordem: [], max: [] }; (r.modo === 'CLASSIC' || r.modo === 'ARAM' || v.gameData.mapNumber === 12 ? guia(r.eu.campeao, v.gameData.mapNumber === 12 ? 'ARAM' : r.eu.rota) : Promise.resolve(null)).then(g => { if (g) { const e = escolha(g); plano = e.plano; habil = { ordem: e.ordem, max: e.max }; } }).catch(() => {}); olhar(r.jogadores).catch(() => {});
    if (cfg.leve && viva(janela)) { tinhaJanela = janela.isVisible() && !janela.isMinimized(); janela.destroy(); janela = null; } }
  E.vivo = { ...r, plano, habil: A.habilidade(habil), mediaCs: (E.medias && E.medias.csm) || 0 }; sincHud(); return true;
}
async function passo() {
  if (E.exemplo) return;
  if (naPartida && await verVivo()) { voltas = 0; return enviar(); } // em jogo só se lê a partida
  const antes = E.ligado; if (!lcu.sessao) lcu.procurar(cfg.lol);
  if (lcu.sessao) try { E.fase = await lcu.fase() || 'None'; E.ligado = true; if (!antes || !E.eu) { if (!antes && cfg.abreLol && !viva(janela) && !naPartida) abrir(true); await carregarEu(); verEcra().catch(() => {}); } }
  catch (e) { if (!e.codigo) { lcu.sessao = null; E.ligado = false; E.fase = 'None'; } } else E.ligado = false;
  if (E.ligado && E.fase === 'ChampSelect') await verSelecao(); else { E.selecao = null; autoFeito = 0; }
  const vivo = !naPartida && (!E.ligado || ['InProgress', 'GameStart', 'Reconnect'].includes(E.fase)) && await verVivo();
  if (!vivo && naPartida && (!['InProgress', 'Reconnect'].includes(E.fase) || ++voltas > 15)) { naPartida = false; partida++; E.vivo = null; painelAberto = false; sincHud(); if (tinhaJanela) { tinhaJanela = false; abrir(true); } if (E.ligado) for (const s of [8, 25, 60]) setTimeout(() => !E.exemplo && lcu.sessao && atualizar().catch(() => {}), s * 1000); }
  enviar();
}
async function ciclo() { try { await passo(); } catch (e) { E.aviso = e.message; } setTimeout(ciclo, naPartida ? cfg.ritmo * 1000 : E.fase === 'ChampSelect' ? 1000 : E.ligado ? 2500 : 4000); }

// ---- janelas ----
const pref = { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false };
const icone = path.join(__dirname, 'build', process.platform === 'win32' ? 'icon.ico' : 'icon.png'), viva = j => j && !j.isDestroyed();
function segura(j) { j.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; }); j.webContents.on('will-navigate', e => e.preventDefault()); }
// Fechar a janela liberta-a da memória; a app fica no tabuleiro.
function abrir(calada) {
  if (viva(janela)) { if (calada !== true) { janela.show(); janela.focus(); } return; }
  const g = ler('janela.json', {}), cabe = g.b && screen.getAllDisplays().some(d => g.b.x < d.bounds.x + d.bounds.width - 200 && g.b.x + g.b.width > d.bounds.x + 200 && g.b.y >= d.bounds.y - 10 && g.b.y < d.bounds.y + d.bounds.height - 100);
  janela = new BrowserWindow({ width: 1280, height: 800, ...(cabe ? g.b : {}), minWidth: 940, minHeight: 620, show: false, icon: icone, backgroundColor: '#0c0f17', titleBarStyle: 'hidden', titleBarOverlay: { color: '#00000000', symbolColor: '#8f9bb5', height: 44 }, webPreferences: pref });
  janela.loadFile('ui/index.html'); if (cabe && g.max) janela.maximize();
  janela.on('close', () => { gravar('janela.json', { b: janela.getNormalBounds(), max: janela.isMaximized() }); if (!cfg.avisouFecho && tabuleiro && process.platform === 'win32' && !app.saindo) { cfg.avisouFecho = true; guardarCfg(); tabuleiro.displayBalloon({ title: 'A Rota continua aberta', content: 'Está ao lado do relógio, à espera do LoL. Para a fechar, clica nela com o botão direito.', icon: nativeImage.createFromPath(icone) }); } });
  janela.once('ready-to-show', () => calada === true ? janela.showInactive() : janela.show()); segura(janela);
}
const ecra = () => screen.getAllDisplays().find(d => d.id === cfg.ecra) || screen.getPrimaryDisplay();
function sobre(ficheiro, bounds, opc) { // janela por cima do jogo: não recebe cliques nem teclas
  const j = new BrowserWindow({ ...bounds, show: false, transparent: true, frame: false, resizable: false, movable: false, focusable: false, skipTaskbar: true, hasShadow: false, icon: icone, webPreferences: { ...pref, backgroundThrottling: false } });
  j.setIgnoreMouseEvents(true); j.setAlwaysOnTop(true, 'screen-saver'); j.setVisibleOnAllWorkspaces(true); j.loadFile('ui/hud.html', opc); segura(j); j.setBounds(bounds); return j;
}
let alturaHud = 420;
function lugarHud() { // só do tamanho do que mostra
  const b = ecra().bounds, w = Math.ceil(244 * cfg.escala), h = Math.min(b.height, Math.ceil(alturaHud * cfg.escala) + 4), m = Math.round(b.height * cfg.margem / 100);
  return { x: cfg.canto.startsWith('dir') ? b.x + b.width - w - 8 : b.x + 8, y: Math.max(b.y, cfg.canto.endsWith('b') ? b.y + b.height - h - m : Math.min(b.y + m, b.y + b.height - h)), width: w, height: h };
}
const querHud = () => cfg.hud && !painelAberto && !!E.vivo && (cfg.quando === 'sempre' || !!E.vivo.eu.morto);
function sincHud() {
  if (presas !== !!E.vivo) atalhos();
  if (!E.vivo) { for (const j of [hud, quadro]) if (viva(j)) j.destroy(); hud = quadro = null; return; }
  if (querHud()) { if (!viva(hud)) { hud = sobre('hud', lugarHud()); hud.webContents.on('did-finish-load', () => { if (viva(hud) && querHud()) hud.showInactive(); }); } else { hud.setBounds(lugarHud()); if (!hud.isVisible()) hud.showInactive(); } } else if (viva(hud) && hud.isVisible()) hud.hide();
  if (painelAberto && !viva(quadro)) { const q = quadro = sobre('quadro', ecra().bounds, { query: { quadro: '1' } }); q.webContents.on('did-finish-load', () => viva(q) && q.showInactive()); } else if (!painelAberto && viva(quadro)) { quadro.destroy(); quadro = null; }
}
const alternarPainel = () => { if (!E.vivo) return; painelAberto = !painelAberto; sincHud(); enviar(); };
const alternarHud = () => { cfg.hud = !cfg.hud; guardarCfg(); sincHud(); enviar(); };
const alternarMini = () => { cfg.mini = !cfg.mini; if (!cfg.hud) cfg.hud = true; guardarCfg(); sincHud(); enviar(); };
const mudarCanto = () => { const l = ['esq', 'dir', 'dirb', 'esqb']; cfg.canto = l[(l.indexOf(cfg.canto) + 1) % 4]; guardarCfg(); sincHud(); enviar(); };
const alternarJanela = () => { if (viva(janela) && janela.isVisible() && janela.isFocused()) janela.close(); else abrir(); };
// As teclas do jogo só ficam presas durante uma partida; fora dela continuam livres para os outros programas.
const TECLAS = { janela: () => alternarJanela(), painel: alternarPainel, hud: alternarHud, mini: alternarMini, canto: mudarCanto }; let presas = false;
function atalhos() {
  globalShortcut.unregisterAll(); const mau = []; presas = !!E.vivo;
  for (const [k, f] of Object.entries(TECLAS)) { let ok = false; try { ok = globalShortcut.register(cfg.atalhos[k], f); } catch {} if (!ok) mau.push(k); }
  if (!presas) for (const k in TECLAS) if (!mau.includes(k)) globalShortcut.unregister(cfg.atalhos[k]);
  return mau;
}
// Um jogo em ecrã inteiro volta a pôr-se em primeiro; a sobreposição regressa ao topo sem lhe tirar o foco.
setInterval(() => { for (const j of [hud, quadro]) if (viva(j) && j.isVisible()) { j.setAlwaysOnTop(true, 'screen-saver'); j.moveTop(); } }, 1000);
const verEcra = async () => { E.ecra = Ecra.ver(lcu.pasta || cfg.lol); enviar(); };

ipcMain.handle('dados', () => dados);
ipcMain.handle('amostra', () => ({ vivo: require('./src/exemplo.js').fazer(dados, A).vivo, sessao: { recente: true, m: { vitorias: 3, n: 4 }, lp: 41 } })); // para a pré-visualização
ipcMain.handle('pronto', () => ({ ...E, cfg, painel: painelAberto, ecras }));
ipcMain.on('altura', (e, h) => { if (viva(hud) && e.sender === hud.webContents && h > 20 && h < 2000 && Math.abs(h - alturaHud) > 1) { alturaHud = h; hud.setBounds(lugarHud()); } });
ipcMain.handle('melhores', async (_, rota) => { try { return { l: await builds.melhores(String(rota), dados.versao, porNome) }; } catch { return { erro: true }; } });
ipcMain.handle('guia', async (_, id, rota, rapido) => { const g = await guia(+id, String(rota || ''), !!rapido); return g && { ...g, escolha: escolha(g) }; });
ipcMain.handle('importar', (_, que, id, rota, runa) => importar(String(que), +id, String(rota || ''), runa));
ipcMain.handle('relatorio', (_, id) => { const j = jogos[id]; return j ? j.map(p => ({ ...p, puuid: undefined, eu: !!(E.eu && p.puuid === E.eu.puuid) })) : null; });
ipcMain.handle('procurar', async (_, t) => {
  const [n, g] = String(t).split('#').map(x => x.trim()); if (!n || !g) return { erro: 'Escreve o Riot ID completo, com a tag. Por exemplo: Nome#EUW.' };
  if (E.exemplo) return { erro: 'No modo de exemplo não dá para procurar jogadores.' }; if (!E.ligado) return { erro: 'Abre o cliente do LoL para procurares jogadores.' };
  const u = await lcu.procurarJogador(n, g); if (!u) return { erro: 'Não encontrei esse jogador na tua região.' };
  const [s, r, h] = await Promise.all([lcu.tenta('/lol-summoner/v2/summoners/puuid/' + encodeURIComponent(u)), lcu.rank(u), lcu.historico(u, 20)]), l = A.doHistorico(h).filter(x => x.fila); // sem jogos personalizados: são privados
  return { nome: (s && s.gameName) || n, tag: (s && s.tagLine) || g, icone: s && s.profileIconId, rank: r && r.queueMap ? { solo: r.queueMap.RANKED_SOLO_5x5 } : null, medias: A.medias(l), campeoes: A.porCampeao(l).slice(0, 8) };
});
ipcMain.handle('resumo', (_, id) => { const r = fazResumo(id); enviar(); return r; });
ipcMain.handle('cfg', async (_, m) => {
  const lg = cfg.lingua, antigos = cfg.atalhos; for (const k of Object.keys(m)) if (k in CFG && typeof m[k] === typeof CFG[k]) cfg[k] = m[k];
  let mau = []; if ('atalhos' in m) { mau = atalhos(); if (mau.length) { cfg.atalhos = antigos; atalhos(); } } guardarCfg();
  if (cfg.lingua !== lg) { dados = await carregar(PASTA, cfg.lingua); for (const j of [janela, hud, quadro]) if (viva(j)) j.webContents.send('dados', dados); }
  if ('arranque' in m) { arranque(cfg.arranque); lerArranque(); }
  if ('lol' in m) lcu.sessao = null; sincHud(); enviar(); return { mau };
});
ipcMain.handle('imagem', async () => {
  const r = await dialog.showOpenDialog(janela, { title: 'Escolher imagem de fundo', filters: [{ name: 'Imagens', extensions: ['png', 'jpg', 'jpeg', 'webp'] }], properties: ['openFile'] }); if (r.canceled) return;
  const im = nativeImage.createFromPath(r.filePaths[0]); let b = im.isEmpty() ? null : (im.getSize().width > 2400 ? im.resize({ width: 2400 }) : im).toJPEG(86);
  if (!b) return { erro: 'Não consegui abrir essa imagem.' }; cfg.imagem = 'data:image/jpeg;base64,' + b.toString('base64'); cfg.tema = 'meu'; guardarCfg(); enviar();
});
ipcMain.handle('pasta', async () => { const r = await dialog.showOpenDialog(janela, { title: 'Pasta do League of Legends', properties: ['openDirectory'] }); if (!r.canceled) { cfg.lol = r.filePaths[0]; guardarCfg(); lcu.sessao = null; enviar(); } });
ipcMain.handle('exemplo', (_, sim) => {
  if (sim) { const x = require('./src/exemplo.js').fazer(dados, A); Object.assign(E, x, { exemplo: true, ligado: false, guardado: false }); jogos = { ...x.jogos }; delete E.jogos; const g = lps; lps = { exemplo: x.lps }; fazTracker(); lps = g; delete E.lps; }
  else { jogos = ler('jogos.json', {}); Object.assign(E, { exemplo: false, eu: null, rank: null, historico: [], medias: null, campeoes: [], tracker: null, selecao: null, vivo: null, olheiro: {}, resumo: null }); painelAberto = false; restaurar(); }
  sincHud(); enviar();
});
ipcMain.handle('painel', alternarPainel);
ipcMain.handle('admin', () => new Promise(ok => { // se o jogo corre como administrador, as teclas só chegam a quem também corre assim
  if (process.platform !== 'win32') return ok({ erro: 'Só no Windows.' });
  app.releaseSingleInstanceLock(); require('child_process').execFile('powershell', ['-NoProfile', '-Command', `Start-Process -FilePath '${process.execPath.replace(/'/g, "''")}' -Verb RunAs`], { windowsHide: true }, e => { if (!e) return app.exit(0); app.requestSingleInstanceLock(); ok({ erro: 'Não deste autorização, ficou como estava.' }); });
}));
ipcMain.handle('modoEcra', async (_, m) => {
  if (naPartida || ['InProgress', 'GameStart', 'Reconnect'].includes(E.fase)) return { erro: 'Estás em jogo. Muda no próprio jogo: Esc, Vídeo, Modo de janela.' };
  const ok = await Ecra.mudar(lcu, lcu.pasta || cfg.lol, String(m)); await verEcra(); return ok ? {} : { erro: 'Não consegui mudar. Dentro do jogo: Esc, Vídeo, Modo de janela.' };
});
ipcMain.handle('apagar', () => { // tudo o que a Rota guardou sobre contas e jogos; as definições ficam
  if (E.exemplo) return { erro: 'Sai primeiro do modo de exemplo.' };
  for (const n of ['jogos.json', 'lp.json', 'ultimo.json', 'builds.json']) fs.rmSync(F(n), { force: true });
  jogos = {}; lps = {}; builds.c = {}; Object.assign(E, { guardado: false, eu: null, rank: null, historico: [], medias: null, campeoes: [], tracker: null, resumo: null }); enviar(); return {};
});
ipcMain.handle('procurarNova', () => { if (!naPartida) nova.procurar(); });
ipcMain.handle('instalarNova', () => { if (!naPartida && nova.instalar(true)) app.quit(); });

app.on('before-quit', () => { app.saindo = true; });
app.on('second-instance', () => abrir());
app.on('window-all-closed', () => {});
app.on('will-quit', () => { globalShortcut.unregisterAll(); if (cfg.atualiza && !naPartida) nova.instalar(false); }); // ao sair, instala o que já estiver descarregado
app.whenReady().then(async () => {
  app.setAppUserModelId('pt.awdigital.rota'); Menu.setApplicationMenu(null);
  dados = await carregar(PASTA, cfg.lingua);
  if (cfg.arranque) arranque(true); // versões antigas abriam a janela no arranque
  lerArranque(); restaurar(); if (!process.argv.includes('--escondida')) abrir();
  try { tabuleiro = new Tray(icone); tabuleiro.setToolTip('Rota'); tabuleiro.on('click', () => abrir()); tabuleiro.setContextMenu(Menu.buildFromTemplate([{ label: 'Abrir a Rota', click: () => abrir() }, { label: 'Mostrar ou esconder no jogo', click: alternarHud }, { label: 'Procurar atualizações', click: () => { abrir(); if (!naPartida) nova.procurar(); } }, { type: 'separator' }, { label: 'Sair', click: () => app.quit() }])); } catch {}
  atalhos(); const vEcras = () => { ecras = screen.getAllDisplays().map((d, i) => ({ id: d.id, nome: `Ecrã ${i + 1}, ${d.size.width} x ${d.size.height}` })); enviar(); }; vEcras(); screen.on('display-added', vEcras); screen.on('display-removed', vEcras);
  ciclo(); setTimeout(verNova, 5000); setInterval(verNova, 6 * 36e5);
});
