# Atualizações (para quem já comprou)

> Parte do CLAUDE.md do VolktraEditor (as regras gerais continuam lá). Ler antes de mexer nesta área.

Código: **`motor\atualizar.mjs`** (só Node puro, sem `node_modules`: funciona mesmo com as bibliotecas quebradas) +
**`interface\atualizacoes.mjs`** (rotas `/api/atualizacao/*`) + tela `#tela-atualizacao` (menu **Atualizações**, seção "Programa";
módulo `AT` no `ferramentas.js`). Dados em `%APPDATA%\VolktraEditor\atualizacao\`.

## Como o cliente atualiza
- **Pela tela**: o servidor confere 1x por dia (15 s depois de abrir) o manifesto do site (`URL_ATUALIZACAO`); versão nova = ponto
  vermelho no menu. "Baixar" → confere o **sha256** do manifesto → **prepara** (extrai em `atualizacao\novo\` e compara; nada muda ainda).
  "Tenho o arquivo .zip" = o mesmo com o pacote que ele recebeu. **"Atualizar agora"** (recusa se tem trabalho rodando) grava
  `aplicar.json`, abre uma janela de console visível (`atualizar.mjs --aplicar --esperar <pid> --reabrir`) e o servidor fecha; a janela
  aplica, roda o `npm.cmd ci` só se as bibliotecas mudaram (o package-lock é comparado **sem** o número de versão) e abre o programa de novo.
- **`Atualizar VolktraEditor.bat`** (`--assistente`): rodando no pacote NOVO extraído (sem `node_modules`), pergunta onde está a
  instalação antiga e atualiza ela. É o caminho de quem tem a **1.0.0** (que não tem a tela). Rodando na pasta instalada, procura na
  internet ou pede o .zip.
- `Abrir VolktraEditor.bat` aplica antes de abrir se sobrou `aplicar.json` ou `aplicando.json`.
- Os dois `.bat` rodam tudo dentro de `( … )`: o cmd lê o bloco inteiro antes, então a atualização pode trocar o próprio `.bat`.

## O que não pode estragar
- Nunca toca em (`protegido()`): `projetos\`, `sons\`, `modelos-voz\`, `node_modules\`, pastas `trabalho\`, `motor\instalacao.json`,
  `interface\icone.*`, `CLAUDE.local.md` e o que estiver em `.claude\` fora de `skills\` e `docs\`.
- Cada pacote leva `motor\arquivos.json` (sha256 de cada arquivo + versão + novidades) e `motor\versoes-anteriores.json` (o das versões
  já vendidas, lido dos `.zip` em `pacote\`). Arquivo local igual ao original da versão instalada → troca; **mudado neste computador**
  (estilos criados pelo usuário mexem no `visuais.mjs`, `animado.html`, `cenas-motion.js`, skill/`referencia.md` do video-animado…) →
  instala o novo e guarda o do usuário em `projetos\atualizacao-<versão>\seu\` (+ `original\` = como veio, da cópia em
  `atualizacao\base\`). Botão **"Trazer minhas mudanças de volta"** = Claude (`criarEditor` com prefixo `atualizacao-`, saída
  `mesclado.md`, prompt `promptMescla`).
- Arquivo que saiu do programa só é apagado se está igual ao original. `fontes\fontes.json` é mesclado (as "Enviada por você" ficam).
- Antes de trocar, cada arquivo vai para `atualizacao\backup-<de>-para-<para>\` e entra no diário `aplicando.json`; erro no meio =
  desfaz tudo (`recuperar()`). Ficam os 2 últimos backups.

## Publicar uma versão (vendedor)
1. Subir o `"version"` do `package.json` (o empacotar recusa versão repetida; `--mesma-versao` só para teste).
2. Escrever `pacote\novidades-<versão>.txt` (uma linha por novidade; o cliente vê).
3. `node motor\empacotar.mjs` → `pacote\VolktraEditor-<versão>.zip` + **`pacote\site\atualizacao\`** (`atualizacao.json` + o .zip).
4. Publicar a pasta `atualizacao` na raiz do site (`https://volktra-editor-web-page.pages.dev/atualizacao/`). Cloudflare Pages aceita
   até 25 MB por arquivo; maior que isso, hospedar o .zip em outro lugar e pôr o link completo (https) em `"zip"`.
5. **Não apagar os `.zip` antigos de `pacote\`** (ou pelo menos `pacote\versoes\`): é deles que sai o `versoes-anteriores.json`.
- Teste: `VOLKTRA_URL_ATUALIZACAO` troca o endereço do manifesto; `VOLKTRA_SEM_NAVEGADOR=1` não abre janela ao reabrir.
