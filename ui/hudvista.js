// Desenho da sobreposição: usado dentro do jogo e na pré-visualização das Definições.
const sinal = x => (x > 0 ? '+' : x < 0 ? '−' : '') + mil(Math.abs(x)), cls = x => x > 0 ? 'g' : x < 0 ? 'p' : '';
const GL = {
  dragao: '<path d="M10 19l-4-6-4.500-3L5 8.500 2 2l6 4 2-3 2 3 6-4-3 6.500 3.500 1.500-4.500 3zM7.500 9.500l1.500 2h-2zM12.500 9.500l.5 2h-2z" fill-rule="evenodd"/>',
  barao: '<path d="M2 2c0 4 1.500 6 3.500 7L5 13l5 6 5-6-.5-4C16.500 8 18 6 18 2l-4 4.500h-8zM6.500 10l2.500 2-2 .7zM13.500 10L11 12l2 .7z" fill-rule="evenodd"/>',
  arauto: '<path d="M10 4C5 4 1 10 1 10s4 6 9 6 9-6 9-6-4-6-9-6zm0 2.500a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7zM10 8l1 2-1 2-1-2z" fill-rule="evenodd"/>',
  larvas: '<path d="M4 15a3 3 0 1 1 2.200-5A3.500 3.500 0 0 1 9 5.500 4 4 0 0 1 16 5l2.500-1-1 2.500A4 4 0 0 1 13 11a3.500 3.500 0 0 1-3.500 2.800A3 3 0 0 1 4 15zM13.500 6.500a1 1 0 1 0 0 2 1 1 0 0 0 0-2z" fill-rule="evenodd"/>',
  inibidor: '<path d="M10 1l6 7-6 11L4 8zM10 4.500L7 8l3 6z" fill-rule="evenodd"/>',
  selva: '<path d="M17.500 2.500C8 2.500 3 7 3 12c0 1.200.3 2.300.8 3.200L2 18l1.200.8 1.900-2.600C10 18.500 18.500 15 17.500 2.500zM6 13.500C7.500 10 10 8 14 6.500 11 9 8.500 11 7 14z" fill-rule="evenodd"/>',
  caranguejo: '<path d="M10 7c4 0 6.500 2.300 6.500 5s-2.500 4-6.500 4-6.500-1.300-6.500-4S6 7 10 7zM2 2l3.500 1L6 6.500 4.500 7.500 2 5.500zM18 2l-3.500 1L14 6.500l1.500 1 2.500-2zM1 12l1.800.5v1.500L.8 15zM19 12l-1.800.5v1.500l2 1z"/>',
  onda: '<path d="M16.500 1.500l2 2-8 9 1.500 1.500-1.500 1.500-2-2L5 17l-2-2 3.500-3.500-2-2L6 8l1.500 1.500z"/>'
};
GL.anciao = GL.dragao;
const gl = id => `<svg class="gl o-${id}" viewBox="0 0 20 20" aria-hidden="true">${GL[id] || GL.dragao}</svg>`;
const tempo = o => `<b class="tp ${!o.falta ? 'la' : o.falta <= 60 ? 'ja' : ''}">${o.falta ? rel(o.falta) : 'No mapa'}</b>`;
// Em baixo, a barra parte-se em duas e fica dos lados do HUD do jogo. Medidas em partes da altura do ecrã, com o HUD do LoL no tamanho 5.
const BX = (H, folga = 1) => { const w = .662 * H * folga, m = -.0532 * H * folga; return { x: m - w / 2 - .4 * H, l: .4 * H, g: w, r: .302 * H }; };
// As teclas só se mostram meio minuto, nas três primeiras partidas: depois estão nas Definições e não tapam o jogo.
function hud(v, c, ses, bs, fc) {
  const b = c.blocos, col = c.forma === 'coluna' && !c.mini, bx = c.forma === 'baixo', l = v.objetivos.filter(o => o.inicio ? b.selva : b.objetivos), obj = l.slice(0, c.mini ? 1 : col ? 5 : 3), s = [], d1 = [], d2 = [], e2 = [], em = (l, x) => { (bx ? l : s).push(x); };
  if (obj.length) s.push(`<div class="sg obs">${obj.map(o => `<span class="ob ${o.efeito ? 'ef ' + o.efeito : ''}" title="${o.nome}">${gl(o.id)}${col || o.efeito ? `<em>${col ? o.nome : 'efeito'}</em>` : ''}${tempo(o)}</span>`).join('')}</div>`);
  if (bs && bs.mudou) { const x = bs.l[bs.i]; em(d2, `<div class="sg tb">${rImg(x.runa.runas[0], 'kr')}<span><em>${rotaTroca(x)}</em><b>${x.tipo === 'minha' ? nm(x.nome) : esc(nomeTroca(x))}</b></span><em>${bs.i + 1}/${bs.l.length}</em></div>`); }
  if (fc) em(d2, `<div class="sg fc ${fc}"><em>Focus mode</em><b class="${fc === 'on' ? 'la' : ''}">${fc === 'on' ? 'Ligado' : 'Desligado'}</b></div>`);
  if (b.item && v.prox) em(d1, `<div class="sg it2">${iImg(v.prox.id, '')}<span>${col ? `<em>${esc(iNome(v.prox.id))}</em>` : ''}<b class="${v.prox.falta ? '' : 'la'}">${v.prox.falta ? `Faltam ${v.prox.falta}` : 'Já tens ouro'}</b><i class="br"><u style="width:${Math.round((v.prox.falta ? v.prox.parte || 0 : 1) * 100)}%"></u></i></span></div>`);
  if (!c.mini) {
    if (b.habilidade && v.habil && v.habil.max.length && !(bx && bs && bs.mudou)) em(d2, `<div class="sg hb">${v.habil.max.map(k => `<kbd>${k}</kbd>`).join('<i></i>')}</div>`);
    if (b.cs && v.t > 90) { const d = v.mediaCs ? Math.round((v.eu.csm - v.mediaCs) * 5) : 0; em(e2, `<div class="sg"><em>CS/min</em><b class="${cls(d)}">${num(v.eu.csm)}</b>${v.mediaCs ? `<em>média ${num(v.mediaCs)}</em>` : ''}</div>`); }
    if (b.rival && v.rival) em(e2, `<div class="sg">${cImg(v.rival.campeao, 'q')}<b class="${cls(v.rival.dif)}">${sinal(v.rival.dif)}</b><em>em itens</em></div>`);
    if (b.sessao && ses && ses.recente && !(bx && bs && bs.mudou)) em(d2, `<div class="sg"><em>Hoje</em><b>${ses.m.vitorias} V ${ses.m.n - ses.m.vitorias} D</b>${ses.lp !== null ? `<b class="${cls(ses.lp)}">${pm(ses.lp)} LP</b>` : ''}</div>`);
  }
  if (!s.length && !d1.length && !d2.length && !e2.length && !(b.caminho && v.caminho && !c.mini && v.t < 210)) return '';
  const cam = !c.mini && b.caminho && v.caminho && v.t < 210 ? `<div class="cam">${mapaC(v.caminho)}<em>${CQN[v.caminho.q]}</em></div>` : '';
  const dica = !c.semDica && c.dicas <= 3 && v.t < 30 ? `<div class="dica"><span><kbd>${tecla(c.atalhos.mini)}</kbd> minimiza</span><span><kbd>${tecla(c.atalhos.hud)}</kbd> esconde</span><span><kbd>${tecla(c.atalhos.canto)}</kbd> muda de sítio</span><span><kbd>${tecla(c.atalhos.painel)}</kbd> os dez jogadores</span></div>` : '';
  if (bx) { const f = l => l.length ? `<div class="brr">${l.join('')}</div>` : ''; return `<div class="bx"><div class="be">${cam}${dica}${f(e2)}${f(s)}</div><div class="bd">${f(d2)}${f(d1)}</div></div>`; }
  return `${s.length ? `<div class="brr ${col ? 'col' : ''}">${s.join('')}</div>` : ''}${cam}${dica}`;
}
