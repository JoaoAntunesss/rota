// Ajustes do próprio Windows que ajudam os FPS. Tudo se desfaz: a energia volta ao que estava no fim da partida.
const { execFile } = require('child_process'), path = require('path'), WIN = process.platform === 'win32';
const corre = (c, a) => new Promise(r => execFile(c, a, { windowsHide: true, timeout: 8000 }, (e, o) => r(e ? null : String(o))));
const CHAVE = 'HKCU\\Software\\Microsoft\\DirectX\\UserGpuPreferences', MAX = 'ded574b5-45a0-4f42-8737-46345c09c238', jogoDe = lol => path.win32.join(lol, 'Game', 'League of Legends.exe');
const juntar = (t, k, v) => { const l = String(t || '').split(';').filter(x => x && !x.startsWith(k + '=')); return [`${k}=${v}`, ...l].join(';') + ';'; };
async function lerJogo(lol) { const o = await corre('reg', ['query', CHAVE, '/v', jogoDe(lol)]), m = o && /REG_SZ\s+(.*)/.exec(o); return m ? m[1].trim() : ''; }
// "Otimizações para jogos em janela" do Windows 11, só para o LoL.
async function janela(lol) { return WIN && lol ? /SwapEffectUpgradeEnable=1/.test(await lerJogo(lol)) : null; }
async function porJanela(lol, sim) { if (!WIN || !lol) return false; const t = juntar(await lerJogo(lol), 'SwapEffectUpgradeEnable', sim ? 1 : 0); await corre('reg', ['add', CHAVE, '/v', jogoDe(lol), '/t', 'REG_SZ', '/d', t, '/f']); return await janela(lol) === sim; }
async function energiaMax() { // devolve o modo de energia que estava, para o repor
  if (!WIN) return null; const o = await corre('reg', ['query', 'HKLM\\SYSTEM\\CurrentControlSet\\Control\\Power\\User\\PowerSchemes', '/v', 'ActiveOverlayAcPowerScheme']), m = o && /REG_SZ\s+([0-9a-f-]{36})/i.exec(o), antes = m ? m[1] : '00000000-0000-0000-0000-000000000000';
  if (antes.toLowerCase() === MAX) return null; return await corre('powercfg', ['/overlaysetactive', MAX]) === null ? null : antes;
}
const porEnergia = g => WIN && /^[0-9a-f-]{36}$/i.test(g) ? corre('powercfg', ['/overlaysetactive', g]) : null;
module.exports = { janela, porJanela, energiaMax, porEnergia, juntar };
