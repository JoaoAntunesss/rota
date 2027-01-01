const { powerMonitor, Notification, app, BrowserWindow, ipcMain, globalShortcut, clipboard, screen, Tray, Menu, dialog, shell, nativeImage } = require('electron');
const fs = require('fs'), path = require('path');
const { carregar } = require('./src/dados.js'), { LCU, aoVivo } = require('./src/lcu.js'), A = require('./src/analise.js'), { sugestao, rotaBase } = require('./src/base.js'), { Builds } = require('./src/opgg.js'), T = require('./src/tracker.js'), { Minhas, lerCodigo } = require('./src/minhas.js'), O = require('./src/opcoes.js'), Temas = require('./src/temas.js'), Ecra = require('./src/ecra.js'), { Atualizar } = require('./src/atualizar.js');
const Fps = require('./src/fps.js'), Desempenho = require('./src/desempenho.js'), { Foco } = require('./src/foco.js'), foco = new Foco(), R0 = require('./src/riot.js'), { Nuvem } = require('./src/nuvem.js'), S = require('./src/selva.js'), { Stream, Obs, PECAS } = require('./src/stream.js');
if (process.env.ROTA_PASTA) app.setPath('userData', process.env.ROTA_PASTA);
else { // até à 0.8 a app chamava-se Rota: traz de lá as definições, builds e jogos
  const n = app.getPath('userData'), v = path.join(path.dirname(n), 'Rota'); app.setPath('userData', n);
  if (!fs.existsSync(path.join(n, 'definicoes.json')) && fs.existsSync(path.join(v, 'definicoes.json'))) for (const f of ['definicoes.json', 'minhas.json', 'jogos.json', 'lp.json', 'ultimo.json', 'builds.json', 'janela.json', 'temas']) try { fs.cpSync(path.join(v, f), path.join(n, f), { recursive: true }); } catch {}
}
if (!app.requestSingleInstanceLock()) app.quit();
const PASTA = app.getPath('userData'), F = n => path.join(PASTA, n);
const ler = (n, d) => { try { return JSON.parse(fs.readFileSync(F(n), 'utf8')); } catch { return d; } };
const gravar = (n, v) => { fs.mkdirSync(PASTA, { recursive: true }); fs.writeFileSync(F(n) + '.tmp', JSON.stringify(v)); fs.renameSync(F(n) + '.tmp', F(n)); };
const CFG = { v: 10, tema: 'aw', cor: '', meus: [], lingua: 'en_GB', idioma: 'en', autoRunas: true, autoFeiticos: true, autoItens: true, estilo: 'usada', flash: 'auto', mais: true, atualiza: true, hud: true, forma: 'barra', folga: 1, quando: 'sempre', carga: true, cartas: true, quiz: true, quizTemas: ['bandeiras', 'capitais', 'jogos', 'filmes', 'series', 'lol'], quizPontos: { n: 0, ok: 0 }, foco: false, focoApps: ['Spotify', 'Discord', 'obs64'], energia: true, energiaAntes: '', clienteLeve: true, clienteMudado: false, pos: { x: 50, y: .6 }, ecra: 0, leve: true, ritmo: 5, mini: false, dicas: 0, ecraVisto: false, semLimites: false, atalhos: { painel: 'Shift+Tab', janela: 'Control+X', mini: 'Control+Shift+M', hud: 'Control+Shift+H', canto: 'Control+Shift+K', build: 'Control+Shift+B', caminho: 'Control+Shift+J', foco: 'Control+Shift+F' }, opacidade: .94, escala: 1, caminho: 'usado', blocos: { caminho: true, objetivos: true, selva: true, item: true, habilidade: true, cs: true, rival: false, sessao: false }, arranque: false, abreLol: true, abreSel: true, avisouFecho: false, lol: '', elo: 'meu', stream: false, streamPecas: ['rank', 'build', 'jogos'], streamItens: true };
const lidas = ler('definicoes.json', {}); let cfg = { ...CFG, ...lidas };
if (lidas.tema && !(lidas.v >= 8)) for (const k of ['v', 'autoRunas', 'autoFeiticos', 'autoItens', 'blocos', 'opacidade', 'elo']) cfg[k] = CFG[k]; // a 0.8 mudou a sobreposição e passou a pôr tudo sozinha
if (lidas.tema && lidas.v === 8) { cfg.semLimites = false; cfg.ecraVisto = false; if (cfg.ritmo === 2) cfg.ritmo = 5; } // a 0.10.0 mudava o ecrã do LoL sem perguntar, e isso pode baixar os FPS
cfg.blocos = Object.fromEntries(Object.keys(CFG.blocos).map(k => [k, cfg.blocos[k] ?? CFG.blocos[k]])); cfg.atalhos = { ...CFG.atalhos, ...cfg.atalhos }; if (cfg.atalhos.painel === 'Control+Shift+D') cfg.atalhos.painel = CFG.atalhos.painel;
if (!lidas.idioma || !(lidas.v >= 10)) cfg.idioma = /^pt/i.test(process.env.ROTA_IDIOMA || '') ? 'pt' : 'en'; cfg.v = CFG.v; // abre em inglês; o português escolhe-se nas Definições
const { ingles } = require('./ui/ingles.js'), L = t => cfg.idioma === 'en' ? ingles(t) : t;
const temas = new Temas(PASTA, cfg); for (const k of Object.keys(cfg)) if (!(k in CFG)) delete cfg[k];
const minhas = new Minhas(PASTA);
if (cfg.leve) app.disableHardwareAcceleration(); // a placa gráfica fica toda para o jogo
let lps = ler('lp.json', {}); // LP depois de cada ranked, por conta
let jogos = ler('jogos.json', {}); // jogos já vistos, só neste PC
const selva = new S.Selva(PASTA);
// O caminho da selva para um campeão e um lado do mapa: o mais usado nos jogos vistos, ou o de base.
const caminhoDe = (id, eq, q = cfg.caminho) => { const nv = nuvem.de(tierMeu()); return { q, eq, ...S.caminho(id, eq, q, selva.d.meus, S.somar(selva.d.todos, api && api.a && api.a.selva, nv && nv.selva)) }; };
const builds = new Builds(PASTA), EN = Object.fromEntries(require('./dados/en_GB.json').campeoes.map(c => [c.id, c.nome]));
const liso = t => String(t).toLowerCase().replace(/&.*$/, '').replace(/[^a-z0-9]/g, ''), porNome = t => (dados.campeoes.find(c => liso(EN[c.id] || c.nome) === liso(t) || c.chave.toLowerCase() === liso(t)) || {}).id;
// Chave pessoal da Riot: cifrada pelo Windows para esta conta, nunca nas definições nem à vista da interface.
let api = null, regiaoL = '', regiaoVista = false; const nuvem = new Nuvem(PASTA, () => { verMedia(); enviar(); }), tierMeu = () => { const t = E.rank && E.rank.solo && E.rank.solo.tier; return R0.TIERS.includes(t) ? t : 'GOLD'; }; const cofre = () => { const s = require('electron').safeStorage; return s.isEncryptionAvailable() ? { cifrar: t => s.encryptString(t), decifrar: b => s.decryptString(b) } : null; };
const fazRiot = () => { api = new R0.Riot(PASTA, cofre(), { pode: () => !naPartida && !E.exemplo && !E.carga && !['ChampSelect', 'GameStart', 'InProgress', 'Reconnect'].includes(E.fase), tier: () => E.rank && E.rank.solo && E.rank.solo.tier, aviso: () => { verMedia(); enviar(); },
  regiao: async () => { if (!regiaoVista && lcu.sessao) { const r = await lcu.tenta('/riotclient/region-locale'); if (r && r.region) { regiaoVista = true; regiaoL = r.region; gravar('regiao.json', regiaoL); } } return regiaoL || (regiaoL = ler('regiao.json', '')); } }); verMedia(); api.ciclo(); };
