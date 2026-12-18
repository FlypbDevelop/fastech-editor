# Atualizações

> Parte do CLAUDE.md do Fastech-Editor (as regras gerais continuam lá). Ler antes de mexer nesta área.

Código: **`motor\atualizar.mjs`** (só Node puro, sem `node_modules`: funciona mesmo com as bibliotecas quebradas) +
**`interface\atualizacoes.mjs`** (rotas `/api/atualizacao/*`) + tela `#tela-atualizacao` (menu **Atualizações**, seção "Programa";
módulo `AT` no `ferramentas.js`). Dados em `%APPDATA%\Fastech-Editor\atualizacao\`.

## De onde vem a versão nova: o GitHub
- Sempre do ramo `main` de `FlypbDevelop/fastech-editor` (`REPO` no atualizar.mjs). "Tem atualização" = o commit do GitHub é mais novo
  que o instalado (não depende do número da versão; só nunca volta para uma versão MAIS VELHA). As novidades mostradas são os títulos
  dos commits: **escrever títulos de commit que o cliente entende** (em português, o que mudou para ele).
- **Pasta com git** (`.git` + git instalado; quem fez `git clone`): `git fetch` (pelo `origin` se ele aponta para o repositório oficial,
  senão pelo endereço, em `refs/fastech/atualizacao`) e avança com `merge --ff-only`. Arquivo mudado neste computador que a versão nova
  também muda → o do usuário vai para `projetos\atualizacao-<versão>-<commit>\seu\` (+ `original\` = `git show` do commit antigo) e é
  descartado antes de avançar; mudanças em arquivos que a versão nova não mexe continuam. Arquivo solto com o nome de um arquivo novo →
  guardado do mesmo jeito. Commits feitos no computador → ramo `fastech-antes-de-atualizar-<data>` + `reset --keep`.
- **Pasta sem git** (baixada como .zip): baixa `codeload.github.com/<repo>/zip/<commit>` e aplica com o mesmo aplicador do pacote .zip
  (abaixo). O commit instalado fica em `atualizacao\github.json` (por pasta). A base para saber o que o usuário mudou vem das árvores do
  GitHub (`base-github.json`, impressão digital do git de cada arquivo): do commit instalado (exata: arquivo que a versão nova não mexe
  fica com a mudança do usuário) ou, na 1ª vez, dos últimos 10 commits.
- API do GitHub sem login (60 consultas por hora por IP; a conferência usa 2–3, a 1ª atualização sem git ~12). Só o nome do repositório vai
  na consulta.
- `node motor\atualizar.mjs --verificar` confere; `--agora [--sem-npm]` confere e atualiza sem perguntas. Teste: `APPDATA=<pasta>`
  separa os dados; `FASTECH_REPO_ATUALIZACAO` / `FASTECH_GIT_ATUALIZACAO` trocam o repositório.

## Como o cliente atualiza
- **Pela tela**: o servidor confere 1x por dia (15 s depois de abrir) o GitHub; atualização = ponto vermelho no menu. "Baixar" →
  **prepara** (git: busca os commits; .zip: baixa, extrai em `atualizacao\novo\` e compara; nada muda ainda).
  "Tenho o arquivo .zip" = o mesmo com um pacote `Fastech-Editor-x.y.z.zip`. **"Atualizar agora"** (recusa se tem trabalho rodando) grava
  `aplicar.json`, abre uma janela de console visível (`atualizar.mjs --aplicar --esperar <pid> --reabrir`) e o servidor fecha; a janela
  aplica, roda o `npm.cmd ci` só se as bibliotecas mudaram (o package-lock é comparado **sem** o número de versão) e abre o programa de novo.
- **`Atualizar Fastech-Editor.bat`** (`--assistente`): rodando na pasta instalada, confere no GitHub, mostra o que mudou e atualiza
  (ou pede um .zip). Rodando num pacote NOVO extraído (sem `node_modules`), pergunta onde está a instalação antiga e atualiza ela.
- `Abrir Fastech-Editor.bat` aplica antes de abrir se sobrou `aplicar.json` ou `aplicando.json`.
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

## Publicar uma versão
- Todo push no `main` do GitHub já chega para todos na próxima conferência (1x por dia ou no botão). Por isso: só subir o que está
  testado, e títulos de commit claros (viram a lista "O que mudou").
- Versão nova de verdade: subir o `"version"` do `package.json` e do `package-lock.json` (os dois campos) no mesmo push.
- Pacote .zip (para quem não usa o GitHub): `node motor\empacotar.mjs` → `pacote\Fastech-Editor-<versão>.zip` (+ `pacote\novidades-<versão>.txt`).
  **Não apagar os `.zip` antigos de `pacote\`**: é deles que sai o `versoes-anteriores.json`.
- `FASTECH_SEM_NAVEGADOR=1` não abre janela ao reabrir.
