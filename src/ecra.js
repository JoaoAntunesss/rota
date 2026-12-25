// Modo de ecrã do LoL. Em Sem Limites (ocupa o ecrã todo) a sobreposição aparece sempre; em ecrã inteiro exclusivo o Windows pode tapá-la.
const fs = require('fs'), path = require('path');
const MODOS = ['inteiro', 'janela', 'semlimites'], RX = /^WindowMode=(\d)/m, cfgDe = lol => path.join(lol, 'Config', 'game.cfg');
function ver(lol) { try { return MODOS[+fs.readFileSync(cfgDe(lol), 'utf8').match(RX)[1]] || null; } catch { return null; } }
// Muda só esta opção: primeiro pelo cliente, que também a guarda na conta, e confirma no ficheiro.
async function mudar(lcu, lol, modo) {
  const n = MODOS.indexOf(modo); if (n < 0) return false;
  if (lcu.sessao) try { await lcu.p('/lol-game-settings/v1/game-settings', { metodo: 'PATCH', corpo: { General: { WindowMode: n } } }); await lcu.p('/lol-game-settings/v1/save', { metodo: 'POST' }); await new Promise(r => setTimeout(r, 800)); } catch {}
  if (ver(lol) === modo) return true;
  try { const f = cfgDe(lol), t = fs.readFileSync(f, 'utf8'); if (!RX.test(t)) return false; fs.writeFileSync(f, t.replace(RX, 'WindowMode=' + n)); } catch { return false; }
  return ver(lol) === modo;
}
module.exports = { ver, mudar };
