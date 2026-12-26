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

// Os dez jogadores no carregamento: usado na app e por cima do jogo.
const cartaJ = p => { const c = p.com || { n: 0 }, r = p.rank; return `<div class="cj ${p.eu ? 'eu' : ''} ${p.grupo ? 'gp gp' + (p.grupo - 1) % 4 : ''}"><div class="ct">${cImg(p.campeao)}<div><b>${esc(camp(p.campeao).nome)}</b><span class="s">${p.eu ? 'Tu' : ROTAS[p.rota] || ''}${p.eu && ROTAS[p.rota] ? ', ' + ROTAS[p.rota].toLowerCase() : ''}</span></div></div>
  ${p.estado === 'espera' ? '<p class="s">A ver os jogos.</p>' : p.estado === 'escondido' ? '<p class="s">Escondido</p>' : `<div class="cr"><b>${r ? rk(r.tier, r.div) : 'Sem rank'}</b>${r ? `<span class="s">${pcV(r.v, r.v + r.d)}% em ${r.v + r.d}</span>` : ''}</div><span class="pts" title="Jogos recentes, o último à esquerda">${(p.recentes || []).map(g => `<i class="${g ? 'g' : ''}"></i>`).join('')}</span><p class="cc2">${c.n ? `<b class="${c.v * 2 >= c.n ? 'g' : 'p'}">${pcV(c.v, c.n)}%</b> <span class="s">em ${c.n} com ele</span>` : '<span class="s">Sem jogos recentes com ele</span>'}</p>${(p.etiquetas || []).filter(e => e.bom !== undefined).slice(0, 1).map(e => `<span class="et ${e.bom ? 'g' : 'p'}">${esc(e.t)}</span>`).join('')}`}${p.grupo ? '<span class="jt">Jogam juntos</span>' : ''}</div>`; };
const cargaV = c => `<div class="cgv">${[0, 1].map(e => `<section><h2>${e ? 'Adversários' : 'A tua equipa'}</h2><div class="cjs">${c.j.filter(p => p.equipa === e).map(cartaJ).join('')}</div></section>`).join('')}</div>`;