// As médias da pessoa nas ranked, na rota que mais faz, ao lado das do rank dela.
function verMedia() {
  E.riot = { ...(api ? api.resumo() : { tem: false, estado: 'sem', n: 0 }), regiao: regiaoL || ler('regiao.json', ''), regioes: Object.keys(R0.ZONA), nuvem: nuvem.ligada() }; E.compara = null; if (E.exemplo) return; const nv = nuvem.de(tierMeu()); const l = E.historico.filter(p => p.fila === 420 && p.rota), c = {}; for (const p of l) (c[p.rota] ||= []).push(p);
  const [rota, meus] = Object.entries(c).sort((a, b) => b[1].length - a[1].length)[0] || []; if (!meus || meus.length < 3) return; const minha = api && api.a && R0.mediaDe(api.a, rota), dela = nv && nv.medias[rota], deles = minha && (!dela || minha.n >= dela.n) ? minha : dela; if (deles) { const m = A.medias(meus); E.compara = { rota, tier: deles === minha ? api.a.tier : nv.tier, eu: { n: m.n, csm: m.csm, visaom: m.visaom, danom: m.danom, ourom: m.ourom, d: m.d, ka: m.k + m.a }, eles: deles }; }
}
const elo = () => cfg.elo !== 'meu' ? cfg.elo : String((E.rank && E.rank.solo && E.rank.solo.tier !== 'NONE' && E.rank.solo.tier) || 'all').toLowerCase();
const lcu = new LCU(); let dados, janela, hud, quadro, tabuleiro, tinhaJanela = false, ecras = [], painelAberto = false, ultimoJogo = null;
const LOGIN = { name: 'AW Runes', args: ['--escondida'] };
// O Windows também deixa desligar isto no Gestor de Tarefas, por isso o que conta é o que ele diz.
const arranque = sim => {
  if (process.platform !== 'win32' || !app.isPackaged) return; app.setLoginItemSettings({ openAtLogin: false, name: 'pt.awdigital.rota' }); app.setLoginItemSettings({ ...LOGIN, openAtLogin: sim, enabled: sim });
};
const lerArranque = () => { if (process.platform === 'win32' && app.isPackaged) cfg.arranque = app.getLoginItemSettings(LOGIN).executableWillLaunchAtLogin; };
const E = { guardado: false, ligado: false, fase: 'None', eu: null, rank: null, historico: [], medias: null, campeoes: [], tracker: null, selecao: null, vivo: null, olheiro: {}, resumo: null, minhas: minhas.l, exemplo: false, aviso: '', ecra: null, nova: { estado: 'parado' }, app: app.getVersion() };
const nova = new Atualizar(PASTA, app.getVersion(), e => { E.nova = e; if (viva(janela)) janela.webContents.send('nova', e); });
const verNova = () => { if (cfg.atualiza && !naPartida && (app.isPackaged || process.env.ROTA_GH)) nova.procurar(); };

const cfgUi = () => ({ ...cfg, imagem: temas.imagem(cfg.tema) });
const enviar = () => {
  verStream(); stream.enviar();
  if (viva(janela)) janela.webContents.send('estado', { ...E, cfg: cfgUi(), painel: painelAberto, ecras, builds: buildsVivo() });
  if (viva(hud) || viva(quadro)) { const x = { carga: querCarga() ? E.carga : null, vivo: E.vivo, foco: Date.now() - focoQ < 5000 ? (foco.ligado ? 'on' : 'off') : '', builds: buildsVivo(), olheiro: painelAberto ? E.olheiro : {}, exemplo: E.exemplo, painel: painelAberto, tracker: E.tracker && { sessao: E.tracker.sessao }, cfg: painelAberto || querCarga() ? cfgUi() : { ...cfg, meus: cfg.meus.map(t => ({ id: t.id, cor: t.cor })), imagem: '' } }; for (const j of [hud, quadro]) if (viva(j)) j.webContents.send('estado', x); }
};
// ---- stream ----
// Só os dados da própria pessoa, e só o que os painéis mostram: nem o nome dela, nem os outros jogadores.
let obs = null; const estadoStream = (e = E, tk = E.tracker, b = buildsVivo()) => {
  const q = e.rank && e.rank.solo, s = tk && tk.sessao, v = e.vivo, lpDe = Object.fromEntries((tk && tk.lp || []).filter(x => x.n === 1).map(x => [x.jogo, x.dif])), fr = bruto && bruto.activePlayer && bruto.activePlayer.fullRunes, t = b && b.l[b.i];
  return { versao: dados.versao + cfg.lingua, cfg: { tema: cfg.tema, cor: cfg.cor, idioma: cfg.idioma, meus: cfg.meus.map(x => ({ id: x.id, cor: x.cor })), imagem: '' }, rank: q && q.tier && q.tier !== 'NONE' ? { tier: q.tier, div: q.division, lp: q.leaguePoints } : null, sessao: s && s.recente ? { v: s.m.vitorias, n: s.m.n, lp: s.lp } : null,
    jogos: e.historico.filter(p => !p.curto).slice(0, 5).map(p => ({ campeao: p.campeao, ganhou: p.ganhou, k: p.k, d: p.d, a: p.a, lp: lpDe[p.jogo] ?? null })),
    jogo: v && v.eu.campeao ? { campeao: v.eu.campeao, k: v.eu.k, d: v.eu.d, a: v.eu.a, cs: v.eu.cs, csm: v.eu.csm, t: v.t, runas: fr && fr.generalRunes && fr.generalRunes.length ? fr.generalRunes.map(x => x.id) : t ? t.runa.runas.slice(0, 6) : [], itens: cfg.streamItens ? v.plano || [] : v.eu.itens.filter(i => dados.itens[i] && dados.itens[i].ouro >= 900).slice(0, 6), tem: v.eu.itens } : null };
};
const stream = new Stream({ dados: () => dados, estado: () => estadoStream(), imagens: () => [...new Set([dados.cdn, dados.runasCdn].map(x => new URL(x).origin))].join(' '), mudou: () => setImmediate(enviar) });
const verStream = () => { E.stream = { ...stream.resumo(), obs: !!(obs && obs.tem), porta: obs ? obs.c.porta : 4455 }; };
const sincStream = async () => { if (cfg.stream) await stream.ligar(); else stream.desligar(); enviar(); };
// Se o OBS já estava aberto quando a app arrancou, os painéis ficaram vazios: pede-lhe que os volte a carregar.
setInterval(() => { if (cfg.stream && stream.s && !stream.l.size && obs && obs.tem) obs.acordar().catch(() => {}); }, 20000);
const guardarCfg = () => gravar('definicoes.json', cfg);
const todosDe = c => Object.values(jogos).flat().filter(p => p.campeao === c && p.mapa === 11);

// quanto: 0 só o que já está guardado, 1 pede o rank escolhido, 2 pede também os outros ranks
const elosDe = () => [...new Set([elo(), ...(cfg.mais ? ['emerald_plus', 'master_plus'] : [])])];
async function guia(id, rota, quanto = 1) {
  const c = dados.campeoes.find(x => x.id === id); if (!c) return null; const livre = !rota; rota = rota || rotaBase(c); const aram = rota === 'ARAM';
  const cn = { ...c, nomeEn: EN[c.id] || c.nome }, els = aram ? ['all'] : elosDe(), tiers = []; let falhaOp = '';
  for (const [i, el] of els.entries()) { let o = builds.guardado(cn, rota, el, dados.versao); if (!o && quanto > (i ? 1 : 0) && !falhaOp) try { o = await builds.campeao(cn, rota, el, dados.versao); } catch (e) { if (!i) falhaOp = e.message; } tiers.push([el, o]); }
  const op = tiers[0][1] || (tiers.find(x => x[1]) || [])[1] || null, qual = (tiers.find(x => x[1] === op && op) || tiers[0])[0];
  if (op && livre && op.rotas[0] && op.rotas[0].rota !== rota && quanto) return guia(id, op.rotas[0].rota, quanto); // a rota em que mais se joga
  const vistos = aram ? [] : todosDe(id), meus = aram ? E.historico.filter(p => p.campeao === id && p.mapa === 12) : E.eu ? vistos.filter(p => p.puuid === E.eu.puuid) : [], base = sugestao(c, rota);
  let riot = []; if (E.ligado && !E.exemplo) { const r = await lcu.runasRiot(id, aram ? '' : rota, aram ? 12 : 11); if (Array.isArray(r)) riot = r.map(p => ({ estilo: p.primaryPerkStyleId, segundo: p.secondaryPerkStyleId, runas: (p.perks || []).map(x => x.id), feiticos: p.summonerSpellIds })).filter(p => p.runas.length === 9); }
  const g = { id, rota, base, riot, tiers, opgg: op, elo: qual, falhaOp, porChegar: !falhaOp && tiers.some((x, i) => !x[1] && quanto <= (i ? 1 : 0)), semNada: !op && !falhaOp && !quanto, vistos: A.builds(vistos, dados.itens), meus: A.builds(meus, dados.itens) };
  g.amostra = aram ? [] : (() => { const n = l => l.reduce((s, b) => s + b.n, 0), a = api && api.a ? R0.buildsDe(api.a, id, rota, dados.itens) : [], nv = nuvem.de(tierMeu()), b = nv && nv.builds[id + ',' + rota] || []; return n(b) > n(a) ? b : a; })(); g.selva = rota === 'JUNGLE' ? Object.fromEntries(S.ESCOLHAS.map(q => [q, [100, 200].map(eq => caminhoDe(id, eq, q))])) : null; g.opcoes = O.opcoes(g, minhas.de(id, rota)); g.melhor = O.escolher(g.opcoes, cfg.estilo).k; return g;
}
const opcaoDe = (g, k) => g.opcoes.find(o => o.k === k) || g.opcoes.find(o => o.k === g.melhor);
const nomeDe = id => (dados.campeoes.find(c => c.id === id) || { nome: '' }).nome;
// O Flash fica na tecla do costume: a que a pessoa usou mais vezes, ou a que escolheu nas definições.
function porOrdem([a, b]) {
  let f = cfg.flash; if (f === 'auto') { const n = E.historico.filter(p => p.feiticos.includes(4)); f = n.filter(p => p.feiticos[1] === 4).length * 2 > n.length ? 'F' : 'D'; }
  return b === 4 && f === 'D' || a === 4 && f === 'F' ? [b, a] : [a, b];
}
let emUso = null; // a build que a pessoa vai levar, para o plano dentro do jogo ser o mesmo
async function importar(que, id, rota, k) {
  if (E.exemplo) return { ok: false, msg: 'No modo de exemplo não há cliente para onde importar.' };
  if (!E.ligado) return { ok: false, msg: 'Abre primeiro o cliente do LoL.' };
  const g = await guia(id, rota), o = opcaoDe(g, k), feitos = [], falhas = [], sel = E.fase === 'ChampSelect', faz = Array.isArray(que) ? que : que === 'tudo' ? ['runas', 'feiticos', 'itens'] : [que];
  for (const q of faz) try {
    if (q === 'runas') await lcu.porRunas(nomeDe(id), o.runa);
    if (q === 'feiticos') { if (!sel) { if (faz.length > 1) continue; throw new Error('Os feitiços só dão para mudar na seleção de campeões.'); } await lcu.porFeiticos(porOrdem(o.feiticos)); }
    if (q === 'itens') await lcu.porItens(id, `AW Runes · ${nomeDe(id)}`, [{ nome: cfg.idioma === 'en' ? 'Starting' : 'Início', itens: o.inicio }, { nome: L('Principais'), itens: o.plano }, { nome: L('Conforme o jogo'), itens: o.extra }, { nome: L('Botas'), itens: g.base.botas }]);
    feitos.push(q);
  } catch (e) { falhas.push(e.message); }
  if (feitos.length) { emUso = { id, rota: g.rota, k: o.k, plano: o.plano, ordem: o.ordem, max: o.max }; if (E.selecao && E.selecao.id === id) E.selecao.usada = o.k; }
  const N = { runas: 'runas', feiticos: 'feitiços', itens: 'itens' }, l = feitos.map(q => N[q]), t = l.length ? (l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l[0]) : '';
  return { ok: !falhas.length, msg: [t && t[0].toUpperCase() + t.slice(1) + (l.length === 1 && l[0] !== 'runas' ? ' postos no jogo.' : l.length === 1 ? ' postas no jogo.' : ' prontos no jogo.'), ...falhas].filter(Boolean).join(' ') };
}

