// Temas feitos com imagens da pessoa. Ficam só neste PC; a cor de destaque sai da própria imagem.
const fs = require('fs'), path = require('path'), { nativeImage } = require('electron');
function corDe(im) { // a cor viva que mais aparece
  const p = im.resize({ width: 48, height: 48 }).toBitmap(), cx = Array.from({ length: 24 }, () => [0, 0, 0, 0]);
  for (let i = 0; i < p.length; i += 4) { const b = p[i], g = p[i + 1], r = p[i + 2], a = Math.max(r, g, b), m = Math.min(r, g, b), d = a - m; if (a < 70 || d < 45) continue; const h = (a === r ? ((g - b) / d + 6) % 6 : a === g ? (b - r) / d + 2 : (r - g) / d + 4) / 6, w = d * d / a, c = cx[Math.min(23, Math.floor(h * 24))]; c[0] += w; c[1] += r * w; c[2] += g * w; c[3] += b * w; }
  const c = cx.sort((x, y) => y[0] - x[0])[0]; if (!c[0]) return '#8fa3c7'; let [r, g, b] = c.slice(1).map(x => x / c[0]); const L = .3 * r + .59 * g + .11 * b; if (L < 125) { const k = (125 - L) / (255 - L); [r, g, b] = [r, g, b].map(x => x + (255 - x) * k); } // clara o bastante para se ler no escuro
  return '#' + [r, g, b].map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
}
module.exports = class {
  constructor(pasta, cfg) {
    this.p = path.join(pasta, 'temas'); this.cfg = cfg; this.c = {}; if (!Array.isArray(cfg.meus)) cfg.meus = [];
    if (cfg.imagem && cfg.tema === 'meu') { const im = nativeImage.createFromDataURL(cfg.imagem), t = im.isEmpty() ? null : this.criar(im, 'A tua imagem'); cfg.tema = t ? 'meu:' + t.id : 'aw'; }
    if (/^meu/.test(cfg.tema) && !cfg.meus.some(t => 'meu:' + t.id === cfg.tema)) cfg.tema = 'aw';
  }
  f(id) { return path.join(this.p, id + '.jpg'); }
  criar(im, nome) {
    if (im.isEmpty()) return null; fs.mkdirSync(this.p, { recursive: true }); const id = Date.now().toString(36); fs.writeFileSync(this.f(id), (im.getSize().width > 2400 ? im.resize({ width: 2400 }) : im).toJPEG(86));
    const t = { id, nome: String(nome).slice(0, 28), cor: corDe(im), mini: 'data:image/jpeg;base64,' + im.resize({ width: 420 }).toJPEG(78).toString('base64') }; this.cfg.meus.push(t); return t;
  }
  tirar(id) { this.cfg.meus = this.cfg.meus.filter(t => t.id !== id); fs.rmSync(this.f(id), { force: true }); }
  imagem(tema) { const id = /^meu:(\w+)$/.exec(tema); if (!id) return ''; if (this.c.id !== id[1]) { try { this.c = { id: id[1], u: 'data:image/jpeg;base64,' + fs.readFileSync(this.f(id[1])).toString('base64') }; } catch { this.c = { id: id[1], u: '' }; } } return this.c.u; }
};
