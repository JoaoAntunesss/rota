let D, X = {}; const $ = s => document.querySelector(s);
const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Os nomes das pessoas levam um sinal invisível para nunca serem traduzidos.
const nm = t => esc(t) + '\u2060', emIngles = () => !!(X.cfg && X.cfg.idioma === 'en'), tr = t => emIngles() ? ingles(t) : t;
const num = (x, c = 1) => (+x || 0).toFixed(c).replace('.', ','), mil = x => Math.abs(x) >= 1000 ? num(x / 1000) + ' mil' : String(Math.round(x));
const rel = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const camp = id => D.campeoes.find(c => c.id === id) || { nome: 'Campeão', chave: '' };
const cImg = (id, k = '') => { const c = camp(id); return c.chave ? `<img class="cp ${k}" src="${D.cdn}champion/${c.chave}.png" alt="${esc(c.nome)}" title="${esc(c.nome)}">` : `<span class="cp ${k}"></span>`; };
const iNome = id => (D.itens[id] || { nome: 'Item' }).nome;
const iImg = (id, k = 'it') => `<img class="${k}" src="${D.cdn}item/${id}.png" alt="${esc(iNome(id))}" title="${esc(iNome(id))}">`;
const runaDe = id => { for (const s of D.estilos) for (const f of s.filas) for (const r of f) if (r.id === id) return r; };
const TIER = { IRON: 'Ferro', BRONZE: 'Bronze', SILVER: 'Prata', GOLD: 'Ouro', PLATINUM: 'Platina', EMERALD: 'Esmeralda', DIAMOND: 'Diamante', MASTER: 'Mestre', GRANDMASTER: 'Grão-Mestre', CHALLENGER: 'Desafiante' };
const rk = (t, d) => t && TIER[t] ? TIER[t] + (['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(t) ? '' : ' ' + d) : 'Sem rank';
const ROTAS = { TOP: 'Topo', JUNGLE: 'Selva', MIDDLE: 'Meio', BOTTOM: 'Atirador', UTILITY: 'Suporte' };
const pct = x => x == null ? '' : (x < .1 ? num(x * 100) : Math.round(x * 100)) + '%';
const nomeTroca = b => b.tipo === 'minha' ? b.nome : (runaDe(b.runa.runas[0]) || { nome: 'Build' }).nome;
const rotaTroca = b => ({ ...ROTAS, ARAM: 'ARAM' }[b.rota] || '');
// A Riot esconde as derrotas dos outros jogadores (vêm a zero): aí só se podem mostrar as vitórias.
const ganhosR = r => !r ? '' : r.d ? pcV(r.v, r.v + r.d) + '% ganhos' : r.v ? `${r.v} ${r.v === 1 ? 'vitória' : 'vitórias'}` : '';
const pcV = (v, n) => n ? Math.round(v / n * 100) : 0;
const pm = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
// Sem rede não ficam ícones partidos: fica só o quadrado do fundo.
document.addEventListener('error', e => { const t = e.target; if (t.tagName === 'IMG' && !t.src.startsWith('data:')) t.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'; }, true);
const tecla = a => a.replace('Control', 'Ctrl').split('+').join(' ');
const FRAG = { 5008: ['Força adaptativa', 'AdaptiveForce'], 5005: ['Velocidade de ataque', 'AttackSpeed'], 5007: ['Aceleração de habilidades', 'CDRScaling'], 5010: ['Velocidade de movimento', 'MovementSpeed'], 5001: ['Vida que cresce com o nível', 'HealthScaling'], 5011: ['Vida', 'HealthPlus'], 5013: ['Tenacidade', 'Tenacity'] }, FRAGS = [[5008, 5005, 5007], [5008, 5010, 5001], [5011, 5013, 5001]];
const rIcone = id => { const x = runaDe(id), f = FRAG[id]; return x ? [x.nome, D.runasCdn + x.img] : f ? [f[0], `${D.runasCdn}perk-images/StatMods/StatMods${f[1]}Icon.png`] : ['', '']; };
const rImg = (id, k = '') => { const [n, u] = rIcone(id); return `<img class="${k}" src="${u}" alt="${esc(n)}" title="${esc(n)}">`; };
const eImg = (id, k = '') => { const s = D.estilos.find(x => x.id === id); return s ? `<img class="${k}" src="${D.runasCdn}${s.img}" alt="${esc(s.nome)}" title="${esc(s.nome)}">` : ''; };
const fImg = (id, k = 'ft') => D.feiticos[id] ? `<img class="${k}" src="${D.cdn}spell/${D.feiticos[id].img}.png" alt="${esc(D.feiticos[id].nome)}" title="${esc(D.feiticos[id].nome)}">` : '';
const arte = id => { const c = camp(id); return c.chave ? `url("${D.runasCdn}champion/splash/${c.chave}_0.jpg")` : 'none'; };
function tema(cfg) {
  document.documentElement.lang = cfg.idioma === 'en' ? 'en' : 'pt-PT'; const r = document.documentElement, meu = /^meu:/.test(cfg.tema) && (cfg.meus || []).find(t => 'meu:' + t.id === cfg.tema); r.dataset.tema = meu && cfg.imagem ? 'meu' : /^meu/.test(cfg.tema) ? 'aw' : cfg.tema;
  r.style.setProperty('--minha', cfg.imagem ? `url("${cfg.imagem}")` : 'none'); const cor = cfg.cor || (meu && meu.cor);
  if (cor) { const l = [1, 3, 5].map(i => parseInt(cor.slice(i, i + 2), 16)); r.style.setProperty('--cor', cor); r.style.setProperty('--sobre', l[0] * .3 + l[1] * .59 + l[2] * .11 > 140 ? '#14161c' : '#fff'); } else { r.style.removeProperty('--cor'); r.style.removeProperty('--sobre'); }
}

// Emblemas oficiais dos ranks, guardados com a app.
const emb = (t, k = '') => t && TIER[t] ? `<img class="emb ${k}" src="img/rank/${t.toLowerCase()}.webp" alt="" title="${TIER[t]}">` : `<span class="emb ${k}"></span>`;
// Os dez jogadores no carregamento, rota contra rota: usado na app e por cima do jogo.
const ladoC = p => { if (!p) return '<div class="lc"></div>'; const c = p.com || { n: 0 }, r = p.rank, e = (p.etiquetas || []).find(x => x.bom !== undefined);
  const nota = p.estado === 'espera' ? 'A ver os jogos' : p.estado === 'escondido' ? 'Escondido' : e ? `<b class="${e.bom ? 'g' : 'p'}">${esc(e.t)}</b>` : c.n ? `${c.n} ${c.n === 1 ? 'jogo recente' : 'jogos recentes'} com ele` : '';
  return `<div class="lc ${p.equipa ? 'dir' : ''} ${p.eu ? 'eu' : ''} ${p.grupo ? 'gp' + (p.grupo - 1) % 4 : ''}">${cImg(p.campeao)}<div class="nc"><b>${esc(camp(p.campeao).nome)}</b>${nota ? `<span class="s">${nota}</span>` : ''}</div><span class="pts" title="Jogos recentes, o último à esquerda">${(p.recentes || []).map(g => `<i class="${g ? 'g' : ''}"></i>`).join('')}</span><div class="rc">${p.estado === 'visto' ? `<b>${r ? rk(r.tier, r.div) : 'Sem rank'}</b><span class="s">${ganhosR(r)}</span>${p.antes && !(r && r.tier === p.antes) ? `<span class="s">antes ${TIER[p.antes]}</span>` : ''}` : ''}</div>${emb(r && r.tier)}</div>`; };
const cargaV = c => { const a = c.j.filter(p => !p.equipa), b = c.j.filter(p => p.equipa), pares = Object.keys(ROTAS).every(r => a.some(p => p.rota === r) && b.some(p => p.rota === r)) ? Object.keys(ROTAS).map(r => [a.find(p => p.rota === r), b.find(p => p.rota === r), ROTAS[r]]) : Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i], b[i], '']), gs = [...new Set(c.j.map(p => p.grupo).filter(Boolean))];
  return `<div class="cgv"><div class="lt"><b>A tua equipa</b><b>Adversários</b></div>${pares.map(([x, y, r]) => `<div class="lh">${ladoC(x)}<span class="ro">${r}</span>${ladoC(y)}</div>`).join('')}${gs.length ? `<p class="jt">${gs.map(g => `<i class="gp${(g - 1) % 4}"></i>`).join('')}<span>Jogam juntos</span></p>` : ''}</div>`; };
// Uma etiqueta dentro de cada quadrado do ecrã de carregamento. As medidas são partes da altura do ecrã, tiradas de uma captura do jogo a 1920x1080.
const LC = { larg: .226, passo: .2741, desvio: -.006, y: [.068, .552] };
const etiqC = p => { const [f, i, n] = p.lugar, H = innerHeight, z = Math.max(.8, H / 864), w = LC.larg * H, x = innerWidth / 2 + LC.desvio * H + (i - (n - 1) / 2) * LC.passo * H - w / 2, r = p.rank, c = p.com || { n: 0 }, e = (p.etiquetas || []).find(z => z.bom !== undefined);
  return `<div class="ec ${p.eu ? 'eu' : ''} ${p.grupo ? 'gp' + (p.grupo - 1) % 4 : ''}" style="zoom:${z.toFixed(3)};left:${Math.round(x / z)}px;top:${Math.round(LC.y[f] * H / z)}px;width:${Math.round(w / z)}px">${cImg(p.campeao)}<div class="ei"><b>${p.estado === 'escondido' ? 'Escondido' : p.estado === 'espera' ? 'A ver' : r ? rk(r.tier, r.div) : 'Sem rank'}</b>${p.estado === 'visto' && ganhosR(r) ? `<span class="s">${ganhosR(r)}</span>` : ''}</div>${emb(r && r.tier)}${p.estado === 'visto' ? `${(p.recentes || []).length ? `<span class="pts">${p.recentes.map(g => `<i class="${g ? 'g' : ''}"></i>`).join('')}</span>` : ''}${e ? `<span class="en ${e.bom ? 'g' : 'p'}">${esc(e.t)}</span>` : c.n ? `<span class="en s">${c.n} ${c.n === 1 ? 'jogo recente' : 'jogos recentes'} com ele</span>` : ''}` : ''}${p.grupo ? '<span class="ej">Jogam juntos</span>' : ''}</div>`; };
const teclasC = c => `<div class="tkc" style="zoom:${Math.max(.8, innerHeight / 864).toFixed(3)}"><kbd>${tecla(c.atalhos.painel)}</kbd><span>esconde</span></div>`;
const cartasV = c => c.j.map(etiqC).join('');

// Caminho da selva desenhado num mapa pequeno. As posições são as do mapa do jogo, de 0 a 14870.
const CPN = { A: 'Azul', G: 'Gromp', W: 'Lobos', P: 'Raptors', V: 'Vermelho', K: 'Krugs' }, CPP = { A: [3800, 7900], G: [2100, 8450], W: [3800, 6500], P: [7000, 5400], V: [7770, 4000], K: [8400, 2700] };
const CQN = { usado: 'O mais usado', baixo: 'Acabar em baixo', cima: 'Acabar em cima', cedo: 'Atacar cedo' };
const cpp = (k, eq) => { let [x, y] = CPP[k]; if (eq === 200) { x = 14870 - x; y = 14870 - y; } return [x / 148.7, 100 - y / 148.7]; };
const fonteC = c => c.fonte === 'usado' ? `Feito em ${pct(c.uso)} de ${c.de} jogos` : c.fonte === 'teu' ? `O que mais fazes, ${c.n} de ${c.de} jogos` : c.q === 'usado' ? 'Caminho base, ainda sem jogos que cheguem' : c.q === 'cedo' ? 'Três campos e nível 3' : 'Os seis campos';
function mapaC(c) {
  const p = c.passos.map(k => cpp(k, c.eq)), R = 5, seta = p.slice(1).map((b, i) => { const a = p[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; return `M${(a[0] + u[0] * R).toFixed(1)} ${(a[1] + u[1] * R).toFixed(1)}L${(b[0] - u[0] * R).toFixed(1)} ${(b[1] - u[1] * R).toFixed(1)}`; }).join('');
  const f = p.at(-1), cr = c.fim === 'cima' ? [4400 / 148.7, 100 - 9600 / 148.7] : [10500 / 148.7, 100 - 5170 / 148.7], outros = [100, 200].flatMap(e => Object.keys(CPP).filter(k => e !== c.eq || !c.passos.includes(k)).map(k => cpp(k, e)));
  return `<svg class="mpc" viewBox="0 0 100 100" role="img" aria-label="Caminho da selva"><rect width="100" height="100" rx="4" class="ch"/><path d="M10 88V12Q10 10 12 10H88M12 90H88Q90 90 90 88V12M14 86L86 14" class="lr"/><path d="M12 20Q30 30 50 50T80 88" class="ri"/><path d="M0 76Q24 76 24 100H4Q0 100 0 96Z" class="ba"/><path d="M76 0Q76 24 100 24V4Q100 0 96 0Z" class="bv"/>${outros.map(o => `<circle cx="${o[0].toFixed(1)}" cy="${o[1].toFixed(1)}" r="1.9" class="ou"/>`).join('')}<path d="M${f[0].toFixed(1)} ${f[1].toFixed(1)}L${cr[0].toFixed(1)} ${cr[1].toFixed(1)}" class="dp"/><circle cx="${cr[0].toFixed(1)}" cy="${cr[1].toFixed(1)}" r="2.6" class="cr"/><path d="${seta}" class="sl"/>${p.map((a, i) => `<g class="c${c.passos[i]}"><circle cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}" r="4.5"/><text x="${a[0].toFixed(1)}" y="${(a[1] + 2.25).toFixed(1)}">${i + 1}</text></g>`).join('')}</svg>`;
}
const passosC = c => `<ol class="psc">${c.passos.map((k, i) => `<li class="c${k}"><i>${i + 1}</i><b>${CPN[k]}</b></li>`).join('')}<li class="dpl"><i></i><b>${c.fim === 'cima' ? 'Caranguejo de cima' : 'Caranguejo de baixo'}</b><em>2:55</em></li></ol>`;