// ---- ciclo ----
let mapaSel = 11, puuid = null, plano = [], habil = { ordem: [], max: [] }, autoFeito = 0, preparado = 0, voltas = 0, partida = 0, naPartida = false;
async function carregarEu() {
  const eu = await lcu.eu(); puuid = eu.puuid;
  E.eu = { puuid, nome: eu.gameName || eu.displayName, tag: eu.tagLine || '', nivel: eu.summonerLevel, icone: eu.profileIconId };
  await atualizar();
}
function fazTracker() {
  verMedia();
  const eu = E.eu.puuid, vis = new Set(E.historico.map(p => p.jogo)), velhos = Object.values(jogos).map(j => j.find(p => p.puuid === eu)).filter(p => p && !p.curto && !vis.has(p.jogo)), l = [...E.historico, ...velhos].sort((a, b) => b.quando - a.quando), lp = lps[eu] || [];
  E.notas = {}; for (const p of E.historico) { const j = jogos[p.jogo], i = j ? j.findIndex(x => x.puuid === eu) : -1; if (i >= 0) { const n = A.notas(j)[i]; if (n) E.notas[p.jogo] = n; } }
  E.tracker = { sessao: T.sessao(l, lp), serie: T.serie(l), lp: lp.slice(-40), rotas: T.porRota(l), campeoes: A.porCampeao(l).slice(0, 8), ...T.gente(jogos, eu), contra: T.contra(jogos, eu) };
}
// Com o cliente fechado mostra-se a última conta, do que ficou neste PC.
function restaurar() { const u = ler('ultimo.json', null); if (!u || !u.eu) return; Object.assign(E, u, { guardado: true }); puuid = u.eu.puuid; fazTracker(); if (E.historico[0]) fazResumo(E.historico[0].jogo); }
const doJogo = j => { const id = Object.fromEntries((j.participantIdentities || []).map(i => [i.participantId, i.player || {}])); return (j.participants || []).map(x => { const q = id[x.participantId] || {}; return { ...A.participante(j, x), nome: q.gameName || '', tag: q.tagLine || '', puuid: q.puuid === puuid ? puuid : undefined }; }); };
// O jogo completo, das duas equipas. Pede-se ao cliente só quando se abre; sem ele, vale o que ficou guardado.
const rels = {};
async function relatorio(id) {
  if (!rels[id] && lcu.sessao && !E.exemplo && !naPartida) { const j = await lcu.tenta('/lol-match-history/v1/games/' + id); if (j && (j.participants || []).length > 1) rels[id] = { l: doJogo(j), eq: A.equipas(j) }; }
  const r = !E.exemplo && rels[id] || (jogos[id] && { l: jogos[id], eq: {} }); if (!r) return null; const n = A.notas(r.l);
  return { l: r.l.map((p, i) => { const eu = !!(E.eu && p.puuid === E.eu.puuid), x = n[i] || {}; return { ...p, ...(eu ? x : { mvp: x.mvp, ace: x.ace }), puuid: undefined, eu }; }), eq: r.eq };
}
async function atualizar() {
  E.guardado = false;
  const [r, h] = await Promise.all([lcu.rank(puuid), lcu.historico(puuid, 20)]);
  E.rank = r && r.queueMap ? { solo: r.queueMap.RANKED_SOLO_5x5, flex: r.queueMap.RANKED_FLEX_SR } : null;
  E.historico = A.doHistorico(h); { const sr = E.historico.filter(p => p.mapa === 11); E.medias = A.medias(sr.length ? sr : E.historico); } // o ARAM não entra nas médias
  E.campeoes = A.porCampeao(E.historico).slice(0, 6);
  const l0 = lps[puuid] || [], l1 = T.registarLP(l0, E.rank && E.rank.solo, E.historico); if (l1 !== l0) { lps[puuid] = l1; gravar('lp.json', lps); }
  fazTracker(); enviar();
  let novos = 0; // detalhe de cada jogo, devagar e uma vez só
  for (const p of E.historico) if (p.mapa === 11 && !jogos[p.jogo]) {
    const j = await lcu.jogo(p.jogo); if (!j) continue;
    jogos[p.jogo] = doJogo(j); novos++;
    await new Promise(r => setTimeout(r, 250));
  }
  gravar('ultimo.json', { eu: E.eu, rank: E.rank, historico: E.historico, medias: E.medias, campeoes: E.campeoes });
  if (novos) { const ks = Object.keys(jogos).sort((a, b) => b - a).slice(0, 400); jogos = Object.fromEntries(ks.map(k => [k, jogos[k]])); gravar('jogos.json', jogos); fazTracker(); }
  if (E.historico[0]) fazResumo(E.historico[0].jogo); enviar(); verOuro().catch(() => {}); verCaminhos().catch(() => {});
}
// Os caminhos da selva dos últimos jogos, lidos do próprio cliente: um pedido por jogo, uma vez só.
let aVerCaminhos = false;
async function verCaminhos() {
  if (aVerCaminhos) return; aVerCaminhos = true; selva.epoca(dados.versao); let n = 0; try {
  for (const p of E.historico) { if (naPartida || !lcu.sessao) break; if (p.mapa !== 11 || !jogos[p.jogo] || !selva.falta(p.jogo) || Date.now() - p.quando > 60 * 864e5) continue; const j = await lcu.tenta('/lol-match-history/v1/game-timelines/' + p.jogo, null); if (!j || !Array.isArray(j.frames)) continue; selva.partida(p.jogo, j.frames, jogos[p.jogo].map(x => ({ ...x, eu: x.puuid === puuid }))); n++; await new Promise(r => setTimeout(r, 200)); }
  } finally { aVerCaminhos = false; if (n) selva.gravar(); }
}
// O gráfico do ouro só é pedido para o jogo que está aberto, e fica em memória.
const ouros = {};
async function verOuro() {
  const r = E.resumo; if (!r || r.mapa !== 11 || r.ouroT || naPartida) return; const id = r.jogo;
  if (!(id in ouros)) { if (E.exemplo) { let v = 0; ouros[id] = Array.from({ length: Math.round(r.min) + 1 }, (_, i) => Math.round(v += i < 3 ? 0 : (Math.sin(i * 1.7 + id) * 620 + (r.ganhou ? 190 : -190)))); } else { if (!lcu.sessao) return; const j = await lcu.tenta('/lol-match-history/v1/game-timelines/' + id, null); if (!j) return; ouros[id] = A.ouroTempo(j, r.equipa); } }
  if (ouros[id] && E.resumo && E.resumo.jogo === id) { E.resumo.ouroT = ouros[id]; enviar(); }
}
// Na seleção, os campeões que costumam ganhar a cada adversário já escolhido. São dados públicos do OP.GG.
let duelos = {}, aVerDuelos = false;
async function verDuelos() {
  const s = E.selecao; if (!s || aVerDuelos || !s.rota || s.rota === 'ARAM' || E.exemplo) return; const faltam = s.outros.filter(id => id && !(s.rota + id in duelos)); if (!faltam.length) return;
  aVerDuelos = true; const rota = s.rota; try { for (const id of faltam) { const c = dados.campeoes.find(x => x.id === id); let d = null; if (c) try { d = await builds.campeao({ ...c, nomeEn: EN[id] || c.nome }, rota, elo(), dados.versao); } catch {}
    const p = d && (d.rotas.find(r => r.rota === rota) || {}).parte || 0; duelos[rota + id] = d && p >= .2 ? { id, parte: p, bons: d.fracos.map(x => ({ id: x.id, n: x.n, v: x.n - x.v })) } : null; if (!E.selecao) break; } } finally { aVerDuelos = false; }
}
const duelosDe = s => s.outros.map(id => duelos[s.rota + id]).filter(d => d && d.bons.length).sort((a, b) => b.parte - a.parte).slice(0, 2);
function fazResumo(id) { const i = E.historico.findIndex(p => p.jogo === id); if (i < 0) return null; const p = E.historico[i]; return E.resumo = { jogo: id, ...p, ...(A.resumo(p, E.historico.filter((_, k) => k !== i), jogos[id]) || {}) }; }

