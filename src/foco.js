// Focus mode: durante a partida só o jogo e as apps escolhidas ficam à vista. Minimiza janelas, nunca as fecha,
// e no fim repõe o que mexeu. No jogo não toca: reconhece-o pela janela, sem abrir o processo.
const SISTEMA = ['league of legends', 'leagueclient', 'leagueclientux', 'leagueclientuxrender', 'leaguecrashhandler64', 'riot client', 'riotclientservices', 'riotclientux', 'riotclientuxrender', 'vgtray', 'aw runes', 'electron', 'explorer', 'taskmgr', 'consent', 'lockapp', 'logonui', 'shellexperiencehost', 'shellhost', 'startmenuexperiencehost', 'searchhost', 'searchapp', 'textinputhost', 'systemsettings', 'securityhealthhost', 'sihost', 'dwm', 'osk', 'magnify', 'narrator', 'gamebar', 'gamebarftserver', 'nvidia overlay', 'nvidia app'];
function doWindows() { // funções do Windows, chamadas daqui sem programas à parte
  if (process.platform !== 'win32') return null; let k; try { k = require('koffi'); } catch { return null; }
  const u = k.load('user32.dll'), n = k.load('kernel32.dll'), d = k.load('dwmapi.dll'), CB = k.proto('bool __stdcall AWEnum(intptr_t h, intptr_t p)');
  const PE = k.struct('AWProc', { dwSize: 'uint32', cntUsage: 'uint32', pid: 'uint32', heap: 'uintptr_t', mod: 'uint32', threads: 'uint32', pai: 'uint32', pri: 'int32', flags: 'uint32', exe: k.array('uint16', 260) });
  const f = { frente: u.func('intptr_t __stdcall GetForegroundWindow()'), sobe: u.func('bool __stdcall BringWindowToTop(intptr_t h)'), liga: u.func('bool __stdcall AttachThreadInput(uint32 a, uint32 b, bool s)'), fio: k.load('kernel32.dll').func('uint32 __stdcall GetCurrentThreadId()'), poeFrente: u.func('bool __stdcall SetForegroundWindow(intptr_t h)'), pid: u.func('uint32 __stdcall GetWindowThreadProcessId(intptr_t h, _Out_ uint32 *p)'), mostra: u.func('bool __stdcall ShowWindowAsync(intptr_t h, int c)'), enumera: u.func('bool __stdcall EnumWindows(AWEnum *f, intptr_t p)'), visivel: u.func('bool __stdcall IsWindowVisible(intptr_t h)'), minima: u.func('bool __stdcall IsIconic(intptr_t h)'), existe: u.func('bool __stdcall IsWindow(intptr_t h)'), comp: u.func('int __stdcall GetWindowTextLengthW(intptr_t h)'), classe: u.func('int __stdcall GetClassNameW(intptr_t h, _Out_ uint16 *s, int n)'),
    abre: n.func('intptr_t __stdcall OpenProcess(uint32 a, bool h, uint32 p)'), fecha: n.func('bool __stdcall CloseHandle(intptr_t h)'), nome: n.func('bool __stdcall QueryFullProcessImageNameW(intptr_t h, uint32 f, _Out_ uint16 *s, _Inout_ uint32 *n)'), lePri: n.func('uint32 __stdcall GetPriorityClass(intptr_t h)'), poePri: n.func('bool __stdcall SetPriorityClass(intptr_t h, uint32 c)'), foto: n.func('intptr_t __stdcall CreateToolhelp32Snapshot(uint32 f, uint32 p)'), p1: n.func('bool __stdcall Process32FirstW(intptr_t h, _Inout_ AWProc *e)'), p2: n.func('bool __stdcall Process32NextW(intptr_t h, _Inout_ AWProc *e)'), capa: d.func('int32 __stdcall DwmGetWindowAttribute(intptr_t h, uint32 a, _Out_ uint32 *v, uint32 n)') };
  const txt = (b, m) => String.fromCharCode(...Array.from(b).slice(0, m)), limpa = s => s.split('\\').pop().replace(/\.exe$/i, '');
  const W = {
    frente: () => Number(f.frente()), minimizar: (h, daFrente) => f.mostra(h, daFrente ? 6 : 7), // a da frente fecha-se com 6, para o Windows passar à janela seguinte; com 7 ficava-se no ambiente de trabalho
    // O Windows só deixa mudar a janela da frente a quem está ligado à que lá está.
    voltar: h => { if (!f.existe(h)) return; if (f.minima(h)) f.mostra(h, 9); const eu = f.fio(), a = f.pid(f.frente(), [0]), liga = a && a !== eu && f.liga(eu, a, true); try { f.sobe(h); f.poeFrente(h); } finally { if (liga) f.liga(eu, a, false); } }, repor: h => f.existe(h) && f.mostra(h, 4),
    quem(h) { const b = new Uint16Array(64), m = f.classe(h, b, 64); if (/^RiotWindowClass$/i.test(txt(b, m))) return 'League of Legends'; const p = [0]; f.pid(h, p); const a = Number(f.abre(0x1000, false, p[0])); if (!a) return ''; const s = new Uint16Array(520), c = [520], ok = f.nome(a, 0, s, c); f.fecha(a); return ok ? limpa(txt(s, c[0])) : ''; },
    janelas() { const l = []; f.enumera((h, _) => { h = Number(h); const c = [0]; if (f.visivel(h) && !f.minima(h) && f.comp(h) > 0) { f.capa(h, 14, c, 4); if (!c[0]) l.push(h); } return true; }, 0); return l; },
    pids(nomes) { const l = [], s = Number(f.foto(2, 0)); if (s === -1) return l; const e = { dwSize: k.sizeof(PE), exe: Array(260).fill(0) }; for (let ok = f.p1(s, e); ok; ok = f.p2(s, e)) { const i = e.exe.indexOf(0); if (nomes.includes(limpa(txt(e.exe, i < 0 ? 260 : i)).toLowerCase())) l.push(e.pid); } f.fecha(s); return l; },
    baixar(p) { const h = Number(f.abre(0x1200, false, p)); if (!h) return false; const ok = f.lePri(h) === 0x20 && f.poePri(h, 0x4000); f.fecha(h); return ok; }, normal(p) { const h = Number(f.abre(0x1200, false, p)); if (h) { if (f.lePri(h) === 0x4000) f.poePri(h, 0x20); f.fecha(h); } },
  };
  return W;
}
class Foco {
  constructor(w) { this.w = w === undefined ? doWindows() : w; this.ligado = false; this.barrados = 0; }
  livre(n) { n = n.toLowerCase(); return !n || SISTEMA.includes(n) || this.sim.some(x => n === x || n.startsWith(x)); } // o que não se consegue ver, fica em paz
  abertas() { if (!this.w) return []; try { return [...new Set(this.w.janelas().map(h => this.w.quem(h)))].filter(n => n && !SISTEMA.includes(n.toLowerCase())).sort(); } catch { return []; } }
  ligar(sim) {
    if (this.ligado || !this.w) return false; this.sim = sim.map(x => x.toLowerCase()); this.ligado = true; this.barrados = 0; this.mexidas = []; this.lentos = [];
    try { const nomes = new Set(); for (const h of this.w.janelas()) { const n = this.w.quem(h); if (/^league of legends$/i.test(n)) this.jogo = h; if (this.livre(n)) continue; this.w.minimizar(h); this.mexidas.push(h); nomes.add(n.toLowerCase()); } if (nomes.size) this.lentos = this.w.pids([...nomes]).filter(p => this.w.baixar(p)); } catch {}
    this.r = setInterval(() => this.ver(), 500); return true;
  }
  ver() { try { const h = this.w.frente(); if (!h || h === this.bom) return; const q = this.w.quem(h); if (/^league of legends$/i.test(q)) this.jogo = h; if (this.livre(q)) { this.bom = h; return; } this.bom = 0; this.w.minimizar(h, true); if (this.jogo && this.w.voltar) setTimeout(() => { try { if (this.ligado && this.w.frente() !== this.jogo) this.w.voltar(this.jogo); } catch {} }, 150); if (!this.mexidas.includes(h)) this.mexidas.push(h); this.barrados++; } catch {} }
  desligar() { if (!this.ligado) return; clearInterval(this.r); this.ligado = false; this.bom = this.jogo = 0; for (const p of this.lentos) try { this.w.normal(p); } catch {} for (const h of this.mexidas.reverse()) try { this.w.repor(h); } catch {} this.mexidas = []; this.lentos = []; }
}
module.exports = { Foco, SISTEMA };
