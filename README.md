# AW Runes

Companheiro de League of Legends para Windows: builds, runas, tracker e uma sobreposição leve durante o jogo.

**Estado:** protótipo. Ainda não está registado na Riot Games, por isso não é para distribuir.

## Como funciona

- Lê o cliente do LoL aberto no PC (LCU) e a Live Client Data API do próprio jogo, em `127.0.0.1`.
- Não lê nem altera a memória do jogo, não injeta nada e não joga pela pessoa.
- Não mostra tempos de recarga dos adversários, não identifica jogadores anónimos, não calcula MMR e não mostra percentagens de Augments nem de itens da Arena.
- As builds vêm do [OP.GG](https://op.gg).

## Atualizações

A app vê a última Release, descarrega `AW-Runes-Instalar.exe` com barra de progresso, confere o SHA-256 e instala quando a pessoa carrega em "Reiniciar e atualizar" ou fecha a app. Nunca descarrega durante um jogo.

Para lançar: subir `version` no `package.json`, escrever o `NOTAS.md` e enviar para `main`. O GitHub Actions constrói, testa num Windows e publica a Release.

## Desenvolver

```
npm ci
npx electron .
```

AW Runes isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
