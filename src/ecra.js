// Ecrã inteiro: com as "otimizações de ecrã inteiro" do Windows (ligadas de origem) a sobreposição aparece por cima sem tocar no jogo.
const fs = require('fs'), path = require('path'), { execFile } = require('child_process');
const CH = '\\Software\\Microsoft\\Windows NT\\CurrentVersion\\AppCompatFlags\\Layers', SEM = 'DISABLEDXMAXIMIZEDWINDOWEDMODE';
const reg = (...a) => new Promise(r => execFile('reg', a, { windowsHide: true }, (e, t) => r(e ? null : String(t))));
const exeDe = lol => path.join(lol, 'Game', 'League of Legends.exe');
const camadas = t => { const m = t && t.match(/REG_SZ\s+(.*)/); return m ? m[1].trim().split(/\s+/) : []; };
async function ver(lol) {
  const r = { modo: null, tapado: false, admin: false }; if (!lol) return r;
  try { const m = fs.readFileSync(path.join(lol, 'Config', 'game.cfg'), 'utf8').match(/^WindowMode=(\d)/m); if (m) r.modo = ['inteiro', 'janela', 'semlimites'][+m[1]] || null; } catch {}
  if (process.platform === 'win32') { const [u, m] = await Promise.all(['HKCU', 'HKLM'].map(h => reg('query', h + CH, '/v', exeDe(lol)))); r.admin = camadas(m).includes(SEM); r.tapado = r.admin || camadas(u).includes(SEM); }
  return r;
}
// Volta a ligar as otimizações só para o LoL e só neste utilizador; as outras opções de compatibilidade ficam.
async function corrigir(lol) {
  const e = exeDe(lol), c = camadas(await reg('query', 'HKCU' + CH, '/v', e)), n = c.filter(x => x !== SEM); if (n.length === c.length) return;
  if (n.some(x => x !== '~')) await reg('add', 'HKCU' + CH, '/v', e, '/t', 'REG_SZ', '/d', n.join(' '), '/f'); else await reg('delete', 'HKCU' + CH, '/v', e, '/f');
}
module.exports = { ver, corrigir };
