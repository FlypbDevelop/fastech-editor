# Instalação

> Parte do CLAUDE.md do Fastech-Editor (as regras gerais continuam lá). Ler antes de mexer nesta área.

## INSTALAÇÃO
- **`Instalar Fastech-Editor.bat`**: confere/instala o Node (winget), roda `npm.cmd ci`, oferece instalar o Claude Code
  (instalador oficial) e roda **`node motor\instalar.mjs`**, que confere Node, ffmpeg, codificador da placa
  (NVENC/QSV/AMF/x264), Edge/Chrome, three.js, copia Arial Black e Impact do `C:\Windows\Fonts` (são da Microsoft: não
  distribuir os arquivos), baixa os modelos do Whisper em `modelos-voz\` e confere o Claude Code. Grava `motor\instalacao.json`.
  `--sem-modelos` = só confere. Pode rodar de novo quando quiser.
- **Claude instalado mas "não reconhecido como comando"**: o instalador oficial põe o `claude.exe` em `%USERPROFILE%\.local\bin`
  e às vezes não acrescenta essa pasta ao PATH. O `instalar.mjs` grava a pasta no PATH do usuário (registro HKCU, sem administrador)
  e o `motor\dependencias.mjs` (`PASTA_CLAUDE`) a soma ao PATH do processo, então o servidor e o "Editar agora" acham o Claude
  mesmo antes de reinstalar. Para o cliente que já tem o programa: rodar o "Instalar Fastech-Editor.bat" de novo resolve.
- `package.json` tem `allowScripts` (npm 11+ bloqueia scripts de instalação): ffmpeg-static, onnxruntime-node, sharp,
  protobufjs precisam rodar. Se atualizar uma versão, atualizar ali também.
- `Abrir Fastech-Editor.bat` avisa para rodar o instalador se faltar `node_modules`.
- Os `.bat` conferem o Node **rodando `node -v`**, nunca com `where node` (o `where` acha restos de instalações antigas que não
  rodam; aí a versão vinha vazia, o `if LSS 20` dava erro de sintaxe e a janela fechava sozinha). Se não rodar, procuram em
  `%ProgramFiles%\nodejs` e `%LOCALAPPDATA%\Programs\nodejs` e põem no PATH (também logo depois do winget, sem reabrir).
  Nenhum caminho de saída de um `.bat` pode fechar a janela sem `pause`.
- O instalador (passo 7) gera o ícone (`interface\icone.ico`) e cria o atalho **Fastech-Editor** na Área de Trabalho (abre o
  `.bat` minimizado → o programa abre em janela própria; ver "Interface gráfica").
- Textos da interface não falam em "navegador"/"aba"/"janela do servidor": o usuário vê uma janela de programa. Para "reiniciar",
  orientar: fechar a janela, esperar ~30 s (o servidor fecha uns 20 s depois) e abrir pelo atalho.
- **Todo `.bat` precisa ter quebra de linha CRLF** (com LF o `cmd` quebra os comandos). Ao criar um `.bat` com a
  ferramenta de escrever arquivo, converter depois para CRLF.
- `licencas\` tem as licenças de terceiros (`TERCEIROS.txt` = bibliotecas; `fontes\` = licença de cada fonte).
- Conhecido: `transcrever.mjs --modelo Xenova/whisper-base` devolve 0 palavras (o `whisper-small`, padrão, funciona).