async function verSelecao() {
  const s = await lcu.tenta('/lol-champ-select/v1/session'); if (!s) { E.selecao = null; return; }
  const eu = (s.myTeam || []).find(p => p.cellId === s.localPlayerCellId) || {}, fixo = await lcu.tenta('/lol-champ-select/v1/current-champion', 0);
  const id = fixo || eu.championId || eu.championPickIntent || 0, rota = { top: 'TOP', jungle: 'JUNGLE', middle: 'MIDDLE', bottom: 'BOTTOM', utility: 'UTILITY' }[String(eu.assignedPosition || '').toLowerCase()] || (s.benchEnabled || mapaSel === 12 ? 'ARAM' : '');
  if (!E.selecao) verEcra().catch(() => {});
  if (!E.selecao && cfg.abreSel) abrir(true);
  if (!E.selecao) { const g = await lcu.tenta('/lol-gameflow/v1/session'); mapaSel = (g && ((g.map && g.map.id) || (g.gameData && g.gameData.queue && g.gameData.queue.mapId))) || 11; }
  const lista = l => (l || []).map(p => p.championId || 0);
  E.selecao = { id, fixo: !!fixo, rota: mapaSel === 12 ? 'ARAM' : rota, mapa: mapaSel, equipa: lista(s.myTeam), outros: lista(s.theirTeam), ...(E.selecao && E.selecao.id === id ? { aviso: E.selecao.aviso, usada: E.selecao.usada } : { aviso: '', usada: '' }) };
  verDuelos().catch(() => {}); E.selecao.duelos = duelosDe(E.selecao);
  if (id && id !== preparado && [11, 12].includes(mapaSel)) { preparado = id; guia(id, E.selecao.rota).catch(() => {}); } // deixa os dados prontos antes de fixar
  if (fixo && autoFeito !== fixo && [11, 12].includes(mapaSel)) {
    autoFeito = fixo; const faz = [cfg.autoRunas && 'runas', cfg.autoFeiticos && 'feiticos', cfg.autoItens && 'itens'].filter(Boolean);
    if (faz.length) { const r = await importar(faz, fixo, E.selecao.rota); if (E.selecao) E.selecao.aviso = r.msg; }
  }
}
const fichaDe = async (u, campeao) => {
  const [r, h] = await Promise.all([lcu.rank(u), lcu.historico(u, 10)]), l = A.doHistorico(h).filter(x => x.fila).slice(0, 10), q = r && r.queueMap && r.queueMap.RANKED_SOLO_5x5, c = l.filter(x => x.campeao === campeao);
  return { ficha: { rank: q && q.tier && q.tier !== 'NONE' ? { tier: q.tier, div: q.division, lp: q.leaguePoints, v: q.wins, d: q.losses } : null, medias: A.medias(l), etiquetas: A.etiquetas(l, campeao), antes: q && q.previousSeasonEndTier && q.previousSeasonEndTier !== 'NONE' ? q.previousSeasonEndTier : '', recentes: l.map(x => x.ganhou), com: { n: c.length, v: c.filter(x => x.ganhou).length } }, jogos: l.map(x => [x.jogo, x.equipa]) };
};
// ---- ecrã de carregamento ----
// Os dez jogadores enquanto o jogo carrega, sem nomes. Quem o cliente não identifica fica como escondido.
let nCarga = 0;
async function verCarga() {
  if (E.carga || E.exemplo) return; const s = await lcu.tenta('/lol-gameflow/v1/session'), d = s && s.gameData; if (!d || E.carga || naPartida) return;
  const escolha = Object.fromEntries((d.playerChampionSelections || []).map(x => [x.puuid, x.championId])), R = { TOP: 'TOP', JUNGLE: 'JUNGLE', MIDDLE: 'MIDDLE', MID: 'MIDDLE', BOTTOM: 'BOTTOM', BOT: 'BOTTOM', UTILITY: 'UTILITY', SUPPORT: 'UTILITY' };
  let eqs = [d.teamOne || [], d.teamTwo || []]; if (E.eu && eqs[1].some(p => p.puuid === E.eu.puuid)) eqs.reverse(); // a minha equipa primeiro
  const ordem = Object.keys(ROTA_N), js = eqs.flatMap((l, e) => l.map(p => ({ p, campeao: p.championId || escolha[p.puuid] || 0, rota: R[String(p.selectedPosition || '').toUpperCase()] || '', equipa: e, eu: !!(E.eu && p.puuid === E.eu.puuid) })).sort((a, b) => ordem.indexOf(a.rota) - ordem.indexOf(b.rota)));
  if (js.length < 2 || !js.every(j => j.campeao)) return; const minha = ++nCarga, fichas = {};
  // o lugar no ecrã do jogo: a equipa azul em cima, e em cada fila topo, selva, meio, atirador e suporte
  const cima = new Map([d.teamOne || [], d.teamTwo || []].flatMap((l, f) => { const rt = p => ordem.indexOf(R[String(p.selectedPosition || '').toUpperCase()] || ''); return [...l].sort((a, b) => rt(a) - rt(b)).map((p, i) => [p, [f, i, l.length]]); }));
  const lista = js.map(({ p, ...j }) => ({ ...j, lugar: cima.get(p), estado: 'espera', grupo: 0 })), jogosDe = js.map(() => []); E.carga = { j: lista, aberta: true }; sincHud(); enviar();
  for (const [i, { p, campeao }] of js.entries()) {
    if (minha !== nCarga || !E.carga) return; const u = p.puuid && !/^[0-]+$/.test(p.puuid) ? await lcu.pessoa(p.puuid) : null;
    if (!u || !u.gameName || !u.tagLine) { lista[i].estado = 'escondido'; continue; }
    const f = await fichaDe(p.puuid, campeao); if (minha !== nCarga || !E.carga) return; jogosDe[i] = f.jogos; Object.assign(lista[i], f.ficha, { estado: 'visto' }); fichas[u.gameName + '#' + u.tagLine] = f.ficha;
    A.juntos(lista.map((x, k) => ({ equipa: x.equipa, jogos: jogosDe[k] }))).forEach((g, k) => { lista[k].grupo = g; }); fichasCarga = fichas; enviar();
  }
}
let fichasCarga = {}; const ROTA_N = { TOP: 1, JUNGLE: 1, MIDDLE: 1, BOTTOM: 1, UTILITY: 1, '': 1 };
const fimCarga = () => { if (!E.carga) return; E.carga = null; nCarga++; };
// O jogo já respondeu e diz a rota de cada um: serve para acertar os lugares quando o cliente não a deu.
function lugaresDe(l, js) { const o = Object.keys(ROTA_N); for (const [f, eq] of ['ORDER', 'CHAOS'].entries()) { const e = l.map((p, i) => ({ r: p.position === 'NONE' ? '' : p.position || '', t: p.team, c: (js[i] || {}).campeao })).filter(p => p.t === eq).sort((a, b) => o.indexOf(a.r) - o.indexOf(b.r)); if (e.some(p => !p.r)) continue; e.forEach((p, i) => { const q = E.carga.j.find(x => x.campeao === p.c && x.lugar && x.lugar[0] === f); if (q) q.lugar = [f, i, e.length]; }); } }
async function olhar(js) { // rank e jogos recentes de quem o jogo mostra; quem está anónimo fica anónimo
  const minha = ++partida;
  for (const p of js) {
    if (minha !== partida) return; if (p.bot) continue;
    if (!p.tag) { E.olheiro[p.id] = { anonimo: true }; continue; }
    if (E.olheiro[p.id]) continue; const u = await lcu.procurarJogador(p.nome, p.tag); if (!u) { E.olheiro[p.id] = { falhou: true }; continue; }
    E.olheiro[p.id] = (await fichaDe(u, p.campeao)).ficha;
    enviar(); await new Promise(r => setTimeout(r, 150));
  }
}
// ---- trocar de build a meio do jogo ----
// As runas e os feitiços já não mudam depois de começar; mudam o próximo item, a ordem das habilidades e a rota.
let trocas = [], troca = 0, trocou = 0, bruto = null;
const buildsVivo = () => E.vivo && trocas.length ? { l: trocas, i: troca, mudou: Date.now() - trocou < 9000 } : null;
async function prepararTrocas(id, rota) {
  const minha = partida; trocas = []; troca = 0; trocou = 0; const g = await guia(id, rota, 2); if (!g || minha !== partida) return;
  const uso = emUso && emUso.id === id && emUso.rota === g.rota && g.opcoes.find(o => o.k === emUso.k); if (uso) g.melhor = uso.k;
  const outras = g.rota === 'ARAM' || !g.opgg ? [] : g.opgg.rotas.filter(r => r.rota !== g.rota && r.parte >= .04).slice(0, 3), l = [];
  trocas = O.trocas(g, []); if (!plano.length) usar(trocas[0]); enviar();
  for (const r of outras) { const x = await guia(id, r.rota, 1).catch(() => null); if (minha !== partida) return; if (x && x.rota === r.rota && x.opgg) { l.push(x); const a = trocas[troca]; trocas = O.trocas(g, l); troca = Math.max(0, trocas.findIndex(o => a && o.k === a.k && o.rota === a.rota)); enviar(); } }
}
function trocar(i) {
  if (!E.vivo || !trocas.length) return; troca = Number.isInteger(i) && trocas[i] ? i : (troca + 1) % trocas.length; trocou = Date.now(); usar(trocas[troca]);
  if (bruto) { const r = A.aoVivo(bruto, dados, plano); E.vivo = { ...E.vivo, prox: r.prox, plano, habil: A.habilidade(habil) }; } enviar(); setTimeout(enviar, 9100);
}
const usar = o => { if (o) { plano = o.plano; habil = { ordem: o.ordem, max: o.max }; } };
async function verVivo() {
  let v; try { v = await aoVivo(); } catch { return false; }
  if (!v || !v.activePlayer || v.activePlayer.error || !v.allPlayers || !v.allPlayers.length) return false;
  let r = A.aoVivo(v, dados, plano); bruto = v;
  if (!naPartida) { naPartida = true; E.ecra = Ecra.ver(lcu.pasta || cfg.lol); nova.parar(); E.olheiro = { ...fichasCarga }; fichasCarga = {}; plano = []; habil = { ordem: [], max: [] }; const mapa = v.gameData.mapNumber; cfg.dicas++; guardarCfg(); if (emUso && (emUso.rota === 'ARAM') !== (mapa === 12)) emUso = null; usar(emUso && emUso.id === r.eu.campeao ? emUso : null); // a build posta na seleção, ou a que seria posta
    olhar(r.jogadores).catch(() => {}); if ([11, 12].includes(mapa) && r.eu.campeao) prepararTrocas(r.eu.campeao, mapa === 12 ? 'ARAM' : (emUso && emUso.id === r.eu.campeao && emUso.rota) || r.eu.rota).catch(() => {});
    if (cfg.leve && viva(janela)) { tinhaJanela = janela.isVisible() && !janela.isMinimized(); janela.destroy(); janela = null; } }
  if (E.carga && r.t <= 1) lugaresDe(v.allPlayers, r.jogadores);
  if (r.t > 1) { fimCarga(); if (focoDe !== partida) { focoDe = partida; entrarFoco(); minCliente(); } }
  E.vivo = { ...r, caminho: r.sr && r.eu.rota === 'JUNGLE' ? caminhoDe(r.eu.campeao, r.eu.equipa === 'CHAOS' ? 200 : 100) : null, plano, habil: A.habilidade(habil), mediaCs: (E.medias && E.medias.csm) || 0, mediaVisao: (E.medias && E.medias.visaom) || 0 }; sincHud(); return true;
}
async function passo() {
  if (E.exemplo) return;
  if (naPartida && await verVivo()) { voltas = 0; return enviar(); } // em jogo só se lê a partida
  const antes = E.ligado; if (!lcu.sessao) lcu.procurar(cfg.lol);
  if (lcu.sessao) try { E.fase = await lcu.fase() || 'None'; E.ligado = true; if (!antes || !E.eu) { if (!antes && cfg.abreLol && !viva(janela) && !naPartida) abrir(true); await carregarEu(); verEcra().catch(() => {}); sincCliente().catch(() => {}); } }
  catch (e) { if (!e.codigo) { lcu.sessao = null; E.ligado = false; E.fase = 'None'; } } else E.ligado = false;
  if (antes !== E.ligado) atalhos(); // a tecla do Focus mode também serve com o cliente aberto
  if (E.ligado && E.fase === 'ChampSelect') await verSelecao(); else { E.selecao = null; autoFeito = preparado = 0; if (E.fase === 'Lobby') emUso = null; }
  if (E.ligado && cfg.carga && !naPartida && ['GameStart', 'InProgress'].includes(E.fase)) verCarga().catch(() => {}); else if (!naPartida && !['GameStart', 'InProgress', 'Reconnect'].includes(E.fase)) { fimCarga(); fichasCarga = {}; if (viva(quadro)) sincHud(); }
  const vivo = !naPartida && (!E.ligado || ['InProgress', 'GameStart', 'Reconnect'].includes(E.fase)) && await verVivo();
  if (!vivo && naPartida && (!['InProgress', 'Reconnect'].includes(E.fase) || ++voltas * ritmoJ() > 75)) { naPartida = false; partida++; sairFoco(); verCliente(); emUso = null; trocas = []; bruto = null; E.vivo = null; fimCarga(); painelAberto = false; sincHud(); if (tinhaJanela) { tinhaJanela = false; abrir(true); } if (E.ligado) for (const s of [8, 25, 60]) setTimeout(() => !E.exemplo && lcu.sessao && atualizar().catch(() => {}), s * 1000); }
  enviar();
}
// Sem nada à vista por cima do jogo, basta saber de vez em quando se a partida ainda dura.
const quieta = () => E.vivo && !painelAberto && !viva(janela) && (!cfg.hud || E.ecra === 'inteiro' || cfg.quando === 'tecla') && !stream.l.size, ritmoJ = () => quieta() ? 15 : cfg.ritmo;
async function ciclo() { try { await passo(); } catch (e) { E.aviso = e.message; } setTimeout(ciclo, naPartida ? ritmoJ() * 1000 : E.fase === 'ChampSelect' ? 1000 : E.ligado ? 2500 : 4000); }

