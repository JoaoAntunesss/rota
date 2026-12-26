// FPS médios de cada partida, lidos do registo que o próprio LoL escreve no fim. Só leitura e só fora das partidas.
const fs = require('fs'), path = require('path');
function deTexto(t) { const m = /PresentMode: (\w+)/.exec(t), f = /Average FPS:\s+([\d.]+)/.exec(t); return m && f ? { modo: /Exclusive/i.test(m[1]) ? 'inteiro' : /Borderless/i.test(m[1]) ? 'semlimites' : 'janela', fps: +f[1] } : null; }
const meio = l => { const s = [...l].sort((a, b) => a - b), n = s.length; return n ? n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2 : 0; };
async function ler(lol, n = 25) {
  const p = path.join(lol || '', 'Logs', 'GameLogs'); let ds; try { ds = (await fs.promises.readdir(p)).filter(x => /^\d{4}-/.test(x)).sort().reverse().slice(0, n); } catch { return []; }
  const l = []; for (const d of ds) try { const f = (await fs.promises.readdir(path.join(p, d))).find(x => x.endsWith('r3dlog.txt')); const r = f && deTexto(await fs.promises.readFile(path.join(p, d, f), 'utf8')); if (r) l.push({ quando: d, ...r }); } catch {}
  return l;
}
const juntar = l => ['inteiro', 'semlimites', 'janela'].map(m => { const x = l.filter(j => j.modo === m).map(j => j.fps); return { modo: m, n: x.length, fps: Math.round(meio(x)) }; }).filter(x => x.n);
module.exports = { ler, juntar, deTexto };
