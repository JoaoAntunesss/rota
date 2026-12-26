// Testa a atualização com um GitHub fingido: barra, SHA-256 errado, instalar pelo botão.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'); const { _electron } = require(process.env.PW || '/tmp/pw/node_modules/playwright');
const T = '/tmp/ru'; fs.rmSync(T, { recursive: true, force: true }); fs.mkdirSync(T); const F = crypto.randomBytes(12e6), soma = crypto.createHash('sha256').update(F).digest('hex'); let mau = true, v = '9.9.9', ped = 0;
const s = http.createServer((q, r) => { if (q.url.includes('/releases/latest')) return r.end(JSON.stringify({ tag_name: 'v' + v, assets: [{ name: 'AW-Runes-Instalar.exe', size: F.length, digest: 'sha256:' + (mau ? '0'.repeat(64) : soma), browser_download_url: `http://localhost:${s.address().port}/x` }] }));
  ped++; let i = 0; const t = setInterval(() => { r.write(F.subarray(i, i += 4e5)); if (i >= F.length) { clearInterval(t); r.end(); } }, 100); }).listen(0);
let f = 0; const ver = (n, c, x = '') => { if (!c) f++; console.log(c ? 'ok  ' : 'FALHA', n, x); }, espera = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await espera(100); const env = { ...process.env, ROTA_IDIOMA: 'pt', ROTA_PASTA: T + '/u', ROTA_GH: 'http://localhost:' + s.address().port, ROTA_LOL: T, ROTA_VIVO: 9 }; const lig = () => _electron.launch({ executablePath: require('electron'), args: ['--no-sandbox', path.join(__dirname, '..')], env });
  let ap = await lig(), w = await ap.firstWindow(); await w.waitForSelector('#nova progress', { timeout: 20000 }); await espera(1200); const a = await w.evaluate(() => document.querySelector('#nova progress').value); await espera(700); const b = await w.evaluate(() => document.querySelector('#nova progress').value);
  ver('barra avança sozinha', b > a && a > 0, a + ' → ' + b); await w.screenshot({ path: T + '/barra.png' }); await w.waitForSelector('#nova [data-a=procurarNova]', { timeout: 15000 }); ver('ficheiro estragado não é instalado', !fs.readdirSync(T + '/u/atualizacao').some(x => x.endsWith('.exe')), await w.textContent('#nova'));
  mau = false; await w.click('#nova [data-a=procurarNova]'); await w.waitForSelector('[data-a=instalarNova]', { timeout: 15000 }); ver('versão pronta', (await w.textContent('#nova')).includes('9.9.9')); await w.screenshot({ path: T + '/pronta.png' });
  await w.click('[data-a=instalarNova]').catch(() => {}); await espera(2500); ver('instala e pede para reabrir', fs.readFileSync(T + '/u/atualizacao/AW-Runes-9.9.9.exe.instalou', 'utf8') === 'true');
  const n = ped; fs.rmSync(T + '/u/atualizacao/AW-Runes-9.9.9.exe.instalou'); ap = await lig(); w = await ap.firstWindow(); await w.waitForSelector('[data-a=instalarNova]', { timeout: 15000 }); ver('já descarregada: não repete', ped === n);
  v = '0.1.0'; await ap.evaluate(({ app }) => app.exit(0)).catch(() => {}); ap = await lig(); w = await ap.firstWindow(); await espera(7000); ver('versão antiga é ignorada', await w.isHidden('#nova')); await ap.evaluate(({ app }) => app.exit(0)).catch(() => {});
  console.log('falhas', f); process.exit(f ? 1 : 0);
})().catch(e => { console.error('ERRO', e.message.slice(0, 500)); process.exit(2); });