// ---- janelas ----
const pref = { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false };
const icone = path.join(__dirname, 'build', process.platform === 'win32' ? 'icon.ico' : 'icon.png'), viva = j => j && !j.isDestroyed();
function segura(j) { j.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; }); j.webContents.on('will-navigate', e => e.preventDefault()); }
// Fechar a janela liberta-a da memória; a app fica no tabuleiro.
function abrir(calada) {
  if (viva(janela)) { if (calada !== true) { janela.show(); janela.focus(); } else if (!janela.isVisible()) janela.showInactive(); return; }
  const g = ler('janela.json', {}), cabe = g.b && screen.getAllDisplays().some(d => g.b.x < d.bounds.x + d.bounds.width - 200 && g.b.x + g.b.width > d.bounds.x + 200 && g.b.y >= d.bounds.y - 10 && g.b.y < d.bounds.y + d.bounds.height - 100);
  janela = new BrowserWindow({ width: 1280, height: 800, ...(cabe ? g.b : {}), minWidth: 940, minHeight: 620, show: false, icon: icone, backgroundColor: '#0a0c10', titleBarStyle: 'hidden', titleBarOverlay: { color: '#00000000', symbolColor: '#8f9bb5', height: 44 }, webPreferences: pref });
  janela.loadFile('ui/index.html'); if (cabe && g.max) janela.maximize();
  janela.on('close', () => { gravar('janela.json', { b: janela.getNormalBounds(), max: janela.isMaximized() }); if (!cfg.avisouFecho && tabuleiro && process.platform === 'win32' && !app.saindo) { cfg.avisouFecho = true; guardarCfg(); tabuleiro.displayBalloon({ title: L('O AW Runes continua aberto'), content: L('Está ao lado do relógio, à espera do LoL. Para a fechar, clica nela com o botão direito.'), icon: nativeImage.createFromPath(icone) }); } });
  janela.once('ready-to-show', () => calada === true ? janela.showInactive() : janela.show()); segura(janela);
}
const ecra = () => screen.getAllDisplays().find(d => d.id === cfg.ecra) || screen.getPrimaryDisplay();
function sobre(ficheiro, bounds, opc, pag = 'ui/hud.html') { // janela por cima do jogo: não recebe cliques nem teclas
  const j = new BrowserWindow({ ...bounds, show: false, transparent: true, frame: false, resizable: false, movable: false, focusable: false, skipTaskbar: true, hasShadow: false, icon: icone, webPreferences: { ...pref, backgroundThrottling: false } });
  j.setIgnoreMouseEvents(true); j.setAlwaysOnTop(true, 'screen-saver'); j.setVisibleOnAllWorkspaces(true); j.loadFile(pag, opc || {}); segura(j); j.setBounds(bounds); return j;
}
let tam = { w: 420, h: 44 };
function lugarHud() { // só do tamanho do que mostra; a posição é uma percentagem do espaço livre
  const b = ecra().bounds, w = Math.min(b.width, tam.w), h = Math.min(b.height, tam.h);
  if (cfg.forma === 'baixo') { const H = b.height, f = cfg.folga; return { x: b.x + Math.round(b.width / 2 - .0532 * H * f - .331 * H * f - .4 * H), y: b.y + H - h - 3, width: w, height: h }; } // as mesmas medidas de BX, em ui/hudvista.js
  return { x: b.x + Math.round((b.width - w) * cfg.pos.x / 100), y: b.y + Math.round((b.height - h) * cfg.pos.y / 100), width: w, height: h };
}
const porBounds = () => { const n = lugarHud(), a = hud.getBounds(); if (['x', 'y', 'width', 'height'].some(k => n[k] !== a[k])) hud.setBounds(n); }; // mexer na janela obriga o Windows a compor o ecrã outra vez
// Por cima do jogo só em Sem Limites ou em janela: em ecrã inteiro ficaria perdida no ambiente de trabalho.
// À vista só com o jogo à frente: nem no ambiente de trabalho, nem por cima de outros programas.
let aFrente = true, minhaFrente = false, ultimaFrente = -1; const jogoFrente = () => { if (app.awFrente !== undefined) return app.awFrente; if (!foco.w || E.exemplo) return true; try { const h = foco.w.frente(); if (!h) return aFrente; if (h !== ultimaFrente) { ultimaFrente = h; aNome = foco.w.quem(h).toLowerCase(); } return aNome === 'league of legends'; } catch { return true; } }; let aNome = '';
setInterval(() => { if (!E.vivo && !E.carga) return; const a = jogoFrente(), m = !a && viva(janela) && janela.isFocused(); if (a === aFrente && m === minhaFrente) return; aFrente = a; minhaFrente = m; sincHud(); }, 400);
const mostrarJ = j => { if (!viva(j)) return; if (!aFrente) { if (j.isVisible()) j.hide(); } else if (!j.isVisible()) j.showInactive(); };
const querCarga = () => cfg.carga && !!E.carga && E.carga.aberta && ['semlimites', 'janela'].includes(E.ecra);
// Em ecrã inteiro o Windows nunca a mostra: nem se cria.
const querHud = () => aFrente && cfg.hud && E.ecra !== 'inteiro' && !painelAberto && !querCarga() && !!E.vivo && (cfg.quando === 'sempre' || !!E.vivo.eu.morto);
let quizJ = null; const querQuiz = () => cfg.quiz && !!E.carga && E.carga.aberta && ['semlimites', 'janela'].includes(E.ecra);
function lugarQuiz() { // na margem direita do ecrã de carregamento, ao lado dos quadrados
  const b = ecra().bounds, w = Math.round(Math.min(330, Math.max(170, (b.width - b.height * 1.3226) / 2 - 18 + b.height * .006))), h = Math.round(Math.min(b.height * .84, w * 3.1)); return { x: b.x + b.width - w - 10, y: b.y + Math.round((b.height - h) / 2), width: w, height: h };
}
function sincQuiz() {
  if (!querQuiz()) { if (viva(quizJ)) quizJ.destroy(); quizJ = null; return; } if (viva(quizJ)) { if (quizJ.pronta) mostrarJ(quizJ); return; }
  const q = quizJ = sobre('quiz', lugarQuiz(), null, 'ui/quiz.html'); q.setIgnoreMouseEvents(false); q.webContents.on('did-finish-load', () => { if (viva(q)) { q.pronta = true; mostrarJ(q); } });
}
function sincHud() {
  if (E.vivo || E.carga) aFrente = jogoFrente();
  sincQuiz();
  if (presas !== querTeclas()) atalhos(); const qc = querCarga();
  if (!E.vivo && !qc) { for (const j of [hud, quadro]) if (viva(j)) j.destroy(); hud = quadro = null; return; }
  if (querHud()) { if (!viva(hud)) { hud = sobre('hud', lugarHud()); hud.webContents.on('did-finish-load', () => { if (viva(hud) && querHud()) hud.showInactive(); }); } else { porBounds(); if (!hud.isVisible()) hud.showInactive(); } } else if (viva(hud) && hud.isVisible()) hud.hide();
  if ((painelAberto || qc) && !viva(quadro)) { const q = quadro = sobre('quadro', ecra().bounds, { query: { quadro: '1' } }); q.webContents.on('did-finish-load', () => { if (viva(q)) { q.pronta = true; mostrarJ(q); } }); } else if (!painelAberto && !qc && viva(quadro)) { quadro.destroy(); quadro = null; } else if (viva(quadro) && quadro.pronta) mostrarJ(quadro);
}
const alternarPainel = () => { if (E.carga && cfg.carga) { E.carga.aberta = !E.carga.aberta; sincHud(); return enviar(); } if (!E.vivo) return; painelAberto = !painelAberto; sincHud(); enviar(); if (painelAberto && naPartida) verVivo().then(enviar, () => {}); };
const alternarHud = () => { cfg.hud = !cfg.hud; guardarCfg(); sincHud(); enviar(); };
const alternarMini = () => { cfg.mini = !cfg.mini; if (!cfg.hud) cfg.hud = true; guardarCfg(); sincHud(); enviar(); };
const SITIOS = [{ x: 50, y: .6 }, { x: 99.6, y: 8 }, { x: 99.6, y: 66 }, { x: .4, y: 66 }, { x: .4, y: 8 }];
const mudarCanto = () => { if (cfg.forma !== 'coluna') { const a = cfg.forma === 'baixo'; if (a || (cfg.pos.x === SITIOS[0].x && cfg.pos.y === SITIOS[0].y)) { cfg.forma = a ? 'barra' : 'baixo'; if (a) cfg.pos = SITIOS[1]; guardarCfg(); sincHud(); return enviar(); } } const i = SITIOS.findIndex(s => s.x === cfg.pos.x && s.y === cfg.pos.y); cfg.pos = SITIOS[(i + 1) % SITIOS.length]; guardarCfg(); sincHud(); enviar(); };
const alternarJanela = () => { if (viva(janela) && janela.isVisible() && janela.isFocused()) janela.close(); else abrir(); };
// As teclas do jogo só ficam presas durante uma partida; fora dela continuam livres para os outros programas.
const mudarCaminho = () => { if (!E.vivo || !E.vivo.caminho) return; cfg.caminho = S.ESCOLHAS[(S.ESCOLHAS.indexOf(cfg.caminho) + 1) % 4]; guardarCfg(); E.vivo = { ...E.vivo, caminho: caminhoDe(E.vivo.eu.campeao, E.vivo.caminho.eq) }; enviar(); };
const TECLAS = { caminho: mudarCaminho, janela: () => alternarJanela(), painel: alternarPainel, hud: alternarHud, mini: alternarMini, canto: mudarCanto, build: () => trocar(), foco: () => porFoco(!cfg.foco, true) }; let presas = false; const querTeclas = () => (!!E.vivo || (!!E.carga && cfg.carga)) && (aFrente || minhaFrente);
function atalhos() {
  globalShortcut.unregisterAll(); const mau = []; presas = querTeclas();
  for (const [k, f] of Object.entries(TECLAS)) { let ok = false; try { ok = globalShortcut.register(cfg.atalhos[k], f); } catch {} if (!ok) mau.push(k); }
  if (!presas) for (const k in TECLAS) if (!mau.includes(k) && !(k === 'foco' && E.ligado)) globalShortcut.unregister(cfg.atalhos[k]);
  return mau;
}
// Um jogo em ecrã inteiro volta a pôr-se em primeiro; a sobreposição regressa ao topo sem lhe tirar o foco.
// Só insiste a cada segundo logo depois de aparecer; a seguir chega de 10 em 10, para não pesar no jogo.
let visto = 0, topo = 0; setInterval(() => { const l = [hud, quadro, quizJ].filter(j => viva(j) && j.isVisible()), a = Date.now(); if (!l.length) { visto = 0; return; } if (!visto) visto = a; if (a - visto > 30000 && a - topo < 10000) return; topo = a; for (const j of l) { j.setAlwaysOnTop(true, 'screen-saver'); j.moveTop(); } }, 1000);
// Em ecrã inteiro exclusivo o Windows não deixa nada ficar por cima do jogo. Só quem o escolher nas Definições é que tem o LoL passado a Sem Limites antes de cada partida.
let aMudarEcra = false; const emPartida = () => naPartida || ['InProgress', 'GameStart', 'Reconnect'].includes(E.fase);
const verEcra = async () => {
  E.ecra = Ecra.ver(lcu.pasta || cfg.lol);
  if (cfg.semLimites && E.ecra === 'inteiro' && lcu.sessao && !E.exemplo && !emPartida() && !aMudarEcra) { aMudarEcra = true; try { if (await Ecra.mudar(lcu, lcu.pasta || cfg.lol, 'semlimites')) E.ecraMudado = true; E.ecra = Ecra.ver(lcu.pasta || cfg.lol); } finally { aMudarEcra = false; } }
  enviar();
};

