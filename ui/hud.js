function lado(p, inv, v) {
  const o = X.olheiro[p.id] || {}, r = o.rank, et = (o.etiquetas || [])[0];
  const mm = `<div class="mm"><b>${o.anonimo ? 'Anónimo' : nm(p.nome)}</b> <span class="s">${o.anonimo ? '' : r ? rk(r.tier, r.div) + `, ${pcV(r.v, r.v + r.d)}%` : p.bot ? 'Bot' : 'Sem rank'}</span>${et ? `<div class="et ${et.bom === true ? 'g' : et.bom === false ? 'p' : ''}">${esc(et.t)}</div>` : ''}<div class="its">${p.itens.map(i => iImg(i)).join('')}</div></div>`, nn = `<div class="n"><b style="font-size:16px">${p.k}/${p.d}/${p.a}</b><br><span class="s">${p.cs} CS</span></div>`;
  return `<div class="j ${inv ? 'i' : ''}">${inv ? nn + mm + cImg(p.campeao) : cImg(p.campeao) + mm + nn}</div>`;
}
const trocasQ = () => { const b = X.builds; return b && b.l.length > 1 ? `<div class="trq"><div><b>Trocar de build</b><kbd>${tecla(X.cfg.atalhos.build)}</kbd></div>${b.l.map((x, i) => `<div class="${b.i === i ? 'on' : ''}">${rImg(x.runa.runas[0], 'kr')}<span><b>${rotaTroca(x)}</b> <span class="s">${x.uso != null ? pct(x.uso) : ''}</span><span class="its">${x.plano.map(i => iImg(i)).join('')}</span></span></div>`).join('')}</div>` : ''; };
const teus = v => { const x = (n, a, m, c) => `<div><span class="s">${n}</span><b class="${m ? cls(Math.round((a - m) * 20)) : ''}">${num(a, c)}</b>${m ? `<span class="s">média ${num(m, c)}</span>` : ''}</div>`, min = Math.max(1, v.t / 60);
  return v.t > 90 ? `<div class="teus">${v.eu.rota === 'UTILITY' ? '' : x('CS/min', v.eu.csm, v.mediaCs, 1)}${x('Visão/min', v.eu.visao / min, v.mediaVisao, 2)}<div><span class="s">Participação</span><b>${v.eu.part}%</b></div>${v.rival ? `<div>${cImg(v.rival.campeao, 'q')}<b class="${cls(v.rival.dif)}">${sinal(v.rival.dif)}</b><span class="s">em itens</span><b class="${cls(v.rival.cs)}">${sinal(v.rival.cs)}</b><span class="s">CS</span></div>` : ''}</div>` : ''; };
function painel(v) {
  const OR = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'], meus = v.jogadores.filter(p => p.equipa === v.eu.equipa), del = v.jogadores.filter(p => p.equipa !== v.eu.equipa), usa = OR.every(r => meus.some(p => p.rota === r) && del.some(p => p.rota === r));
  const pares = usa ? OR.map(r => [meus.find(p => p.rota === r), del.find(p => p.rota === r), r]) : Array.from({ length: Math.max(meus.length, del.length) }, (_, i) => [meus[i], del[i], '']);
  return `<div class="pn"><header><h1><span class="mono" style="font-weight:500">${rel(v.t)}</span></h1><span class="n" style="font-size:20px;font-weight:750"><span class="g">${v.abates[0]}</span> <span class="s">a</span> <span class="p">${v.abates[1]}</span></span>${X.exemplo ? '<span class="s">Dados de exemplo</span>' : ''}<div class="obj">${v.dragoes ? `<span>Dragões<b><span class="g">${v.dragoes[0]}</span> a <span class="p">${v.dragoes[1]}</span></b></span>` : ''}${v.objetivos.map(o => `<span ${o.efeito ? `class="ef ${o.efeito}"` : ''}>${gl(o.id)}${o.nome}${tempo(o)}</span>`).join('')}</div></header>
  ${pares.map(([a, b, r]) => { const d = a && b ? a.valor - b.valor : 0; return `<div class="dl ${a && a.id === v.eu.id ? 'eu' : ''}">${a ? lado(a, false, v) : '<div></div>'}<div class="meio n ${cls(d)}">${sinal(d)}<span class="s">${r ? ROTAS[r] : 'em itens'}</span></div>${b ? lado(b, true, v) : '<div></div>'}</div>`; }).join('')}
  ${teus(v)}${trocasQ()}<footer><span>Diferença em itens <b class="n ${cls(v.difItens)}">${sinal(v.difItens)}</b></span>${v.prox ? `<span class="pi">${iImg(v.prox.id, '')}<span><b>${esc(iNome(v.prox.id))}</b> <span class="s n">${v.prox.falta ? `faltam ${v.prox.falta}` : 'já tens ouro'}</span></span></span>` : ''}${v.sr ? '<span class="s">Voltam a nascer: campos 2:15, azul e vermelho 5:00, caranguejo 2:30</span>' : ''}<span class="s" style="margin-left:auto">${tecla(X.cfg.atalhos.painel)} fecha</span></footer></div>`;
}
// Os tempos contam aqui, segundo a segundo, sem voltar a perguntar ao jogo.
const Q = new URLSearchParams(location.search).has('quadro'); let a1 = '', t0 = 0, tm = '';
function agora(v) { const d = Math.min(8, (performance.now() - t0) / 1000); return X.exemplo ? v : { ...v, t: v.t + d, objetivos: v.objetivos.map(o => ({ ...o, falta: Math.max(0, o.falta - d) })).filter(o => !(o.inicio || o.efeito) || o.falta > 0) }; }
function medir() { const r = $('#medir').getBoundingClientRect(), n = Math.ceil(r.width) + 'x' + Math.ceil(r.height); if (n !== tm && r.width) { tm = n; window.rota.tamanho(Math.ceil(r.width), Math.ceil(r.height)); } }
function desenhar() {
  if (!D || !X.cfg || !X.vivo) return; const el = $(Q ? '#painel' : '#hud'), v = agora(X.vivo), h = Q ? painel(v) : hud(v, X.cfg, X.tracker && X.tracker.sessao, X.builds);
  if (h !== a1) { el.innerHTML = a1 = h; if (emIngles()) traduzir(el); if (!Q) medir(); }
}
function novo(x) { if (X.cfg && x.cfg && X.cfg.idioma !== x.cfg.idioma) a1 = ''; X = x; t0 = performance.now(); if (!X.cfg) return; tema(X.cfg); if (!Q) { const e = $('#hud'); e.style.opacity = X.cfg.opacidade; e.style.zoom = X.cfg.escala; } desenhar(); if (!Q && a1) medir(); }
$(Q ? '#medir' : '#painel').remove(); if (Q) $('#painel').hidden = false;
if (!Q) document.fonts.addEventListener('loadingdone', () => a1 && medir()); // a letra chega depois e muda a largura
window.rota.ouvir('estado', novo); window.rota.ouvir('dados', d => { D = d; desenhar(); }); setInterval(desenhar, 1000);
(async () => { D = await window.rota.dados(); novo(await window.rota.pronto()); })();
