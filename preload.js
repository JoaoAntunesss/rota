const { contextBridge, ipcRenderer: i } = require('electron');
const f = n => (...a) => i.invoke(n, ...a);
contextBridge.exposeInMainWorld('rota', { ...Object.fromEntries(['dados', 'amostra', 'pronto', 'guia', 'melhores', 'relatorio', 'procurar', 'importar', 'resumo', 'cfg', 'imagem', 'pasta', 'exemplo', 'painel', 'procurarNova', 'modoEcra', 'apagar', 'admin', 'instalarNova'].map(n => [n, f(n)])), altura: h => i.send('altura', +h), ouvir: (c, fn) => { if (['estado', 'dados', 'nova'].includes(c)) i.on(c, (_, x) => fn(x)); } });