ipcMain.handle('dados', () => dados);
ipcMain.handle('amostra', () => ({ vivo: require('./src/exemplo.js').fazer(dados, A).vivo, sessao: { recente: true, m: { vitorias: 3, n: 4 }, lp: 41 }, stream: (() => { const x = require('./src/exemplo.js').fazer(dados, A), r = bruto; bruto = null; const s = estadoStream(x, { sessao: { recente: true, m: { vitorias: 3, n: 4 }, lp: 41 }, lp: [] }, { i: 0, l: [{ runa: sugestao(dados.campeoes.find(c => c.id === x.vivo.eu.campeao), 'MIDDLE').runas[0] }] }); bruto = r; return s; })() })); // para a pré-visualização
ipcMain.handle('streamLink', async (_, p) => { if (!Object.hasOwn(PECAS, p)) return false; if (!cfg.stream) { cfg.stream = true; guardarCfg(); await sincStream(); } await clipboard.writeText(stream.url(p)); return true; });
ipcMain.handle('obs', async (_, que, m = {}) => { // que: por, tirar ou esquecer
  if (!obs) return { erro: 'Não encontrei o OBS. Abre-o e liga o servidor WebSocket.' }; if (que === 'esquecer') { obs.esquecer(); enviar(); return {}; }
  const porta = +m.porta, c = { senha: typeof m.senha === 'string' && m.senha ? m.senha.trim().slice(0, 200) : obs.c.senha, porta: porta > 0 && porta < 65536 ? porta : obs.c.porta };
  try {
    if (que === 'tirar') { const n = await obs.tirar(c); return { msg: n ? 'Painéis tirados do OBS.' : 'O OBS não tinha painéis da app.' }; }
    const l = cfg.streamPecas.filter(p => Object.hasOwn(PECAS, p)); if (!l.length) return { erro: 'Escolhe pelo menos um painel.' };
    cfg.stream = true; guardarCfg(); await sincStream(); if (stream.erro) return { erro: stream.erro };
    await obs.adicionar(l, p => stream.url(p), c); obs.guardar(c); enviar(); return { msg: 'Já estão no OBS, na cena que tens aberta.' };
  } catch (e) { return { erro: e.message }; }
});
ipcMain.handle('trocar', (_, i) => trocar(+i));
ipcMain.handle('pronto', e => ({ ...E, ...(viva(quadro) && e.sender === quadro.webContents ? { carga: querCarga() ? E.carga : null } : {}), builds: buildsVivo(), cfg: cfgUi(), painel: painelAberto, ecras }));
ipcMain.on('tamanho', (e, w, h) => { if (viva(hud) && e.sender === hud.webContents && w > 20 && h > 10 && w < 4000 && h < 2000 && (Math.abs(h - tam.h) > 1 || Math.abs(w - tam.w) > 1)) { tam = { w: Math.ceil(w), h: Math.ceil(h) }; hud.setBounds(lugarHud()); } });
ipcMain.handle('melhores', async (_, rota) => { try { return { l: await builds.melhores(String(rota), dados.versao, porNome) }; } catch { return { erro: true }; } });
ipcMain.handle('guia', (_, id, rota, quanto) => guia(+id, String(rota || ''), +quanto || 0));
ipcMain.handle('importar', (_, que, id, rota, k) => importar(String(que), +id, String(rota || ''), String(k || '')));
ipcMain.handle('guardarMinha', (_, b) => { const x = minhas.por(b || {}, dados); E.minhas = minhas.l; enviar(); return x; });
ipcMain.handle('tirarMinha', (_, id) => { minhas.tirar(String(id)); E.minhas = minhas.l; enviar(); });
ipcMain.handle('copiarCodigo', async (_, id) => { const c = minhas.codigo(String(id)); if (c) await clipboard.writeText(c); return !!c; });
ipcMain.handle('lerCodigo', async () => lerCodigo(String(await clipboard.readText()).slice(0, 6000), dados));
ipcMain.handle('paginaAtual', async () => { // a página de runas que está escolhida no cliente
  if (!E.ligado || E.exemplo) return { erro: 'Abre primeiro o cliente do LoL.' }; const p = await lcu.tenta('/lol-perks/v1/currentpage');
  return p && p.selectedPerkIds && p.selectedPerkIds.length === 9 ? { nome: p.name, runa: { estilo: p.primaryStyleId, segundo: p.subStyleId, runas: p.selectedPerkIds } } : { erro: 'Não há nenhuma página completa escolhida no cliente.' };
});
ipcMain.handle('relatorio', (_, id) => relatorio(+id));
ipcMain.handle('procurar', async (_, t) => {
  const [n, g] = String(t).split('#').map(x => x.trim()); if (!n || !g) return { erro: 'Escreve o Riot ID completo, com a tag. Por exemplo: Nome#EUW.' };
  if (E.exemplo) return { erro: 'No modo de exemplo não dá para procurar jogadores.' }; if (!E.ligado) return { erro: 'Abre o cliente do LoL para procurares jogadores.' };
  const u = await lcu.procurarJogador(n, g); if (!u) return { erro: 'Não encontrei esse jogador na tua região.' };
  const [s, r, h] = await Promise.all([lcu.tenta('/lol-summoner/v2/summoners/puuid/' + encodeURIComponent(u)), lcu.rank(u), lcu.historico(u, 20)]), l = A.doHistorico(h).filter(x => x.fila); // sem jogos personalizados: são privados
  return { nome: (s && s.gameName) || n, tag: (s && s.tagLine) || g, icone: s && s.profileIconId, rank: r && r.queueMap ? { solo: r.queueMap.RANKED_SOLO_5x5 } : null, medias: A.medias(l), campeoes: A.porCampeao(l).slice(0, 8) };
});
ipcMain.handle('resumo', (_, id) => { const r = fazResumo(id); enviar(); verOuro(); return r; });
// ---- Focus mode e energia ----
let focoDe = -1; const porEnergia = async () => { if (!cfg.energia || cfg.energiaAntes) return; const a = await Desempenho.energiaMax(); if (a) { cfg.energiaAntes = a; guardarCfg(); if (!naPartida) reporEnergia(); } }, reporEnergia = () => { if (!cfg.energiaAntes) return; Desempenho.porEnergia(cfg.energiaAntes); cfg.energiaAntes = ''; guardarCfg(); };
// Um só interruptor: vale já, se houver partida, e para as seguintes.
let focoQ = 0; const avisoFoco = () => { focoQ = Date.now(); setTimeout(enviar, 5100); }; // diz por cima do jogo que se ligou ou desligou, e sai sozinho
function porFoco(v, tecla) {
  cfg.foco = v; guardarCfg(); if (naPartida) { if (v) entrarFoco(); else { sairFoco(); avisoFoco(); } } menuTab(); enviar();
  if (tecla && !naPartida && Notification.isSupported()) new Notification({ title: 'Focus mode', body: L(v ? 'Ligado. Começa quando a partida começar.' : 'Desligado.'), silent: true, icon: icone }).show();
}
function entrarFoco() { if (cfg.foco) { if (foco.ligar(cfg.focoApps)) avisoFoco(); if (viva(janela) && janela.isVisible()) janela.minimize(); } E.foco = foco.ligado; porEnergia().catch(() => {}); }
function sairFoco() { foco.desligar(); E.foco = false; if (!naPartida || app.saindo) reporEnergia(); }
if (cfg.energiaAntes) reporEnergia(); // a app fechou a meio de uma partida
// O cliente do LoL gasta placa gráfica durante o jogo: modo leve sempre, e minimizado depois de a partida começar.
let clienteMin = false; async function sincCliente() {
  if (E.exemplo || naPartida || !lcu.sessao || !['None', 'Lobby', 'EndOfGame'].includes(E.fase)) return;
  if (cfg.clienteLeve && await lcu.leve(true)) { cfg.clienteMudado = true; guardarCfg(); } else if (!cfg.clienteLeve && cfg.clienteMudado && await lcu.leve(false) !== null) { cfg.clienteMudado = false; guardarCfg(); }
}
const minCliente = async () => { if (cfg.clienteLeve && !clienteMin && !E.exemplo) clienteMin = await lcu.janela('minimize'); }, verCliente = () => { if (clienteMin) { clienteMin = false; lcu.janela('show'); } };
const lolP = () => lcu.pasta || cfg.lol || 'C:\\Riot Games\\League of Legends';
ipcMain.handle('desempenho', async (_, m) => { if (m && 'janela' in m) await Desempenho.porJanela(lolP(), !!m.janela); return { janela: await Desempenho.janela(lolP()), bateria: powerMonitor.isOnBatteryPower(), apps: foco.abertas(), pode: !!foco.w }; });
ipcMain.handle('fps', async () => naPartida ? null : Fps.juntar(await Fps.ler(lcu.pasta || cfg.lol || 'C:\\Riot Games\\League of Legends')));
ipcMain.handle('cfg', async (_, m) => {
  const lg = cfg.lingua, antigos = cfg.atalhos; for (const k of Object.keys(m)) if (k in CFG && !['meus', 'v', 'dicas'].includes(k) && typeof m[k] === typeof CFG[k]) cfg[k] = m[k]; for (const k of ['quizTemas', 'focoApps', 'streamPecas']) if (!Array.isArray(cfg[k])) cfg[k] = CFG[k]; cfg.focoApps = cfg.focoApps.map(String).filter(Boolean).slice(0, 30); if ('foco' in m) porFoco(!!cfg.foco); if ('clienteLeve' in m) sincCliente().catch(() => {}); cfg.pos = { x: Math.min(100, Math.max(0, +cfg.pos.x || 0)), y: Math.min(100, Math.max(0, +cfg.pos.y || 0)) }; if ('tema' in m && !('cor' in m)) cfg.cor = '';
  if (!S.ESCOLHAS.includes(cfg.caminho)) cfg.caminho = 'usado'; if ('caminho' in m && E.vivo && E.vivo.caminho) E.vivo = { ...E.vivo, caminho: caminhoDe(E.vivo.eu.campeao, E.vivo.caminho.eq) };
  let mau = []; if ('atalhos' in m) { mau = atalhos(); if (mau.length) { cfg.atalhos = antigos; atalhos(); } } guardarCfg();
  if (cfg.lingua !== lg) { dados = await carregar(PASTA, cfg.lingua); for (const j of [janela, hud, quadro, quizJ]) if (viva(j)) j.webContents.send('dados', dados); }
  if ('stream' in m) await sincStream();
  if (m.semLimites) verEcra().catch(() => {});
  if ('idioma' in m) menuTab();
  if ('arranque' in m) { arranque(cfg.arranque); lerArranque(); }
  if ('lol' in m) lcu.sessao = null; sincHud(); enviar(); return { mau };
});
ipcMain.handle('imagem', async () => { // cria um tema novo a partir de uma imagem da pessoa
  const r = await dialog.showOpenDialog(janela, { title: L('Escolher imagem para o tema'), filters: [{ name: L('Imagens'), extensions: ['png', 'jpg', 'jpeg', 'webp'] }], properties: ['openFile'] }); if (r.canceled) return;
  const t = temas.criar(nativeImage.createFromPath(r.filePaths[0]), path.parse(r.filePaths[0]).name); if (!t) return { erro: 'Não consegui abrir essa imagem.' };
  cfg.tema = 'meu:' + t.id; cfg.cor = ''; guardarCfg(); enviar();
});
ipcMain.handle('temaMeu', (_, id, m) => { const t = cfg.meus.find(x => x.id === id); if (!t) return; if (m === null) { temas.tirar(id); if (cfg.tema === 'meu:' + id) cfg.tema = 'aw'; } else if (typeof m === 'string' && m.trim()) t.nome = m.trim().slice(0, 28); guardarCfg(); enviar(); });
ipcMain.handle('pasta', async () => { const r = await dialog.showOpenDialog(janela, { title: L('Pasta do League of Legends'), properties: ['openDirectory'] }); if (!r.canceled) { cfg.lol = r.filePaths[0]; guardarCfg(); lcu.sessao = null; enviar(); } });
ipcMain.handle('exemplo', (_, sim) => {
  if (sim) { const x = require('./src/exemplo.js').fazer(dados, A); Object.assign(E, x, { exemplo: true, ligado: false, guardado: false }); jogos = { ...x.jogos }; delete E.jogos; const g = lps; lps = { exemplo: x.lps }; fazTracker(); lps = g; delete E.lps; bruto = E.bruto; delete E.bruto; plano = E.vivo.plano; habil = E.vivo.habil; partida++; prepararTrocas(E.vivo.eu.campeao, E.vivo.eu.rota).catch(() => {}); }
  else { jogos = ler('jogos.json', {}); Object.assign(E, { exemplo: false, eu: null, rank: null, historico: [], medias: null, campeoes: [], tracker: null, selecao: null, vivo: null, carga: null, olheiro: {}, resumo: null }); painelAberto = false; partida++; trocas = []; bruto = null; plano = []; habil = { ordem: [], max: [] }; restaurar(); }
  sincHud(); enviar();
});
ipcMain.handle('painel', alternarPainel);
ipcMain.handle('regiaoRiot', (_, r) => { if (!Object.hasOwn(R0.ZONA, r)) return; regiaoL = r; regiaoVista = true; gravar('regiao.json', r); if (api) { api.fila = []; api.jogadores = []; } verMedia(); enviar(); });
ipcMain.handle('chaveRiot', (_, t) => { if (!api) return {}; if (t === null) { api.tirar(); verMedia(); enviar(); return {}; } const r = api.por(t); verMedia(); enviar(); return r; });
ipcMain.handle('admin', () => new Promise(ok => { // se o jogo corre como administrador, as teclas só chegam a quem também corre assim
  if (process.platform !== 'win32') return ok({ erro: 'Só no Windows.' });
  app.releaseSingleInstanceLock(); require('child_process').execFile('powershell', ['-NoProfile', '-Command', `Start-Process -FilePath '${process.execPath.replace(/'/g, "''")}' -Verb RunAs`], { windowsHide: true }, e => { if (!e) return app.exit(0); app.requestSingleInstanceLock(); ok({ erro: 'Não deste autorização, ficou como estava.' }); });
}));
ipcMain.handle('modoEcra', async (_, m) => {
  cfg.semLimites = m === 'semlimites'; cfg.ecraVisto = true; E.ecraMudado = false; guardarCfg();
  if (emPartida()) return { erro: 'Estás em jogo. Muda no próprio jogo: Esc, Vídeo, Modo de janela.' };
  const ok = await Ecra.mudar(lcu, lcu.pasta || cfg.lol, String(m)); await verEcra(); return ok ? {} : { erro: 'Não consegui mudar. Dentro do jogo: Esc, Vídeo, Modo de janela.' };
});
ipcMain.handle('apagar', () => { // tudo o que o AW Runes guardou sobre contas e jogos; as definições ficam
  if (E.exemplo) return { erro: 'Sai primeiro do modo de exemplo.' };
  for (const n of ['jogos.json', 'lp.json', 'ultimo.json', 'builds.json']) fs.rmSync(F(n), { force: true });
  if (api) api.apagar(); nuvem.apagar(); selva.apagar(); verMedia(); jogos = {}; lps = {}; for (const k in rels) delete rels[k]; builds.c = {}; Object.assign(E, { guardado: false, eu: null, rank: null, historico: [], medias: null, campeoes: [], tracker: null, resumo: null }); enviar(); return {};
});
ipcMain.handle('recarregar', e => { setImmediate(() => { if (!e.sender.isDestroyed()) e.sender.reload(); }); }); // ao mudar de idioma
ipcMain.handle('procurarNova', () => { if (!naPartida) nova.procurar(); });
ipcMain.handle('instalarNova', () => { if (!naPartida && nova.instalar(true)) app.quit(); });

