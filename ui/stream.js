// A página que o OBS mostra. Sem a app aberta fica transparente, e volta sozinha quando ela voltar.
const qual = PECA[new URLSearchParams(location.search).get('p')] || pecaRank, el = $('#peca'); let antes = null, versao = '';
async function mostrar(s) {
  if (!D || s.versao !== versao) { D = await (await fetch('dados')).json(); versao = s.versao; }
  X = s; tema(s.cfg); const h = qual(s), k = h + s.cfg.idioma; if (k === antes) return; const nova = !antes || !el.innerHTML; antes = k; el.innerHTML = h; if (emIngles()) traduzir(el); if (nova && h) { el.classList.remove('chega'); void el.offsetWidth; el.classList.add('chega'); }
}
const ev = new EventSource('estado'); ev.onmessage = e => mostrar(JSON.parse(e.data)).catch(() => {}); ev.onerror = () => { antes = null; el.innerHTML = ''; };
