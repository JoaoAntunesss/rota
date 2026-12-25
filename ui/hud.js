function lado(p, inv, v) {
  const o = X.olheiro[p.id] || {}, r = o.rank, et = (o.etiquetas || [])[0];
  const mm = `<div class="mm"><b>${o.anonimo ? 'Anónimo' : esc(p.nome)}</b> <span class="s">${o.anonimo ? '' : r ? rk(r.tier, r.div) + `, ${pcV(r.v, r.v + r.d)}%` : p.bot ? 'Bot' : 'Sem rank'}</span>${et ? `<div class="et ${et.bom === true ? 'g' : et.bom === false ? 'p' : ''}">${esc(et.t)}</div>` : ''}<div class="its">${p.itens.map(i => iImg(i)).join('')}</div></div>`, nn = `<div class="n"><b style="font-size:16px">${p.k}/${p.d}/${p.a}</b><br><span class="s">${p.cs} CS</span></div>`;
  return `<div class="j ${inv ? 'i' : ''}">${inv ? nn + mm + cImg(p.campeao) : cImg(p.campeao) + mm + nn}</div>`;
}
function painel(v) {
  const OR = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'], meus = v.jogadores.filter(p => p.equipa === v.eu.equipa), del = v.jogadores.filter(p => p.equipa !== v.eu.equipa), usa = OR.every(r => meus.some(p => p.rota === r) && del.some(p => p.rota === r));
  const pares = usa ? OR.map(r => [meus.find(p => p.rota === r), del.find(p => p.rota === r), r]) : Array.from({ length: Math.max(meus.length, del.length) }, (_, i) => [meus[i], del[i], '']);
  return `<div class="pn"><header><h1><span class="mono" style="font-weight:500">${rel(v.t)}</span></h1><span class="n" style="font-size:20px;font-weight:750"><span class="g">${v.abates[0]}</span> <span class="s">a</span> <span class="p">${v.abates[1]}</span></span>${X.exemplo ? '<span class="s">Dados de exemplo</span>' : ''}<div class="obj">${v.objetivos.map(o => `<span>${o.nome}<b class="mono ${o.falta <= 60 ? 'ja' : ''}">${o.falta ? rel(o.falta) : 'No mapa'}</b></span>`).join('')}</div></header>
  ${pares.map(([a, b, r]) => { const d = a && b ? a.valor - b.valor : 0; return `<div class="dl ${a && a.id === v.eu.id ? 'eu' : ''}">${a ? lado(a, false, v) : '<div></div>'}<div class="meio n ${cls(d)}">${sinal(d)}<span class="s">${r ? ROTAS[r] : 'em itens'}</span></div>${b ? lado(b, true, v) : '<div></div>'}</div>`; }).join('')}
  <footer><span>Diferença em itens <b class="n ${cls(v.difItens)}">${sinal(v.difItens)}</b></span>${v.prox ? `<span class="pi">${iImg(v.prox.id, '')}<span><b>${esc(iNome(v.prox.id))}</b> <span class="s n">${v.prox.falta ? `faltam ${v.prox.falta}` : 'já tens ouro'}</span></span></span>` : ''}<span class="s" style="margin-left:auto">${tecla(X.cfg.atalhos.painel)} fecha</span></footer></div>`;
}
// Os tempos contam aqui, segundo a segundo, sem voltar a perguntar ao jogo.
const Q = new URLSearchParams(location.search).has('quadro'); let a1 = '', t0 = 0, alt = 0;
function agora(v) { const d = Math.min(8, (performance.now() - t0) / 1000); return X.exemplo ? v : { ...v, t: v.t + d, objetivos: v.objetivos.map(o => ({ ...o, falta: Math.max(0, o.falta - d) })) }; }
function desenhar() {
  if (!D || !X.cfg || !X.vivo) return; const el = $(Q ? '#painel' : '#hud'), v = agora(X.vivo), h = Q ? painel(v) : hud(v, X.cfg, X.tracker && X.tracker.sessao);
  if (h !== a1) { el.innerHTML = a1 = h; if (!Q) { const n = el.offsetHeight; if (n !== alt) window.rota.altura(alt = n); } }
}
function novo(x) { X = x; t0 = performance.now(); if (!X.cfg) return; tema(X.cfg); if (!Q) { const e = $('#hud'); e.style.opacity = X.cfg.opacidade; e.style.zoom = X.cfg.escala; } desenhar(); }
$(Q ? '#hud' : '#painel').remove(); if (Q) $('#painel').hidden = false;
window.rota.ouvir('estado', novo); window.rota.ouvir('dados', d => { D = d; desenhar(); }); setInterval(desenhar, 1000);
(async () => { D = await window.rota.dados(); novo(await window.rota.pronto()); })();