const menuTab = () => { if (tabuleiro) tabuleiro.setContextMenu(Menu.buildFromTemplate([{ label: L('Abrir o AW Runes'), click: () => abrir() }, { label: L('Mostrar ou esconder no jogo'), click: alternarHud }, { label: 'Focus mode', type: 'checkbox', checked: cfg.foco, click: () => porFoco(!cfg.foco) }, { label: L('Procurar atualizações'), click: () => { abrir(); if (!naPartida) nova.procurar(); } }, { type: 'separator' }, { label: L('Sair'), click: () => app.quit() }])); };
app.on('before-quit', () => { app.saindo = true; sairFoco(); });
app.on('second-instance', () => abrir());
app.on('window-all-closed', () => {});
app.on('will-quit', () => { stream.desligar(); if (api) api.gravar(); globalShortcut.unregisterAll(); if (cfg.atualiza && !naPartida) nova.instalar(false); }); // ao sair, instala o que já estiver descarregado
app.whenReady().then(async () => {
  app.setAppUserModelId('pt.awdigital.awrunes'); Menu.setApplicationMenu(null);
  dados = await carregar(PASTA, cfg.lingua);
  if (cfg.arranque) arranque(true); // versões antigas abriam a janela no arranque
  lerArranque(); restaurar(); if (!process.argv.includes('--escondida')) abrir();
  try { tabuleiro = new Tray(icone); tabuleiro.setToolTip('AW Runes'); tabuleiro.on('click', () => abrir()); menuTab(); } catch {}
  atalhos(); const vEcras = () => { ecras = screen.getAllDisplays().map((d, i) => ({ id: d.id, nome: `Ecrã ${i + 1}, ${d.size.width} x ${d.size.height}` })); enviar(); }; vEcras(); screen.on('display-added', vEcras); screen.on('display-removed', vEcras);
  obs = new Obs(PASTA, cofre()); sincStream(); fazRiot(); ciclo(); setTimeout(verNova, 5000); setInterval(verNova, 6 * 36e5);
});
