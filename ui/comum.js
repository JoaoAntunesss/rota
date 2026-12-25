let D, X = {}; const $ = s => document.querySelector(s);
const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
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
const pcV = (v, n) => n ? Math.round(v / n * 100) : 0;
const pm = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
// Sem rede não ficam ícones partidos: fica só o quadrado do fundo.
document.addEventListener('error', e => { const t = e.target; if (t.tagName === 'IMG' && !t.src.startsWith('data:')) t.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'; }, true);
const tecla = a => a.replace('Control', 'Ctrl').split('+').join(' ');
function tema(cfg) {
  const r = document.documentElement; r.dataset.tema = cfg.tema === 'meu' && !cfg.imagem ? 'aw' : cfg.tema;
  r.style.setProperty('--minha', cfg.imagem ? `url("${cfg.imagem}")` : 'none');
  if (cfg.cor) { const h = cfg.cor, l = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); r.style.setProperty('--cor', h); r.style.setProperty('--sobre', l[0] * .3 + l[1] * .59 + l[2] * .11 > 140 ? '#14161c' : '#fff'); } else { r.style.removeProperty('--cor'); r.style.removeProperty('--sobre'); }
}
