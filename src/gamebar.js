// Barra em ecrã inteiro: um painel da Game Bar do Windows, que é quem o põe por cima do jogo.
// Aqui só se escreve um ficheiro na pasta desse painel; nada toca no LoL.
const fs = require('fs'), path = require('path');
const RAIZ = process.env.ROTA_PACOTES || path.join(process.env.LOCALAPPDATA || '', 'Packages'), RX = /AWRunes_[a-z0-9]{13}$/i;
class GameBar {
  constructor() { this.pfn = ''; this.visto = 0; this.ultimo = ''; }
  procurar() { if (Date.now() - this.visto < 15000) return this.pfn; this.visto = Date.now(); try { this.pfn = fs.readdirSync(RAIZ).find(n => RX.test(n)) || ''; } catch { this.pfn = ''; } return this.pfn; }
  f(n) { return path.join(RAIZ, this.pfn, 'LocalState', n); }
  // O painel escreve de 5 em 5 segundos se está aberto e se ficou preso.
  resumo() { if (!this.procurar()) return { tem: false }; let p = null; try { p = JSON.parse(fs.readFileSync(this.f('painel.json'), 'utf8')); } catch {} const aberto = !!p && Date.now() - p.ts < 15000; return { tem: true, aberto, preso: aberto && !!p.preso, jaPreso: !!(p && p.preso) }; }
  url() { return `ms-gamebar://launch/activate/${this.pfn}_App_Barra`; }
  escrever(o) { if (!this.procurar()) return; const t = JSON.stringify(o); if (!o.jogo && t === this.ultimo) return; this.ultimo = t; try { fs.mkdirSync(path.dirname(this.f('x')), { recursive: true }); fs.writeFileSync(this.f('barra.tmp'), JSON.stringify({ ts: Date.now(), ...o })); fs.renameSync(this.f('barra.tmp'), this.f('barra.json')); } catch {} }
}
// As mesmas peças da barra normal (ui/hudvista.js), já com o texto pronto a mostrar.
function pecas(v, c, dados, ses, L) {
  const b = c.blocos, l = [], n1 = x => L((+x || 0).toFixed(1).replace('.', ',')), hex = { sim: '#5fe0a6', nao: '#ff8078', ja: '#ffcb52' };
  for (const o of v.objetivos.filter(o => o.inicio ? b.selva : b.objetivos).slice(0, c.mini ? 1 : 3)) l.push({ i: o.id, a: o.efeito ? L('efeito') : '', t: o.inicio || o.efeito ? '' : L('No mapa'), ...(o.falta ? { ate: Date.now() + o.falta * 1000 } : {}), c: o.efeito ? o.efeito === 'nosso' ? '#7be7b6' : '#ff9a95' : !o.falta ? hex.sim : o.falta <= 60 ? hex.ja : '#f3f5fa' });
  if (b.item && v.prox) l.push({ u: `${dados.cdn}item/${v.prox.id}.png`, t: L(v.prox.falta ? `Faltam ${v.prox.falta}` : 'Já tens ouro'), c: v.prox.falta ? '#f3f5fa' : hex.sim });
  if (!c.mini) {
    if (b.habilidade && v.habil && v.habil.max.length) l.push({ k: v.habil.max });
    if (b.cs && v.t > 90) { const d = v.mediaCs ? v.eu.csm - v.mediaCs : 0; l.push({ a: 'CS/min', t: n1(v.eu.csm), c: d > .1 ? hex.sim : d < -.1 ? hex.nao : '#f3f5fa' }); }
    if (b.sessao && ses && ses.recente) l.push({ a: L('Hoje'), t: `${L(ses.m.vitorias + ' V')} ${L(ses.m.n - ses.m.vitorias + ' D')}` });
  }
  return l;
}
module.exports = { GameBar, pecas };
