// Quiz para passar o tempo enquanto o mapa carrega. Usa-se na janela do carregamento e na página Em jogo.
const QT = [['bandeiras', 'Bandeiras'], ['capitais', 'Capitais'], ['jogos', 'Jogos'], ['filmes', 'Filmes'], ['series', 'Séries'], ['lol', 'Campeões']];
const QZ = { el: null, q: null, dei: null, ok: 0, n: 0, vistas: new Set() };
const qBar = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
const qPais = c => new Intl.DisplayNames([emIngles() ? 'en' : 'pt-PT'], { type: 'region' }).of(c.toUpperCase()), qLin = s => { const [pt, en] = s.split('/'); return emIngles() && en ? en : pt; };
const qTemas = () => { const t = (X.cfg.quizTemas || []).filter(k => QT.some(([x]) => x === k)); return t.length ? t : ['bandeiras']; };
function qNova() {
  for (let v = 0; v < 40; v++) { const t = qBar(qTemas())[0]; let q;
    if (t === 'bandeiras' || t === 'capitais') { const l = qBar(QPAISES).slice(0, 4), i = emIngles() ? 1 : 0; q = t === 'bandeiras' ? { id: 'b' + l[0].c, p: emIngles() ? 'Which country is this?' : 'De que país é esta bandeira?', img: `img/band/${l[0].c}.webp`, r: l.map(x => qPais(x.c)) } : { id: 'c' + l[0].c, p: emIngles() ? `What is the capital of ${qPais(l[0].c)}?` : `${qPais(l[0].c)}: qual é a capital?`, r: l.map(x => x.cap[i]) }; }
    else if (t === 'lol') { const l = qBar(D.campeoes).slice(0, 4); q = { id: 'l' + l[0].id, p: emIngles() ? 'Which champion is this?' : 'Que campeão é este?', img: `${D.runasCdn}champion/splash/${l[0].chave}_0.jpg`, arte: 1, r: l.map(x => x.nome) }; }
    else { const x = qBar(QTXT[t].split('\n'))[0].split(';'); q = { id: x[0], p: x[emIngles() ? 1 : 0], r: x.slice(2).map(qLin) }; }
    if (!QZ.vistas.has(q.id) || v > 30) { QZ.vistas.add(q.id); q.certa = q.r[0]; q.r = qBar(q.r); QZ.q = q; QZ.dei = null; return; } }
}
function qDes() {
  if (!QZ.el || !D || !X.cfg) return; if (!QZ.q) qNova(); const q = QZ.q, e = emIngles(), p = X.cfg.quizPontos || { n: 0, ok: 0 }, ts = qTemas();
  QZ.el.innerHTML = `<div class="qz"><header><b>Quiz</b><span class="qs">${QZ.n ? `${QZ.ok} ${e ? 'of' : 'de'} ${QZ.n}` : p.n ? `${e ? 'All time' : 'No total'}: ${p.ok} ${e ? 'of' : 'de'} ${p.n}` : ''}</span></header>${q.img ? `<img class="qi ${q.arte ? 'arte' : ''}" src="${q.img}" alt="">` : ''}<p class="qp">${esc(q.p)}</p><div class="qr">${q.r.map((r, i) => `<button data-qr="${i}" ${QZ.dei !== null ? 'disabled' : ''} class="${QZ.dei === null ? '' : r === q.certa ? 'sim' : i === QZ.dei ? 'nao' : ''}">${esc(r)}</button>`).join('')}</div><div class="qt" role="group" aria-label="${e ? 'Topics' : 'Temas'}">${QT.map(([k, n]) => `<button data-qt="${k}" aria-pressed="${ts.includes(k)}">${e ? { Bandeiras: 'Flags', Capitais: 'Capitals', Jogos: 'Games', Filmes: 'Films', 'Séries': 'Series', 'Campeões': 'Champions' }[n] : n}</button>`).join('')}</div></div>`;
}
const quizEm = el => { if (QZ.el !== el) { QZ.el = el; el.addEventListener('click', qClique); } qDes(); };
function qClique(e) {
  const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const d = b.dataset;
  if (d.qt) { const t = qTemas(), n = t.includes(d.qt) ? t.filter(x => x !== d.qt) : [...t, d.qt]; if (!n.length) return; X.cfg.quizTemas = n; window.rota.cfg({ quizTemas: n }); if (QZ.dei === null) qNova(); return qDes(); }
  if (d.qr === undefined || QZ.dei !== null) return; QZ.dei = +d.qr; const ok = QZ.q.r[QZ.dei] === QZ.q.certa, p = X.cfg.quizPontos || { n: 0, ok: 0 }; QZ.n++; if (ok) QZ.ok++; X.cfg.quizPontos = { n: p.n + 1, ok: p.ok + (ok ? 1 : 0) }; window.rota.cfg({ quizPontos: X.cfg.quizPontos }); qDes();
  setTimeout(() => { qNova(); qDes(); }, ok ? 700 : 1700);
}
if (document.getElementById('quizj')) (async () => { D = await window.rota.dados(); X = await window.rota.pronto(); tema(X.cfg); document.getElementById('quizj').style.zoom = Math.min(1.4, innerWidth / 236).toFixed(3); quizEm(document.getElementById('quizj')); window.rota.ouvir('dados', d => { D = d; }); })();
